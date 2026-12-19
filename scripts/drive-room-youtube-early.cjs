/*
 * Drives the crash of 2026-12-19 in a real browser (Luke: "the site is crashing currently after a few seconds on it"). Signed in,
 * a YouTube video waits paused in your own room and the room's window is open. The page is loaded again; it makes YouTube's
 * player, and a few seconds later takes charge of the room, because no other device of yours is in it. Letting go as a follower
 * puts the player's speed back to 1. YouTube's player object is there at once, but its methods come only when its frame answers,
 * so a slow YouTube made that an error in an effect's clean-up, and the whole page went to "This page couldn't load".
 *
 * Three visits side by side, each with a store of its own:
 *   1. YouTube answers at once, before the page takes charge: the page stands.
 *   2. YouTube answers only after the page has taken charge: the page stands, and PLAY reaches YouTube once it has answered.
 *   3. The same as 2, with the wait for YouTube cut out of the script as it is served (the old code): the page must go down. It
 *      proves this drive still sees the crash.
 * On a tree without the fix, 2 goes down and 3 has nothing to cut.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-youtube-early.cjs
 *
 * For a local server on mock data only. YouTube is never asked: its script is a stand-in served here, which answers when told to.
 * On the mock store nobody answers for the room, so the page waits its full ten seconds before it takes charge; on the live site
 * the room answers in one to three. Not in `npm run checks`: it needs a running site.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3317';
const SHOTS = join('Temp', 'browse', 'room-youtube-early');
mkdirSync(SHOTS, { recursive: true });

/** YouTube's player as its own script makes it: an object at once, its methods only when its frame answers (`answer`). */
const STAND_IN_YT = `(() => {
  const STATE = { unstarted: -1, ended: 0, playing: 1, paused: 2, buffering: 3, cued: 5 };
  window.__yt = [];
  window.YT = {
    PlayerState: STATE,
    Player: function (element, options) {
      const player = this;
      const held = { calls: [], answered: false, gone: false, playing: false };
      const say = (data) => setTimeout(() => !held.gone && options.events.onStateChange({ data }), 30);
      const told = (name, act) => (...given) => { held.calls.push(name + '(' + given.join(', ') + ')'); if (act) act(); };
      let base = 0, since = 0;
      const now = () => (held.playing ? base + (Date.now() - since) / 1000 : base);
      player.destroy = () => { held.gone = true; };
      held.answer = () => {
        if (held.gone || held.answered) return;
        held.answered = true;
        Object.assign(player, {
          playVideo: told('playVideo', () => { if (!held.playing) { since = Date.now(); held.playing = true; say(STATE.playing); } }),
          pauseVideo: told('pauseVideo', () => { if (held.playing) { base = now(); held.playing = false; say(STATE.paused); } }),
          seekTo: told('seekTo'),
          setVolume: told('setVolume'),
          mute: told('mute'),
          unMute: told('unMute'),
          setPlaybackRate: told('setPlaybackRate'),
          getCurrentTime: now,
          getDuration: () => 600,
          getVideoData: () => ({ isLive: false }),
        });
        options.events.onReady();
      };
      element.replaceWith(document.createElement('iframe'));
      window.__yt.push(held);
      if (window.__youtubeAnswers === 'at once') setTimeout(held.answer, 60);
    },
  };
  if (typeof window.onYouTubeIframeAPIReady === 'function') window.onYouTubeIframeAPIReady();
})()`;

/**
 * Before the page's own scripts, on every load: a made-up account in the browser's mock store and one file to start the room with;
 * and, on the load after `drive.put-on` is set, a YouTube video on in the room, paused at the start, as Luke's was. Put there once
 * the page before has gone, so nothing of its writes over it. What the page writes of the room, and its goodbye, are noted.
 */
