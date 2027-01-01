/*
 * ROOMS on the phone (SPEC-android-app.md, step 6; android-step6-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-rooms.cjs --serve [--port 3371] [--red]     (starts and stops its own mock dev server)
 *   node scripts/drive-phone-rooms.cjs --base http://localhost:3371 [--red]   (a mock server already running)
 * Never point it at the live site. Nothing it asks for leaves this machine: the test video is answered by the drive itself.
 *
 * Two tabs of one browser on mock data are two devices of one account in one room (mock-watch-repository.ts: localStorage
 * `debaser.watch.v1`, BroadcastChannel `debaser-watch` and the storage event carry the room between them, as Realtime does):
 *   1. The desktop tab plays a video in its room (FILES' PLAY, as drive-same-account.cjs does) and makes it public.
 *   2. The phone tab (390 x 700, a phone's user agent) finds the room on /m/stream and JOIN opens /m/room/<id>: the desktop's own
 *      room, its picture playing the same video at the same place.
 *   3. A jump on the desktop (to 1:30): the phone's picture follows within 10 s.
 *   4. A chat line from the phone reaches the desktop, and one from the desktop reaches the phone.
 *   5. No sideways scroll at 390 and 360 wide; LEAVE is 44 px; with the keyboard up (390 x 420) the chat box is on screen and
 *      nothing covers it.
 *   6. LEAVE (your own room) goes back to STREAM.
 *   7. GO LIVE on STREAM opens your own room's phone address with its settings open on WHO CAN JOIN.
 * --red: the phone tab hears nothing of the room after it loads (its BroadcastChannel and storage events are stopped by the drive,
 * never by the app), so step 3 must FAIL: the proof that step 3 tests the follow.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3371');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-rooms: local dev servers only');
  process.exit(2);
}
const RED = args.includes('--red');
const SHOTS = join('Temp', 'drive-phone-rooms');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

/** A quiet tone as a WAV file (drive-same-account.cjs's), long enough to jump in. */
function tone(seconds, pitch) {
  const rate = 8000;
  const samples = rate * seconds;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples, 40);
  const body = Buffer.alloc(samples);
  for (let i = 0; i < samples; i += 1) body[i] = 128 + Math.round(6 * Math.sin((2 * Math.PI * pitch * i) / rate));
  return Buffer.concat([header, body]);
}
const LONG = tone(180, 220);
// Same-origin, answered by the drive's own route before the server sees it (serveMedia).
const SOUND = '/__drive-media/phone-rooms';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    // PRIVACY's first look already answered (it covers the screen on a first sign-in, phone or desktop).
    const profiles = JSON.parse(localStorage.getItem('debaser.profile.mock.v1') ?? '{"version":1,"profiles":{}}');
    if (!profiles.profiles?.['drive-user']?.privacySeen) {
      profiles.profiles = { ...(profiles.profiles ?? {}), 'drive-user': { userId: 'drive-user', displayName: 'TEST DRIVE', bio: '', tags: [], comments: [], updatedAt: new Date().toISOString(), privacySeen: true } };
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, ...profiles }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => !String(held.id).startsWith('phone-room-'));
    items.push({ id: 'phone-room-1', kind: 'video', bucket: '', path: '', src: location.origin + '${SOUND}/one.wav', sha256: 'phone-room-1', bytes: 1, mime: 'video/webm', length: '3:00', title: 'PHONE ROOM ONE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
    localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
  } catch {}
})()`;

/** The phone tab hears nothing of the room once loaded: for --red only (the drive's doing, never the app's). */
const DEAF = `(() => {
  window.BroadcastChannel = class { constructor() {} postMessage() {} close() {} addEventListener() {} removeEventListener() {} set onmessage(_) {} };
  window.addEventListener('storage', (event) => event.stopImmediatePropagation(), true);
})()`;

async function serveMedia(context) {
  await context.route(/\/__drive-media\//, (route) => {
    const body = LONG;
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    const headers = { 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' };
    if (range === null) return route.fulfill({ status: 200, contentType: 'audio/wav', headers, body });
    const from = Number(range[1]);
    const to = range[2] === '' ? body.length - 1 : Math.min(Number(range[2]), body.length - 1);
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { ...headers, 'Content-Range': `bytes ${from}-${to}/${body.length}` }, body: body.subarray(from, to + 1) });
  });
}

const DESK_VIDEO = '[data-dock-window="stream"] video[data-watch-video]';
const PHONE_VIDEO = '[data-phone-room] video[data-watch-video]';
const stage = (page, selector) =>
  page.evaluate((wanted) => {
    const video = document.querySelector(wanted);
    return video === null ? null : { file: (video.currentSrc || video.src).split('/').pop(), time: video.currentTime, paused: video.paused, role: video.getAttribute('data-watch-video') };
  }, selector);
async function until(page, selector, what, check, timeout) {
  const end = Date.now() + timeout;
  let held = null;
  while (Date.now() < end) {
    held = await stage(page, selector);
    if (held !== null && check(held)) return { held, ok: true };
    await sleep(250);
  }
  return { held, ok: false, what };
}

async function pressPlay(page, title) {
  await page.waitForFunction((wanted) => {
    const play = document.querySelector(`button[aria-label='Play "${wanted}" here']`);
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes(wanted)) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, title, { timeout: 60000, polling: 500 });
  await page.evaluate((wanted) => document.querySelector(`button[aria-label='Play "${wanted}" here']`).click(), title);
}

async function say(page, words) {
  await page.locator('#watch-chat').scrollIntoViewIfNeeded();
  await page.locator('#watch-chat').fill(words);
  await page.locator('#watch-chat').press('Enter');
}
const heard = (page, words, timeout = 10000) =>
  page
    .waitForFunction((wanted) => [...document.querySelectorAll('[data-watch-message]')].some((line) => line.textContent.includes(wanted)), words, { timeout })
    .then(() => true, () => false);

/** A mock dev server of its own (--serve): every data switch on mock, Supabase pointed at nothing, mock sign-in. */
function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}
function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}
async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/m`, { headers: { cookie: 'debaser-layout=phone-always' } });
      if (response.ok) {
        // The first visit to each page compiles it: done here, before any step's clock starts.
        for (const warm of ['/files', '/m/stream', '/m/room/warm']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-rooms: no dev server at ${BASE}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  // Nothing leaves this machine: anything not local is refused (the mock server needs nothing from outside).
  await context.route((url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
  await serveMedia(context);
  const errors = [];
  try {
    // 1. The desktop's room, playing, public.
    const desk = await context.newPage();
    desk.on('pageerror', (error) => errors.push(`desktop: ${error.message}`));
    await desk.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
    await desk.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
    await pressPlay(desk, 'PHONE ROOM ONE');
    const playing = await until(desk, DESK_VIDEO, 'the desktop plays it in its room', (held) => held.file === 'one.wav' && !held.paused && held.time > 1, 30000);
    ok('desktop: FILES\' PLAY puts the video on in its room, playing', playing.ok, JSON.stringify(playing.held));
    const roomId = await desk.evaluate(() => {
      const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
      Object.assign(room, { isPublic: true, updatedAt: new Date().toISOString() });
      localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
      return room.id;
    });

    // 2. The phone finds it on STREAM and joins.
    const phone = await context.newPage();
    phone.on('pageerror', (error) => errors.push(`phone: ${error.message}`));
    await phone.setViewportSize({ width: 390, height: 700 });
    // A phone as the proxy reads one: its user agent and the mobile hint (headless Chrome sends `?0`, which wins over the agent).
    await phone.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
    await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]); // the older layout: AUTOMATIC is THE DISC
    if (RED) await phone.addInitScript(DEAF);
    await phone.goto(`${BASE}/stream`, { waitUntil: 'domcontentloaded' });
    ok('phone: /stream forwards to /m/stream', new URL(phone.url()).pathname === '/m/stream', phone.url());
    const card = phone.locator(`[data-phone-stream-room="${roomId}"]`);
    const listed = await card.waitFor({ timeout: 30000 }).then(() => true, () => false);
    ok('phone: STREAM lists the live room as a card', listed, listed ? await card.innerText() : await phone.locator('[data-phone-stream]').innerText().catch(() => '(no list)'));
    if (listed) await card.locator('[data-phone-stream-join]').click();
    else await phone.goto(`${BASE}/m/room/${encodeURIComponent(roomId)}`, { waitUntil: 'domcontentloaded' });
    await phone.waitForURL(/\/m\/room\//, { timeout: 30000 });
    ok('phone: JOIN opens the room\'s own phone address', new URL(phone.url()).pathname === `/m/room/${roomId}`, phone.url());
    const together = await until(phone, PHONE_VIDEO, 'the phone plays the same video', (held) => held.file === 'one.wav' && held.time > 1, 30000);
    const deskNow = await stage(desk, DESK_VIDEO);
    ok('phone: the room\'s picture plays the same video, near the same place', together.ok && deskNow !== null && Math.abs(deskNow.time - together.held.time) < 4, `desktop ${JSON.stringify(deskNow)} phone ${JSON.stringify(together.held)}`);
    ok('phone: no desktop room window is opened (openWatch never called)', (await phone.locator('[data-dock-window="stream"]').count()) === 0);

    // 3. A jump on the desktop.
    await desk.evaluate((selector) => {
      document.querySelector(selector).currentTime = 90;
    }, DESK_VIDEO);
    const jumped = await until(phone, PHONE_VIDEO, 'the phone follows to 1:30', (held) => held.time > 88 && held.time < 110, 10000);
    ok(`phone: a jump to 1:30 on the desktop moves the phone's picture there${RED ? ' (RED run: must FAIL)' : ''}`, jumped.ok, JSON.stringify(jumped.held));

    // 4. Chat both ways.
    if (!RED) {
      await say(phone, 'HELLO FROM THE PHONE');
      ok('chat: a line sent on the phone reaches the desktop', await heard(desk, 'HELLO FROM THE PHONE'));
      await say(desk, 'HELLO FROM THE DESKTOP');
      ok('chat: a line sent on the desktop reaches the phone', await heard(phone, 'HELLO FROM THE DESKTOP'));
    }

    // 5. The screen.
    for (const [width, height] of [[390, 700], [360, 640]]) {
      await phone.setViewportSize({ width, height });
      await sleep(600);
      const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
      ok(`phone ${width}x${height}: nothing scrolls sideways`, wide <= width, `${wide}`);
    }
    const leaveBox = await phone.locator('[data-phone-room-leave]').boundingBox();
    ok('phone: LEAVE is 44 px at least', leaveBox !== null && leaveBox.height >= 44 && leaveBox.width >= 44, JSON.stringify(leaveBox));
    // The keyboard up: the window 420 high and the chat box tapped (focused), as a thumb would.
    await phone.setViewportSize({ width: 390, height: 420 });
    await phone.locator('#watch-chat').focus();
    await phone.locator('#watch-chat').scrollIntoViewIfNeeded();
    await sleep(400);
    const field = await phone.evaluate(() => {
      const input = document.querySelector('#watch-chat');
      const box = input.getBoundingClientRect();
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return { top: box.top, bottom: box.bottom, height: window.innerHeight, own: top === input || input.contains(top) || (top !== null && top.closest('form') === input.closest('form')) };
    });
    ok('phone 390x420 (keyboard up): the chat box is on screen and nothing covers it', field.top >= 0 && field.bottom <= field.height && field.own, JSON.stringify(field));
    await phone.setViewportSize({ width: 390, height: 700 });
    await phone.screenshot({ path: join(SHOTS, RED ? 'room-red.png' : 'room.png') });

    // 6. LEAVE.
    await phone.locator('[data-phone-room-leave]').click();
    const back = await phone.waitForURL(/\/m\/stream$/, { timeout: 15000 }).then(() => true, () => false);
    ok('phone: LEAVE in your own room goes back to STREAM', back, phone.url());

    // 7. GO LIVE: your own room's phone address, its cog open on WHO CAN JOIN (the desktop's ask, taken by WatchRoom).
    if (!RED) {
      await phone.locator('[data-phone-go-live]').click();
      const live = await phone.waitForURL(/\/m\/room\//, { timeout: 30000 }).then(() => true, () => false);
      ok('phone: GO LIVE opens your own room at its phone address', live && new URL(phone.url()).pathname === `/m/room/${roomId}`, phone.url());
      const cog = await phone.locator('[data-room-settings]').waitFor({ timeout: 15000 }).then(() => true, () => false);
      ok('phone: and its settings are open on WHO CAN JOIN', cog && /WHO CAN JOIN/.test(await phone.locator('[data-room-settings]').innerText()));
      ok('phone: still no desktop room window', (await phone.locator('[data-dock-window="stream"]').count()) === 0);
      const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
      ok('phone 390: the settings fit, nothing scrolls sideways', wide <= 390, `${wide}`);
      await phone.screenshot({ path: join(SHOTS, 'go-live.png') });

      // 8. HISTORY's PLAY on a video (the coordinator's (B), 2026-12-02): your room at its phone address, never the window.
      await phone.evaluate(() => {
        const key = 'debaser.plays.mock.v1';
        const kept = JSON.parse(window.localStorage.getItem(key) ?? '[]');
        const at = new Date(Date.now() - 60000).toISOString();
        kept.unshift({ id: 'drive-history-1', kind: 'video', ref: 'file:phone-room-1', title: 'PHONE ROOM ONE', maker: '', picture: null, how: 'yourself', whereLabel: 'FILES', whereHref: null, addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: at, stoppedAt: at, leftAtSeconds: 30, lengthSeconds: 180 });
        window.localStorage.setItem(key, JSON.stringify(kept));
      });
      await phone.goto(`${BASE}/m/music?tab=history`, { waitUntil: 'domcontentloaded' });
      const again = phone.locator('[data-history-log] button[aria-label^="Play "]').first();
      const shown = await again.waitFor({ timeout: 20000 }).then(() => true, () => false);
      if (shown) await again.click();
      const went = shown && (await phone.waitForURL(/\/m\/room\//, { timeout: 20000 }).then(() => true, () => false));
      ok('phone: HISTORY\'s PLAY on a video opens your own room at its phone address', went && new URL(phone.url()).pathname === `/m/room/${roomId}`, shown ? phone.url() : `no PLAY key on the HISTORY line: ${(await phone.locator('[data-music-body]').innerText().catch(() => '(no tab)')).replace(/\s+/g, ' ').slice(0, 400)}`);
      ok('phone: and no desktop room window', (await phone.locator('[data-dock-window="stream"]').count()) === 0);
    }
  } catch (error) {
    ok('the drive ran to its end', false, String(error && error.stack ? error.stack.split('\n').slice(0, 3).join(' | ') : error));
  } finally {
    for (const line of errors.slice(0, 6)) console.log(`  page error: ${line.slice(0, 200)}`);
    await context.close();
    await browser.close();
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass);
  console.log(`\ndrive-phone-rooms${RED ? ' (RED)' : ''}: ${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length === 0 ? 0 : 1);
})();
