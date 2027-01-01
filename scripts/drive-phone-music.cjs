// Phone MY MUSIC (SPEC-android-app.md, step 5; card R1130-71), against a LOCAL dev server only (mock data sources):
//   node scripts/drive-phone-music.cjs http://localhost:3371
// Never point it at the live site.
//
// Signed out, on mock data: four songs are put in this browser's mock catalogue (FILES) and their sound files are
// answered by the drive itself (a few seconds of silence), so nothing outside is asked. Then, as a phone at 390x700:
// FILES AUDIO lists them; PLAY starts one (the page's audio element runs, NOW PLAYING and the music bar name it); QUEUE
// adds three; the QUEUE tab lists them in that order; dragging the last row's handle above the first reorders it, and the
// order is still there after a reload (the browser's own room); ▼ and × change it; NEXT plays the queue's first. Every tab
// draws with no page error and no sideways scroll at 390 and 360 wide; the phone's own keys are 44 px at least;
// /m/queue opens the QUEUE tab; the music bar's title leads to MY MUSIC.
const path = require('node:path');
const fs = require('node:fs');
const { open, goto, close } = require('./browser.cjs');

// (`--base <url>` too, as Temp/run-mock-drive.cjs hands it over.)
const base = process.argv[process.argv[2] === '--base' ? 3 : 2] || 'http://localhost:3371';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-music: local dev servers only');
  process.exit(2);
}
const outDir = path.join(__dirname, '..', 'Temp', 'drive-phone-music');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/** A few seconds of silence as a WAV file: 8 kHz, 16-bit, mono. */
function silentWav(seconds) {
  const samples = 8000 * seconds;
  const data = samples * 2;
  const wav = Buffer.alloc(44 + data);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + data, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(data, 40);
  return wav;
}
const WAV = silentWav(30);

const at = '2026-12-01T00:00:00.000Z';
const SONGS = [1, 2, 3, 4].map((n) => ({
  id: `drive-song-${n}`,
  kind: 'audio',
  bucket: 'media',
  path: `drive/song-${n}.wav`,
  src: `/drive-audio/song-${n}.wav`,
  sha256: `drive-sha-${n}`,
  bytes: WAV.length,
  mime: 'audio/wav',
  length: '0:30',
  title: `DRIVE SONG ${n}`,
  credit: 'THE DRIVE',
  tags: [],
  folderPath: null,
  source: 'upload',
  uploadedBy: null,
  uploadedByLabel: 'THE DRIVE',
  createdAt: `2026-12-01T00:0${n}:00.000Z`,
}));

async function phoneSession(size) {
  const session = await open({ size, mobile: true, reducedMotion: true });
  session.own = [];
  session.page.on('pageerror', (error) => {
    const stack = String(error.stack || error.message);
    const first = /https?:\/\/[^\s)]+/.exec(stack);
    if (first === null || first[0].startsWith(base)) session.own.push(stack.split('\n').slice(0, 2).join(' '));
  });
  await session.context.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  await session.context.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
  await session.context.route('**/drive-audio/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }));
  // The four songs in this browser's mock catalogue, once (a reload keeps what the page has written since).
  await session.context.addInitScript((songs) => {
    if (window.localStorage.getItem('debaser.media.items.v1') === null) window.localStorage.setItem('debaser.media.items.v1', JSON.stringify(songs));
    window.__media = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (!window.__media.includes(this)) window.__media.push(this);
      return play.apply(this, args);
    };
  }, SONGS);
  return session;
}

