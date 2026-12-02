/*
 * The music bar and the Android app (R1201-21, docs/android/HOOKUP.md section 3): in a real browser on a LOCAL dev
 * server with mock data, a pretend app object stands where the app's bridge would be (`window.debaserShell`, the same
 * postMessage / onmessage shape Android's web view gives the page). It answers `hello` as the app does, writes down
 * every "playing" the page sends, and presses the lock screen's keys the way the app does. No sign-in, no database.
 * Not in `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-shell-music.cjs --serve          (starts and stops its own mock dev server on port 3361)
 *   node scripts/drive-shell-music.cjs --base http://localhost:<port>
 *
 * Also proves the other side: on a plain browser (no app object) the bar plays as before and nothing is sent.
 * What it cannot show: the real app's lock screen, headset keys or the phone itself.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const http = require('node:http');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const SERVE = flag('--serve');
const PORT = 3361;
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/localhost|127\.0\.0\.1/.test(BASE)) {
  console.log('This drive is for a local dev server on mock data only (core.md: test locally, not on the live site).');
  process.exit(2);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const check = (condition, what, detail = '') => {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${what}`);
  } else {
    failed.push(what);
    console.log(`  FAIL ${what} ${detail}`);
  }
};

/** A quiet 30-second tone as a WAV file: something the audio element really plays, with a known length. */
function tone(hz) {
  const rate = 8000;
  const seconds = 30;
  const n = rate * seconds;
  const out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + n * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i += 1) out.writeInt16LE(Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * 600), 44 + i * 2);
  return out;
}
const SONGS = [
  { id: 'shell-one', title: 'SHELL SONG ONE', credit: 'THE DRIVE', file: '/__shell/one.wav', body: tone(330) },
  { id: 'shell-two', title: 'SHELL SONG TWO', credit: '', file: '/__shell/two.wav', body: tone(440) },
];

function seed({ songs }) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ tracks: songs }));
  // The bar's audio element is made with `new Audio()` and never put in the page: each one is noted when it starts.
  window.__audios = new Set();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...rest) {
    window.__audios.add(this);
    return play.apply(this, rest);
  };
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal{display:none !important}';
    document.head.appendChild(style);
  });
}

/** What Android's web view puts on the page, played by the drive: answers every question yes, writes everything down. */
function pretendApp({ can }) {
  const sent = [];
  const carrier = {
    onmessage: null,
    postMessage(text) {
      let m;
      try {
        m = JSON.parse(text);
      } catch {
        sent.push({ at: Date.now(), kind: 'not-json' });
        return;
      }
      sent.push({ at: Date.now(), kind: m.kind, data: m.data });
      if (typeof m.id !== 'string') return;
      const reply = m.kind === 'hello' ? { v: 1, kind: 'answer', id: m.id, ok: true, data: { can } } : { v: 1, kind: 'answer', id: m.id, ok: true };
      setTimeout(() => carrier.onmessage?.({ data: JSON.stringify(reply) }), 5);
    },
  };
  window.debaserShell = carrier;
  window.__shell = {
    sent,
    key: (what, seconds) => carrier.onmessage?.({ data: JSON.stringify({ v: 1, kind: 'key', data: seconds === undefined ? { do: what } : { do: what, seconds } }) }),
  };
}

const reachedOut = [];
const pageErrors = [];

