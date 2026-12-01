// R1130-74: a room's YouTube link plays even when YouTube's loader (www.youtube.com/iframe_api) answers with a sign-in page.
//
// Measured in Luke's Edge on SERVER, 2026-11-30: with a set of Google cookies YouTube calls a mismatch, iframe_api answers
// 302 to accounts.google.com/CookieMismatch, the browser refuses that HTML as a script, and every YouTube link in a room said
// THIS LINK WOULDN'T LOAD (the queue) or the room's dead note. The player's script itself (/s/player/<v>/www-widgetapi...) still
// loads, so app/lib/watch/youtube-player.ts now falls back to it, by the file this site's /api/watch/youtube-widget names.
//
// Modes (MODES=none,redirect,both; default all three), in headless Edge (or Chrome), against a local mock dev server:
//   none      nothing in the way: queued, the player reaches state 1 (playing), no room note.
//   redirect  iframe_api -> 302 -> an HTML sign-in page (the fault): the same as `none`, through the fallback (the route asked,
//             the widget script loaded).
//   both      the fault AND the player script refused: the queue still says it can't load the link (the fallback never hides
//             a real failure).
//   emptywidget  the fault, and the player script answers but makes no player: the queue gives up (never waits for ever).
//   staleroute   the fault, and this site names a player file YouTube has dropped (404): the known file is tried, and plays.
//
//   node scripts/dev-mock-live.cjs 3341     (first, in another shell; heavy step)
//   node scripts/drive-yt-fallback.cjs --base http://localhost:3341
//
// Real YouTube is reached for the player script, frames and video (only the loader is faked, in redirect/both).
const path = require('node:path');
const { existsSync, mkdirSync, rmSync, writeFileSync } = require('node:fs');
const { chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright-core'));
const { findChrome } = require(path.join(process.cwd(), 'scripts', 'browser.cjs'));

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3341';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// Luke's own queued link (the room where it failed; embedding allowed) and YouTube's own demo video.
const LINKS = (process.env.LINKS || 'https://www.youtube.com/watch?v=trdUO8P9fPU,https://www.youtube.com/watch?v=M7lc1UVf-VE').split(',');
const MODES = (process.env.MODES || 'none,redirect,both,emptywidget,staleroute').split(',');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let failures = 0;
function ok(condition, label) {
  if (condition) console.log(`  ok   ${label}`);
  else {
    failures += 1;
    console.log(`  FAIL ${label}`);
  }
}

// A song is queued to make the drive account's room; the mock library needs one playable file. Removed when the drive ends
// (an untracked file under assets/ fails check-build-trace).
const DRIVE_AUDIO = path.join('assets', 'audio', '_drive-yt');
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
  writeFileSync(path.join(DRIVE_AUDIO, 'tone-1.wav'), Buffer.concat([header, samples]));
}

const SEED = `(() => {
  try {
    if (localStorage.getItem('debaser.audio.mock.v1') === null) {
      const track = { id: 'drive-tone-1', title: 'DRIVE TONE 1', credit: 'THE DRIVE', kind: 'TEST', src: '/assets/audio/_drive-yt/tone-1.wav', length: '0:45', tags: [], folderPath: null, shelf: 'bucket' };
      localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ tracks: [track] }));
    }
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
  } catch {}
  window.__yt = [];
  addEventListener('message', (event) => {
    if (!/youtube/.test(event.origin) || typeof event.data !== 'string') return;
    const m = event.data.match(/"event":"(onReady|onStateChange|onError)"(?:,"info":(-?\\d+|null))?/);
    if (m) window.__yt.push(m[1] + (m[2] !== undefined ? ' ' + m[2] : ''));
  });
})()`;

async function queueLink(page, url) {
  await page.locator('[data-stream-bar-queue], [data-watch-queue-key]').first().click();
  await page.waitForSelector('#stream-queue-search', { timeout: 15000 });
  await page.fill('#stream-queue-search', url);
  await page.locator('[data-add-queue]').first().click();
  await page.waitForFunction(() => ['added', 'refused'].includes(document.querySelector('[data-watch-link-state]')?.getAttribute('data-watch-link-state') ?? ''), null, { timeout: 25000 }).catch(() => undefined);
  const said = await page.evaluate(() => {
    const line = document.querySelector('[data-watch-link-state]');
    return line === null ? { state: 'none', text: 'no status line' } : { state: line.getAttribute('data-watch-link-state'), text: line.innerText.trim() };
  });
  await sleep(600);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('#stream-queue-search') === null, null, { timeout: 10000 }).catch(() => undefined);
  return said;
}