/** No sideways scroll on the page, and (where the screen is the phone's own) every phone key 44 px at least. */
async function layout(page, where, keys = true) {
  const seen = await page.evaluate(() => {
    const doc = document.scrollingElement;
    const body = document.querySelector('.phone-music-body');
    const keys = [...document.querySelectorAll('.phone-music-tabs .phone-key, .phone-music-body .phone-key, .phone-queue-handle, .phone-thumb-key')]
      .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
      .map((el) => ({ text: el.textContent.trim().slice(0, 20), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
      .filter((k) => k.h > 0 && k.w > 0);
    return { docWide: doc.scrollWidth - window.innerWidth, bodyWide: body ? body.scrollWidth - body.clientWidth : 0, small: keys.filter((k) => k.h < 43.5 || k.w < 43.5) };
  });
  ok(`${where}: no sideways scroll`, seen.docWide <= 0 && seen.bodyWide <= 0, `page ${seen.docWide}, body ${seen.bodyWide}`);
  if (keys) ok(`${where}: every phone key 44 px at least`, seen.small.length === 0, JSON.stringify(seen.small.slice(0, 5)));
}

const queueTitles = (page) => page.evaluate(() => [...document.querySelectorAll('.phone-queue-title')].map((el) => el.textContent.trim().replace(/^♪ /, '')));
const playing = (page) => page.evaluate(() => (window.__media || []).some((m) => !m.paused));
const tab = async (page, key) => {
  await page.click(`[data-music-tab="${key}"]`);
  await page.waitForSelector(`[data-music-body="${key}"]`, { timeout: 10000 });
  await sleep(400);
};
async function waitFor(fn, ms = 10000) {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value || Date.now() - start > ms) return value;
    await sleep(250);
  }
}

async function mainRun() {
  const session = await phoneSession([390, 700]);
  const { page } = session;
  try {
    await goto(page, `${base}/m/music?tab=files`, { settle: 2500 });
    await page.waitForSelector('[data-files-song]', { timeout: 20000 }).catch(() => {});
    const rows = await page.evaluate(() => [...document.querySelectorAll('[data-files-song]')].map((el) => el.getAttribute('data-files-song')));
    const selected = await page.getAttribute('[data-music-tab="files"]', 'aria-selected');
    ok('FILES AUDIO: ?tab=files opens it, the four songs listed', selected === 'true' && SONGS.every((s) => rows.includes(s.id)), JSON.stringify({ selected, rows }));
    await layout(page, 'FILES AUDIO 390');

    // PLAY: the page's own audio element runs, NOW PLAYING and the music bar name the song.
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    const ran = await waitFor(() => playing(page));
    const bar = await page.textContent('.phone-mini-name').catch(() => null);
    await tab(page, 'now');
    const now = await page.evaluate(() => ({ title: document.querySelector('[data-now-title]')?.textContent, state: document.querySelector('[data-now-playing]')?.getAttribute('data-now-playing') }));
    ok('PLAY: the song plays, NOW PLAYING and the music bar name it', ran && bar === 'DRIVE SONG 1' && now.title === 'DRIVE SONG 1' && now.state === 'playing', JSON.stringify({ ran, bar, now }));
    ok('the tab is in the address', page.url().endsWith('/m/music'), page.url().replace(base, ''));
    await layout(page, 'NOW PLAYING 390');

    // QUEUE three, then the QUEUE tab lists them in that order.
    await tab(page, 'files');
    for (const n of [2, 3, 4]) {
      await page.click(`button[aria-label="Queue DRIVE SONG ${n}"]`);
      await waitFor(() => page.evaluate((id) => document.querySelector(`[data-files-song="${id}"] [role="status"]`)?.textContent === 'ADDED TO THE QUEUE.', `drive-song-${n}`), 8000);
    }
    await tab(page, 'queue');
    await page.waitForSelector('.phone-queue-title', { timeout: 10000 }).catch(() => {});
    let order = await queueTitles(page);
    ok('QUEUE: the three queued, in the order queued', JSON.stringify(order) === JSON.stringify(['DRIVE SONG 2', 'DRIVE SONG 3', 'DRIVE SONG 4']), JSON.stringify(order));
    await layout(page, 'QUEUE 390');

    // Drag the last row by its handle above the first.
    const handle = page.locator('[data-queue-unit] [data-queue-handle]').nth(2);
    const from = await handle.boundingBox();
    const first = await page.locator('[data-queue-unit]').first().boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    for (let step = 1; step <= 8; step++) {
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + ((first.y + 4 - (from.y + from.height / 2)) * step) / 8);
      await sleep(60);
    }
    const line = await page.evaluate(() => document.querySelector('[data-queue-drop]')?.getAttribute('data-queue-drop') ?? null);
    await page.mouse.up();
    await waitFor(async () => (await queueTitles(page))[0] === 'DRIVE SONG 4', 6000);
    order = await queueTitles(page);
    ok('QUEUE: the last row dragged by its handle above the first lands first (a line shows where while dragging)', JSON.stringify(order) === JSON.stringify(['DRIVE SONG 4', 'DRIVE SONG 2', 'DRIVE SONG 3']) && line === 'above', JSON.stringify({ order, line }));

    await goto(page, `${base}/m/music?tab=queue`, { settle: 2500 });
    await page.waitForSelector('.phone-queue-title', { timeout: 15000 }).catch(() => {});
    order = await queueTitles(page);
    ok('QUEUE: the new order is still there after a reload', JSON.stringify(order) === JSON.stringify(['DRIVE SONG 4', 'DRIVE SONG 2', 'DRIVE SONG 3']), JSON.stringify(order));

    await page.click('button[aria-label="Move ♪ DRIVE SONG 4 down"]');
    await waitFor(async () => (await queueTitles(page))[0] === 'DRIVE SONG 2', 6000);
    order = await queueTitles(page);
    ok('QUEUE: ▼ moves a row down one place', JSON.stringify(order) === JSON.stringify(['DRIVE SONG 2', 'DRIVE SONG 4', 'DRIVE SONG 3']), JSON.stringify(order));
    await page.click('button[aria-label="Take ♪ DRIVE SONG 3 out"]');
    await waitFor(async () => (await queueTitles(page)).length === 2, 6000);
    order = await queueTitles(page);
    ok('QUEUE: × takes a row out', JSON.stringify(order) === JSON.stringify(['DRIVE SONG 2', 'DRIVE SONG 4']), JSON.stringify(order));

    // NEXT plays the queue's first; it leaves the queue.
    await tab(page, 'now');
    await page.click('[data-now-next]');
    const next = await waitFor(() => page.evaluate(() => (document.querySelector('[data-now-title]')?.textContent === 'DRIVE SONG 2' ? 'DRIVE SONG 2' : null)), 10000);
    // What the screen and the music bar say after the press, for reading when it goes wrong.
    const after = await page.evaluate(() => ({
      now: document.querySelector('[data-now-title]')?.textContent ?? document.querySelector('[data-now-playing]')?.getAttribute('data-now-playing') ?? null,
      bar: document.querySelector('[data-mini-player] [data-mini-title], .phone-mini-title')?.textContent ?? null,
      playing: (window.__media || []).filter((m) => !m.paused).map((m) => m.currentSrc.split('/').pop()),
    }));
    await tab(page, 'queue');
    await waitFor(async () => (await queueTitles(page)).length > 0 || (await page.evaluate(() => /NOTHING QUEUED/.test(document.querySelector('.phone-music-body')?.textContent ?? ''))), 8000);
    order = await queueTitles(page);
    const body = await page.evaluate(() => (document.querySelector('.phone-music-body')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 160));
    ok('NEXT: plays the queue\'s first, and the queue moves up', next === 'DRIVE SONG 2' && JSON.stringify(order) === JSON.stringify(['DRIVE SONG 4']), JSON.stringify({ next, order, after, body }));

    // The music bar's title leads to MY MUSIC.
    const barHref = await page.getAttribute('.phone-mini-title', 'href').catch(() => null);
    ok('the music bar\'s title leads to MY MUSIC', barHref === '/m/music', String(barHref));
    // ...and pressed from the QUEUE tab (the screen stays mounted), it lands on NOW PLAYING, not the tab it left
    // (Gemini's find, 2026-12-01: the tab was read from the address only once).
    await page.click('.phone-mini-title');
    await waitFor(() => page.evaluate(() => document.querySelector('[data-music-tab="now"]')?.getAttribute('aria-selected') === 'true'), 6000);
    const landed = await page.evaluate(() => ({ now: document.querySelector('[data-music-tab="now"]')?.getAttribute('aria-selected'), body: document.querySelector('[data-music-body]')?.getAttribute('data-music-body'), path: location.pathname + location.search }));
    ok('the music bar\'s title from QUEUE lands on NOW PLAYING', landed.now === 'true' && landed.body === 'now' && landed.path === '/m/music', JSON.stringify(landed));
  } catch (error) {
    ok('MY MUSIC: the run reached its end', false, String(error.message).split('\n')[0]);
    await session.page.screenshot({ path: path.join(outDir, 'main-failed.png') }).catch(() => {});
  } finally {
    ok("MY MUSIC: no page errors from the site's code", session.own.length === 0, session.own.slice(0, 3).join(' | '));
    await close(session);
  }
}

