/*
 * The keys above the player in a real browser (R1201-33; Luke, 2026-12-01: "room and window here should be made into two
 * buttons more centered, room being a tv icon, window being a globe icon. matching the theme."). Not in `npm run checks`:
 * it needs a running site.
 *
 *   node scripts/drive-corner-shelf.cjs --base http://localhost:3347 [--before] [--out Temp/browse/corner-shelf]
 *
 * For a local dev server on mock data only (NEXT_PUBLIC_SUPABASE_URL empty). It signs nobody in: a visitor presses play,
 * which starts their own room in the browser's store, so the room's key shows. The one thing it asks of the network is
 * the dev server. Held, at 1366 x 768 and 1920 x 1080:
 *   1. nothing to bring back: the shelf holds no key;
 *   2. a song on: the room key, its middle at the middle of the screen, standing just above the bar (a gap of 2 to 12 px),
 *      reading ROOM (the TV's stand-in) and no request for the undrawn TV; the page window's foot ends above the shelf;
 *   3. the window put away too: the room key then the globe key, side by side, the pair still centred, the globe reading
 *      WINDOW, the tab order room then window, each key at least 32 px tall;
 *   4. the player folded to its tile: the pair centred on the bottom edge;
 * and at 390 x 844 nothing scrolls sideways with the globe key out (the window put away; no song in the phone shape).
 * `--before` only takes the pictures (the code before R1201-33 fails the measures by design).
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync, rmSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3347');
const BEFORE = args.includes('--before');
const OUT = opt('--out', join('Temp', 'browse', 'corner-shelf'));
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const check = (ok, what) => {
  if (BEFORE) {
    console.log(`  ${ok ? 'ok' : '--'}  (before) ${what}`);
    return;
  }
  assert.ok(ok, what);
  pass(what);
};

const HOOK = `(() => {
  const Orig = window.Audio;
  window.__audios = [];
  window.Audio = function (...args) { const made = new Orig(...args); window.__audios.push(made); return made; };
  window.Audio.prototype = Orig.prototype;
})()`;
// A mock site has no songs: one quiet tone, written into assets/audio/_drive/ and listed in the mock shelf's store.
const DRIVE_AUDIO = join('assets', 'audio', '_drive');
function writeTone() {
  mkdirSync(DRIVE_AUDIO, { recursive: true });
  const rate = 8000;
  const samples = Buffer.alloc(rate * 45);
  for (let at = 0; at < samples.length; at += 1) samples[at] = 128 + Math.round(6 * Math.sin((2 * Math.PI * 220 * at) / rate));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  writeFileSync(join(DRIVE_AUDIO, 'shelf-tone.wav'), Buffer.concat([header, samples]));
}
const SEED = `(() => {
  try {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    const track = { id: 'shelf-tone', title: 'SHELF TONE', credit: 'THE DRIVE', kind: 'TEST', src: '/assets/audio/_drive/shelf-tone.wav', length: '0:45', tags: [], folderPath: null, shelf: 'bucket' };
    localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ tracks: [track] }));
    localStorage.setItem('debaser.audio.bar.v1', 'open');
  } catch {}
})()`;

/** Where the shelf, its keys, the bar and the page window are, in screen pixels. */
const measure = (page) =>
  page.evaluate(() => {
    const rect = (element) => {
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
    };
    // Before R1201-33 the shelf had no mark of its own: the fixed box round its keys.
    const shelf = document.querySelector('[data-corner-shelf]') ?? document.querySelector('[data-own-room-door], [data-restore-window]')?.closest('.fixed') ?? null;
    const keys = shelf ? [...shelf.querySelectorAll('button')] : [];
    const musicTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--music-top')) || 0;
    const frame = document.querySelector('[data-site-window="frame"]');
    const shown = frame && getComputedStyle(frame).display !== 'none' ? rect(frame) : null;
    return {
      w: innerWidth,
      h: innerHeight,
      scrollW: document.scrollingElement.scrollWidth,
      shelf: rect(shelf),
      where: shelf?.getAttribute('data-corner-shelf') ?? null,
      keys: keys.map((key) => ({ ...rect(key), text: key.innerText.replace(/\s+/g, ' ').trim(), label: key.getAttribute('aria-label') })),
      musicTop,
      frame: shown,
    };
  });

async function playSong(page) {
  for (let presses = 0; presses < 5; presses += 1) {
    const playing = await page.evaluate(() => {
      const element = window.__audios[window.__audios.length - 1];
      return element ? !element.paused : false;
    });
    if (playing) return;
    await page.evaluate(() => document.querySelector('[data-stream-bar-swap="stream"]')?.click());
    await page.evaluate(() => document.querySelector('button[aria-label="Previous track"]')?.parentElement.querySelectorAll('button')[1].click());
    await sleep(800);
  }
  throw new Error('the bar would not play the tone');
}