async function openPage(browser, app) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(seed, { songs: SONGS.map((s) => ({ id: s.id, title: s.title, credit: s.credit, kind: 'TEST', src: `${BASE}${s.file}`, length: '0:30', tags: [], folderPath: null, shelf: 'bucket' })) });
  if (app) await context.addInitScript(pretendApp, { can: ['hello', 'playing', 'share-out', 'open-outside', 'haptic'] });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    const host = new URL(route.request().url()).hostname;
    if (/(^|\.)(debaser\.site|supabase\.co)$/.test(host)) reachedOut.push(host);
    return route.abort();
  });
  // With byte ranges, as a real file server answers: without them Chrome cannot jump inside the song.
  for (const s of SONGS) {
    await context.route(`**${s.file}`, (route) => {
      const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
      if (range === null) return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes' }, body: s.body });
      const from = Number(range[1]);
      const to = range[2] === '' ? s.body.length - 1 : Math.min(Number(range[2]), s.body.length - 1);
      return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${s.body.length}` }, body: s.body.subarray(from, to + 1) });
    });
  }
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.mouse.move(700, 300);
  await sleep(4000);
  return { context, page };
}

const readAudio = () => {
  const audio = [...window.__audios, ...document.querySelectorAll('audio')].find((a) => a.currentSrc.includes('/__shell/'));
  return audio ? { src: audio.currentSrc.replace(/^.*\/__shell\//, ''), paused: audio.paused, at: audio.currentTime, length: audio.duration } : null;
};
const playings = (page) => page.evaluate(() => window.__shell.sent.filter((m) => m.kind === 'playing'));
const lastPlaying = async (page) => (await playings(page)).at(-1)?.data;

/** Waits until the newest "playing" the page sent passes [test]; returns it (or the newest, if it never did). */
async function waitPlaying(page, test, ms = 6000) {
  const end = Date.now() + ms;
  for (;;) {
    const last = await lastPlaying(page);
    if ((last !== undefined && test(last)) || Date.now() > end) return last;
    await sleep(150);
  }
}

/** The bar folded to its tile at first: pressed open, as drive-player-tv.cjs does. */
async function openBar(page) {
  if ((await page.locator('[data-bar-led]').count()) > 0) return;
  const tile = page.locator('span[data-companion-avoid] > button').first();
  if ((await tile.count()) > 0) await tile.click().catch(() => undefined);
  await sleep(800);
}

async function plainBrowser(browser) {
  console.log('A plain browser: no app');
  const { context, page } = await openPage(browser, false);
  const there = await page.evaluate(() => 'debaserShell' in window);
  check(!there, 'there is no app object on a plain browser');
  await openBar(page);
  const key = page.getByRole('button', { name: 'Paused' }).first();
  await key.click({ timeout: 20000 }).catch((error) => console.log(`  NOTE no play key pressed: ${String(error.message).split('\n')[0]}`));
  await sleep(2500);
  const audio = await page.evaluate(readAudio);
  const seen = await page.evaluate(() => ({ audios: [...window.__audios].map((a) => a.currentSrc.slice(-40)), keys: [...document.querySelectorAll('button[title]')].map((b) => b.title).filter((t) => /track|Paused|Playing|Looping/.test(t)) }));
  check(audio !== null && !audio.paused && audio.at > 0.5, "the bar's own keys play the song as before", JSON.stringify({ audio, seen }));
  await context.close();
}

async function inTheApp(browser) {
  console.log('Inside the pretend app');
  const { context, page } = await openPage(browser, true);
  const hello = await page.evaluate(() => window.__shell.sent.find((m) => m.kind === 'hello') ?? null);
  check(hello !== null, 'the page says hello to the app', JSON.stringify(hello));

  const first = await waitPlaying(page, () => true);
  const titles = SONGS.map((s) => s.title);
  check(first !== undefined && titles.includes(first.title) && first.playing === false, 'before any press the app is told what is loaded, paused', JSON.stringify(first));
  if (first !== undefined) {
    const song = SONGS.find((s) => s.title === first.title);
    check(first.by === (song?.credit || 'DEBASER.SITE'), 'with its credit, or DEBASER.SITE when it has none', JSON.stringify(first.by));
  }

  await page.evaluate(() => window.__shell.key('play'));
  const playingNow = await waitPlaying(page, (d) => d.playing === true);
  await sleep(1500);
  let audio = await page.evaluate(readAudio);
  check(audio !== null && !audio.paused, "the app's PLAY plays the song", JSON.stringify(audio));
  check(playingNow?.playing === true, 'and the app is told it plays', JSON.stringify(playingNow));

  const measured = await waitPlaying(page, (d) => d.length !== null);
  check(measured !== undefined && measured.length !== null && Math.abs(measured.length - 30) < 1 && measured.can.includes('seek'), 'once the length is known the app gets it, and may seek', JSON.stringify(measured));
  check(measured !== undefined && ['next', 'previous'].every((k) => measured.can.includes(k)), 'NEXT and PREVIOUS are offered');

  const before = (await lastPlaying(page))?.title ?? '(nothing told)';
  await page.evaluate(() => window.__shell.key('next'));
  const afterNext = await waitPlaying(page, (d) => d.title !== before);
  check(afterNext !== undefined && afterNext.title !== before && titles.includes(afterNext.title), "the app's NEXT moves to the next song, and the app is told", JSON.stringify({ before, after: afterNext?.title }));
  await sleep(1500);
  await page.evaluate(() => window.__shell.key('previous'));
  const afterPrevious = await waitPlaying(page, (d) => d.title === before);
  check(afterPrevious?.title === before, "the app's PREVIOUS goes back", JSON.stringify(afterPrevious?.title));

  await sleep(1500);
  await page.evaluate(() => window.__shell.key('seek', 12));
  await sleep(1000);
  audio = await page.evaluate(readAudio);
  const sought = await waitPlaying(page, (d) => d.seconds >= 11.5);
  check(audio !== null && audio.at >= 11.5 && audio.at < 15, "the app's seek moves the song", JSON.stringify(audio));
  check(sought !== undefined && sought.seconds >= 11.5 && sought.seconds < 15, 'and the app hears the new place at once', JSON.stringify(sought));

  const counted = (await playings(page)).length;
  await sleep(6000);
  const steady = (await playings(page)).length - counted;
  check(steady >= 1 && steady <= 3, 'while it simply plays, the time goes at most every 5 seconds', `${steady} in 6 s`);

  await page.evaluate(() => window.__shell.key('pause'));
  const pausedNow = await waitPlaying(page, (d) => d.playing === false);
  await sleep(800);
  audio = await page.evaluate(readAudio);
  check(audio !== null && audio.paused && pausedNow?.playing === false, "the app's PAUSE pauses, and the app is told", JSON.stringify({ audio, pausedNow }));

  await openBar(page);
  await page.getByRole('button', { name: 'Paused' }).first().click({ timeout: 20000 }).catch((error) => console.log(`  NOTE no play key pressed: ${String(error.message).split('\n')[0]}`));
  const fromBar = await waitPlaying(page, (d) => d.playing === true);
  check(fromBar?.playing === true, "the bar's own key tells the app too", JSON.stringify(fromBar));

  const sent = await page.evaluate(() => window.__shell.sent.map((m) => m.kind));
  check(!sent.includes('not-json'), 'everything the page sent was a proper message');
  const times = (await playings(page)).map((m) => m.at);
  const closest = times.slice(1).reduce((least, at, i) => Math.min(least, at - times[i]), Infinity);
  check(closest >= 240, 'never two "playing" closer than a quarter second (the app allows 4 a second)', `${closest} ms`);
  console.log(`  ${times.length} "playing" in all`);
  await context.close();
}

(async () => {
  let server = null;
  let browser = null;
  try {
    if (SERVE) {
      // Cut off from the live site, as `scripts/dev-mock-live.cjs` does it: mock sign-in, every data switch on mock, and
      // the database's address and key EMPTY, so nothing that missed a switch can reach it.
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 90 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/forum`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({
      executablePath: findChrome(),
      headless: !flag('--headed'),
      args: ['--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
    });
    await plainBrowser(browser);
    await inTheApp(browser);
    check(reachedOut.length === 0, 'nothing asked the live site or a database', JSON.stringify([...new Set(reachedOut)]));
    check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1200)}`);
  } finally {
    if (browser !== null) await browser.close();
    if (server !== null) {
      try {
        execSync(`taskkill /PID ${server.pid} /T /F`, { stdio: 'ignore' });
      } catch {}
    }
  }
  console.log(`\n${passed} passed, ${failed.length} failed.`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
})();