async function tabsRun(size) {
  const session = await phoneSession(size);
  const { page } = session;
  const where = `${size[0]} wide`;
  try {
    await goto(page, `${base}/m/music`, { settle: 2500 });
    for (const key of ['now', 'queue', 'lists', 'radio', 'history', 'mine', 'files']) {
      await tab(page, key);
      const drawn = await page.evaluate(() => (document.querySelector('.phone-music-body')?.textContent ?? '').trim().length > 0);
      ok(`${where}: the ${key} tab draws something`, drawn);
      await layout(page, `${where} ${key}`, ['now', 'queue', 'files'].includes(key));
    }
    // What the server answers first (a 307 to the tab, or a page that forwards in the browser), then where the page lands.
    const answer = await page.evaluate(async (url) => { const r = await fetch(url, { redirect: 'manual' }); return `${r.type} ${r.status}`; }, `${base}/m/queue`).catch((e) => String(e));
    await goto(page, `${base}/m/queue`, { settle: 2000 });
    await page.waitForURL((url) => url.pathname === '/m/music' && url.search === '?tab=queue', { timeout: 30000 }).catch(() => {});
    const selected = await page.waitForSelector('[data-music-tab="queue"][aria-selected="true"]', { timeout: 15000 }).then(() => 'true').catch(() => null);
    ok(`${where}: /m/queue opens MY MUSIC on the QUEUE tab`, page.url().endsWith('/m/music?tab=queue') && selected === 'true', `${page.url().replace(base, '')} (first answer: ${answer})`);
    await goto(page, `${base}/m`, { settle: 1500 });
    const thumb = await page.evaluate(() => [...document.querySelectorAll('.phone-thumb-key')].find((el) => el.textContent.trim() === 'MY MUSIC')?.getAttribute('href') ?? null);
    ok(`${where}: the thumb bar's MY MUSIC opens the phone screen`, thumb === '/m/music', String(thumb));
  } catch (error) {
    ok(`${where}: the run reached its end`, false, String(error.message).split('\n')[0]);
  } finally {
    ok(`${where}: no page errors from the site's code`, session.own.length === 0, session.own.slice(0, 3).join(' | '));
    await close(session);
  }
}

(async () => {
  await mainRun();
  // `--main`: the playing, queueing and reordering run alone (the tabs at two widths take longer and rarely change).
  if (!process.argv.includes('--main')) {
    await tabsRun([390, 700]);
    await tabsRun([360, 640]);
  }
  const failed = results.filter((r) => !r.pass);
  console.log(`\ndrive-phone-music: ${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