async function run(browser, width, height) {
  const name = `${width}x${height}`;
  console.log(`${name}${BEFORE ? ' (before)' : ''}`);
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(HOOK);
  await context.addInitScript(SEED);
  await context.route(/supabase\.co/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('request', (request) => {
    if (/\/assets\/icons\/(tv|globe)\.png/.test(request.url())) asked.push(request.url());
  });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForSelector('[data-bar-queue]', { timeout: 120000 });
  const notNow = page.getByText('NOT NOW', { exact: false });
  if (await notNow.count()) await notNow.first().click().catch(() => undefined);
  await sleep(1000);

  let at = await measure(page);
  if (width < 640) {
    // The phone shape: no song (the phone card's keys are another drive's business); the window put away, so the globe shows.
    await page.evaluate(() => {
      localStorage.setItem('debaser.shell.hidden.v1', 'on');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-restore-window]', { timeout: 60000 });
    await sleep(1200);
    at = await measure(page);
    await page.screenshot({ path: join(OUT, `${BEFORE ? 'before' : 'after'}-${name}.png`) });
    check(at.scrollW <= width, `${name}: nothing scrolls sideways (${at.scrollW} wide)`);
    check(at.shelf.left >= 0 && at.shelf.right <= width, `${name}: the shelf is inside the screen (${Math.round(at.shelf.left)} to ${Math.round(at.shelf.right)})`);
    await context.close();
    return errors;
  }

  check(at.keys.length === 0, `${name}: nothing to bring back, no key on the shelf`);

  await page.waitForFunction(() => window.__audios.length > 0, null, { timeout: 20000 });
  await playSong(page);
  await page.waitForSelector('[data-own-room-door="shut"]', { timeout: 15000 });
  await sleep(800);
  at = await measure(page);
  const middle = (box) => (box ? (box.left + box.right) / 2 : NaN);
  const barTop = at.h - at.musicTop;
  console.log(`     shelf ${JSON.stringify(at.shelf)}; bar top ${barTop}; keys ${JSON.stringify(at.keys.map((key) => key.text))}; window foot ${at.frame?.bottom}`);
  check(at.where === 'bar', `${name}: a song on, the shelf stands over the bar`);
  check(Math.abs(middle(at.shelf) - at.w / 2) <= 1, `${name}: the room key is centred (middle ${middle(at.shelf).toFixed(1)} of ${at.w / 2})`);
  const gap = barTop - at.shelf.bottom;
  check(gap >= 2 && gap <= 12, `${name}: just above the bar (a gap of ${gap.toFixed(1)} px)`);
  check(at.keys.length === 1 && at.keys[0].text === 'ROOM', `${name}: the room key reads ROOM until the TV is drawn (${JSON.stringify(at.keys.map((key) => key.text))})`);
  check(at.frame !== null && at.frame.bottom <= at.shelf.top + 0.5, `${name}: the page window's foot ends above the shelf (${at.frame?.bottom} over ${at.shelf.top})`);

  // The window put away: both keys.
  await page.locator('[data-hide-window-key]').click();
  await page.waitForSelector('[data-restore-window]', { timeout: 10000 });
  await sleep(800);
  at = await measure(page);
  await page.screenshot({ path: join(OUT, `${BEFORE ? 'before' : 'after'}-${name}.png`) });
  console.log(`     shelf ${JSON.stringify(at.shelf)}; keys ${JSON.stringify(at.keys.map((key) => [key.text, Math.round(key.left), Math.round(key.top), Math.round(key.width), Math.round(key.height)]))}`);
  const [room, globe] = at.keys;
  check(at.keys.length === 2 && room.text === 'ROOM' && globe.text === 'WINDOW', `${name}: the room key then the globe key, reading ROOM and WINDOW until drawn`);
  check(globe && room && globe.left >= room.right && Math.abs(globe.top - room.top) <= 4, `${name}: side by side, not stacked`);
  check(Math.abs(middle(at.shelf) - at.w / 2) <= 1, `${name}: the pair is centred (middle ${middle(at.shelf).toFixed(1)})`);
  check(at.keys.every((key) => key.height >= 32), `${name}: each key at least 32 px tall (${at.keys.map((key) => key.height).join(', ')})`);
  check(globe?.label === 'Bring back the site window', `${name}: the globe key keeps its spoken name`);
  // Tab order: the room key, then the globe key.
  await page.locator('[data-own-room-door] button').focus();
  await page.keyboard.press('Tab');
  const next = await page.evaluate(() => document.activeElement?.closest('[data-restore-window]') !== null);
  check(next, `${name}: Tab from the room key goes to the globe key`);

  // The player folded to its tile: no bar to stand on.
  await page.evaluate(() => {
    localStorage.setItem('debaser.audio.bar.v1', 'closed');
    window.dispatchEvent(new StorageEvent('storage', { key: 'debaser.audio.bar.v1' }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-restore-window]', { timeout: 60000 });
  await sleep(1200);
  at = await measure(page);
  console.log(`     folded: shelf ${JSON.stringify(at.shelf)}; where ${at.where}`);
  check(at.where === 'edge' && Math.abs(at.h - at.shelf.bottom - 8) <= 1, `${name}: the player folded, the shelf stands on the bottom edge (${(at.h - at.shelf.bottom).toFixed(1)} px up)`);
  check(Math.abs(middle(at.shelf) - at.w / 2) <= 1, `${name}: still centred`);
  await page.screenshot({ path: join(OUT, `${BEFORE ? 'before' : 'after'}-${name}-folded.png`) });

  check(asked.length === 0, `${name}: the undrawn TV and globe are never asked for (${asked.length})`);
  await context.close();
  return errors;
}

(async () => {
  writeTone();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--disable-audio-output'] });
  const errors = [];
  try {
    for (const [width, height] of [[1366, 768], [1920, 1080], [390, 844]]) errors.push(...(await run(browser, width, height)));
    check(errors.length === 0, `no page errors (${errors.join(' | ')})`);
    console.log(BEFORE ? `before pictures in ${OUT}` : `corner shelf: ${passed} passed, pictures in ${OUT}`);
  } catch (error) {
    console.error(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
    rmSync(join(DRIVE_AUDIO, 'shelf-tone.wav'), { force: true });
  }
})();