const BEFORE = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [user], sessionUserId: user.id }));
      const file = { id: 'early-1', kind: 'video', bucket: '', path: '', src: '/drive-early.wav', sha256: 'early-1', bytes: 1, mime: 'video/webm', length: '0:20', title: 'THE FIRST FILE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() };
      localStorage.setItem('debaser.media.items.v1', JSON.stringify([file]));
    }
    if (sessionStorage.getItem('drive.put-on') === 'next') {
      sessionStorage.removeItem('drive.put-on');
      const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
      const at = new Date().toISOString();
      const id = crypto.randomUUID();
      const link = { url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', kind: 'youtube', title: 'A YOUTUBE VIDEO' };
      tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
      Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: false, updatedAt: at });
      localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    }
    window.__noted = [];
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'debaser.watch.v1') window.__noted.push(['the room written', performance.now()]);
      return set.call(this, key, value);
    };
    new BroadcastChannel('debaser-watch').onmessage = ({ data }) => data.type === 'bye' && window.__noted.push(['the goodbye', performance.now()]);
  } catch {}
})()`;

/** Twenty seconds of silence for the file the room starts with. */
function silence() {
  const data = 8000 * 20;
  const wav = Buffer.alloc(44 + data, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + data, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(data, 40);
  return wav;
}

/** The wait for YouTube in the speed's setter (`youtube-player.ts`), as a dev server or a build serves it. */
const THE_WAIT = [/(if\s*\(\s*)this\.ready(\s*\)\s*\{?\s*this\.player\?\.setPlaybackRate\()/g, /()this\.ready(\s*&&\s*\(?this\.player\?\.setPlaybackRate\()/g];

/** One visit: the room made, YouTube put on in it, the page loaded again, and what became of it in its first thirty seconds. */
async function visit(browser, { name, answers, oldCode }) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const thrown = [];
  const complained = [];
  let cuts = 0;
  try {
    await context.addInitScript((how) => (window.__youtubeAnswers = how), answers);
    await context.addInitScript(BEFORE);
    await context.route(/^https?:\/\/([^/]*\.)?(debaser\.site|supabase\.co)(:\d+)?\//, (route) => route.abort());
    await context.route('**/drive-early.wav', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: silence() }));
    await context.route(/^https:\/\/www\.youtube\.com\/iframe_api/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: STAND_IN_YT }));
    await context.route(/^https:\/\/www\.youtube\.com\/oembed/, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"title":"A YOUTUBE VIDEO","width":640,"height":360}' }));
    await context.route(/^https:\/\/(i\.ytimg\.com|www\.youtube-nocookie\.com)\//, (route) => route.fulfill({ status: 404, body: '' }));
    if (oldCode) {
      await context.route(/\/_next\/static\/chunks\/.*\.js/, async (route) => {
        const response = await route.fetch();
        const served = await response.text();
        const body = THE_WAIT.reduce((text, wait) => text.replace(wait, '$1true$2'), served);
        if (body !== served) cuts += 1;
        const headers = Object.fromEntries(Object.entries(response.headers()).filter(([name]) => !/^content-(encoding|length)$/i.test(name)));
        await route.fulfill({ status: response.status(), headers, body });
      });
    }
    page.on('pageerror', (error) => thrown.push(error.message));
    page.on('console', (message) => message.type() === 'error' && complained.push(message.text()));

    // PLAY on a file in FILES makes your room and opens its window, as a person does it.
    await page.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForFunction(() => {
      for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) [...document.querySelectorAll('button')].find((key) => key.textContent.trim() === words)?.click();
      const play = document.querySelector('button[aria-label=\'Play "THE FIRST FILE" here\']');
      if (play !== null) {
        play.click();
        return true;
      }
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((key) => key.textContent.includes('THE FIRST FILE')) ?? shut.find((key) => key.textContent.includes('[+] VIDEOS')))?.click();
      return false;
    }, null, { timeout: 180000, polling: 500 });
    await page.waitForSelector('[data-dock-window="stream"] [data-watch-video="host"]', { timeout: 60000 });

    // The video on in the room, and the page loaded again.
    await page.evaluate(() => sessionStorage.setItem('drive.put-on', 'next'));
    thrown.length = 0;
    complained.length = 0;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 180000 });
    const stage = '[data-dock-window="stream"] [data-watch-embed="youtube"]';
    const first = await page.waitForFunction((at) => (window.__yt?.length > 0 ? (document.querySelector(at)?.getAttribute('data-watch-video') ?? false) : false), stage, { timeout: 90000 });
    assert.equal(await first.jsonValue(), 'viewer', 'the page follows its room at first, with YouTube\'s player made');

    // It takes charge of the room, or goes down as it does.
    const inCharge = await page.waitForFunction((at) => {
      if (/This page couldn.t load/.test(document.body.innerText)) return { down: true, at: performance.now() };
      return document.querySelector(at)?.getAttribute('data-watch-video') === 'host' ? { down: false, at: performance.now() } : false;
    }, stage, { timeout: 60000 });
    const { at } = await inCharge.jsonValue();

    // YouTube answers now, if it hasn't, and PLAY in the room reaches it: the page stands and the room works.
    const end = await page.waitForFunction(() => {
      if (/This page couldn.t load/.test(document.body.innerText)) return 'down';
      const youtube = window.__yt[window.__yt.length - 1];
      youtube.answer();
      if (youtube.playing) return 'plays';
      if (!window.__pressed) {
        const play = [...document.querySelectorAll('button[aria-label="Play"]')].find((key) => key.closest('[data-dock-window="stream"], [data-stream-bar]') !== null && !key.disabled);
        if (play !== undefined) {
          window.__pressed = true;
          play.click();
        }
      }
      return false;
    }, null, { timeout: 30000, polling: 100 });
    let became = await end.jsonValue();
    if (became === 'plays') {
      const stood = await page.waitForFunction(() => (/This page couldn.t load/.test(document.body.innerText) ? 'down' : performance.now() > 30000 ? 'plays' : false), null, { timeout: 60000, polling: 250 });
      became = await stood.jsonValue();
    }
    const { noted, calls, says } = await page.evaluate(() => ({
      noted: window.__noted.map(([what, when]) => [what, when]),
      calls: window.__yt[window.__yt.length - 1].calls,
      says: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 160),
    }));
    await page.screenshot({ path: join(SHOTS, `${name}.png`) });
    return { became, at, noted, calls, says, thrown, complained, cuts };
  } catch (error) {
    const says = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 300)).catch(() => '?');
    await page.screenshot({ path: join(SHOTS, `${name}.png`) }).catch(() => undefined);
    const errors = [...thrown, ...complained].slice(0, 4).map((line) => line.split('\n')[0].slice(0, 200));
    throw new Error(`${error.message.split('\n')[0]}\n      it shows: ${says}\n      errors: ${errors.join(' | ') || 'none'}`);
  } finally {
    await context.close();
  }
}

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;
const wentDown = (seen) => {
  const last = seen.noted.filter(([, when]) => Math.abs(when - seen.at) < 1500).map(([what, when]) => `${what} at ${seconds(when)}`);
  const heard = [...seen.thrown, ...seen.complained];
  const why = heard.find((line) => /is not a function|TypeError/.test(line)) ?? heard[0] ?? 'nothing in the console';
  return `the page went down ${seconds(seen.at)} after the load, with ${last.join(', ') || 'nothing noted beside it'}\n      it shows: ${seen.says}\n      the error: ${why.split('\n')[0].slice(0, 200)}`;
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const faults = [];
  const step = (what, good, said) => {
    console.log(`  ${good ? 'ok ' : 'RED'} ${what}\n      ${said}`);
    if (!good) faults.push(what);
  };
  try {
    const [early, late, old] = await Promise.allSettled([
      visit(browser, { name: '1-at-once', answers: 'at once', oldCode: false }),
      visit(browser, { name: '2-late', answers: 'late', oldCode: false }),
      visit(browser, { name: '3-late-wait-cut', answers: 'late', oldCode: true }),
    ]);
    const stands = (seen) => `took charge ${seconds(seen.at)} after the load, and stands 30 s after it; PLAY reached YouTube (${seen.calls.join(' ')}); uncaught errors: ${seen.thrown.join(' | ') || 'none'}`;
    const good = (seen) => seen.became === 'plays' && seen.thrown.length === 0;
    const judge = (what, result, right, said) => (result.status === 'rejected' ? step(what, false, `the visit itself failed: ${result.reason.message}`) : step(what, right(result.value), said(result.value)));

    judge('1. YouTube answers at once: the page stands', early, good, (seen) => (seen.became === 'plays' ? stands(seen) : wentDown(seen)));
    judge('2. YouTube answers after the page takes charge of its room: the page stands', late, good, (seen) => (seen.became === 'plays' ? stands(seen) : wentDown(seen)));
    if (old.status === 'fulfilled' && old.value.cuts === 0 && late.status === 'fulfilled' && late.value.became === 'down') {
      console.log('  --  3. nothing to cut: the script served here has no wait for YouTube, so 2 is the old code');
    } else {
      judge('3. with that wait cut out of the served script the page goes down, so this drive sees the crash', old, (seen) => seen.cuts > 0 && seen.became === 'down' && [...seen.thrown, ...seen.complained].some((line) => line.includes('setPlaybackRate is not a function')), (seen) =>
        seen.cuts === 0 ? 'the wait was not found in the served script, so nothing was cut and this proves nothing' : seen.became === 'down' ? wentDown(seen) : `cut ${seen.cuts} time(s), and the page still stands`,
      );
    }
  } finally {
    await browser.close();
  }
  console.log(faults.length === 0 ? '\nPASSED' : `\nFAILED: ${faults.length} of 3`);
  process.exitCode = faults.length === 0 ? 0 : 1;
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