async function run(mode, exe) {
  console.log(`\n${mode}`);
  const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  const seen = { loader: 0, route: 0, widget: 0, widgetLoaded: 0 };
  context.on('request', (request) => {
    const url = request.url();
    if (/\/api\/watch\/youtube-widget/.test(url)) seen.route += 1;
    if (/www\.youtube\.com\/iframe_api/.test(url)) seen.loader += 1;
    if (/www\.youtube\.com\/s\/player\/[^/]+\/www-widgetapi\.vflset\/www-widgetapi\.js/.test(url)) seen.widget += 1;
  });
  context.on('requestfinished', (request) => {
    if (/www-widgetapi\.js/.test(request.url())) seen.widgetLoaded += 1;
  });
  if (mode !== 'none') {
    // YouTube's answer to a cookie mismatch, as measured: 302 to accounts.google.com, which answers a sign-in page (HTML).
    await context.route(/^https:\/\/www\.youtube\.com\/iframe_api/, (route) =>
      route.fulfill({ status: 302, headers: { location: 'https://accounts.google.com/CookieMismatch?continue=https%3A%2F%2Fwww.youtube.com%2Fiframe_api' } }),
    );
    await context.route(/^https:\/\/accounts\.google\.com\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body><form>Sign in</form></body></html>' }),
    );
  }
  if (mode === 'both') await context.route(/^https:\/\/www\.youtube\.com\/s\/player\/.*www-widgetapi/, (route) => route.abort('blockedbyclient'));
  // The player script answers, but as a file that never makes a player: the room must still give up (not wait for ever).
  if (mode === 'emptywidget') await context.route(/^https:\/\/www\.youtube\.com\/s\/player\/.*www-widgetapi/, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '/* not the player */' }));
  // This site names a player-script file YouTube has since dropped (404): the room must try the known one.
  if (mode === 'staleroute') {
    const STALE = 'https://www.youtube.com/s/player/deadbeef00/www-widgetapi.vflset/www-widgetapi.js';
    await context.route(/\/api\/watch\/youtube-widget/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ script: STALE }) }));
    await context.route(STALE, (route) => route.fulfill({ status: 404, contentType: 'text/html', body: 'gone' }));
  }

  const page = await context.newPage();
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-bar-queue]', { timeout: 120000 });
    const notNow = page.getByText('NOT NOW', { exact: false });
    if (await notNow.count()) await notNow.first().click().catch(() => undefined);
    await sleep(1500);
    // A song queued makes the account's room, live at once: the desk's LIVE NOW row then has [ ▶ WATCH ] for it.
    await page.locator('button[aria-label^="Song options for"]').first().click();
    await page.locator('[data-song-menu]').getByText('ADD TO QUEUE', { exact: false }).first().click();
    await sleep(500);
    if (await page.locator('[data-song-menu]').count()) await page.keyboard.press('Escape');
    await page.getByText(/WATCH/).filter({ hasText: '▶' }).first().click({ timeout: 30000 });
    await page.waitForSelector('[data-dock-window="stream"] [data-room-picture]', { timeout: 30000 });
    await sleep(1500);

    const refusing = mode === 'both' || mode === 'emptywidget';
    const links = refusing || mode === 'staleroute' ? LINKS.slice(0, 1) : LINKS;
    for (const [index, link] of links.entries()) {
      const id = link.slice(-11);
      await page.evaluate(() => (window.__yt = []));
      const asked = Date.now();
      const said = await queueLink(page, link);
      if (refusing) {
        const took = Math.round((Date.now() - asked) / 1000);
        ok(said.state === 'refused', `${id}: ${mode === 'both' ? 'with the loader AND the player script refused' : 'with a player script that makes no player'}, the queue says it can't load the link (said ${said.state}: ${said.text}; ${took} s)`);
        continue;
      }
      ok(said.state === 'added', `${id}: the queue takes the link (said ${said.state}: ${said.text})`);
      // Only the first link is on the screen (the next waits behind it, and a skip doesn't always move it): it alone proves the player.
      if (index > 0) continue;
      let tube = false;
      for (let presses = 0; presses < 5 && !tube; presses += 1) {
        tube = await page.waitForSelector('[data-room-picture] iframe[src*="youtube"]', { timeout: 5000 }).then(() => true, () => false);
        if (!tube) await page.getByRole('button', { name: /^Skip/ }).first().click().catch(() => undefined);
      }
      await page.waitForFunction(() => window.__yt.includes('onStateChange 1'), null, { timeout: 30000 }).catch(() => undefined);
      const out = await page.evaluate(() => ({
        yt: window.__yt.slice(0, 12),
        dead: document.querySelector('[data-watch-dead]')?.innerText.trim() ?? null,
        frame: document.querySelector('[data-room-picture] iframe[src*="youtube"]')?.src.replace(/\?.*/, '') ?? null,
      }));
      ok(out.frame === `https://www.youtube-nocookie.com/embed/${id}`, `${id}: YouTube's privacy player is in the room with it (${out.frame ?? 'no frame'})`);
      ok(out.yt.includes('onStateChange 1'), `${id}: the player plays, state 1 (said: ${out.yt.join(' | ') || 'nothing'})`);
      ok(out.dead === null, `${id}: no room note (${out.dead ?? 'none'})`);
      await page.getByRole('button', { name: /^Skip/ }).first().click().catch(() => undefined);
      await sleep(1500);
    }
    if (mode === 'none') ok(seen.route === 0, `the loader worked, so this site's route was never asked (asked ${seen.route})`);
    if (mode === 'redirect') {
      ok(seen.loader > 0, `the loader was asked and answered with a sign-in page (${seen.loader})`);
      ok(seen.route > 0, `the room asked /api/watch/youtube-widget which file to load (${seen.route})`);
      ok(seen.widgetLoaded > 0, `the player script was loaded directly (${seen.widgetLoaded})`);
    }
  } catch (error) {
    failures += 1;
    console.log(`  FAIL ${mode}: the drive stopped: ${String(error).slice(0, 300)}`);
    mkdirSync(path.join('Temp', 'browse'), { recursive: true });
    await page.screenshot({ path: path.join('Temp', 'browse', `yt-fallback-${mode}-stopped.png`) }).catch(() => undefined);
  }
  await context.close();
  await browser.close();
}

(async () => {
  writeTone();
  try {
    const exe = existsSync(EDGE) ? EDGE : findChrome();
    for (const mode of MODES) await run(mode, exe);
  } finally {
    rmSync(DRIVE_AUDIO, { recursive: true, force: true });
  }
  console.log(failures === 0 ? '\nyt-fallback: all passed' : `\nyt-fallback: ${failures} FAILED`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((error) => {
  rmSync(DRIVE_AUDIO, { recursive: true, force: true });
  console.error(error);
  process.exit(1);
});
