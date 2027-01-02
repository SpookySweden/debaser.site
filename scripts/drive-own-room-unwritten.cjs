/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * Your own room before it is in the database (app/lib/watch/own-room-written.ts): after END ROOM, or for a new account, it is only in the
 * page. Opened then, whatever is put into it must land. Against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-own-room-unwritten.cjs
 *   1. a computer: the room's window open from the dock, PLAY in FILES: the film is filed and plays
 *   2. a computer: the window open, GO LIVE in the cog: the same room is live
 *   3. a computer: another device of the same account has made the room meanwhile: the window goes there, and PLAY lands in that one
 *   4. a phone: something said in one's own room, before anything has played in it
 * On the code from before (2 January 2027) 1 to 4 are red: "THE STREAM HAS ENDED", or nothing.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-own-room-unwritten: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'shots', 'own-room-unwritten');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const results = [];
const ok = (name, good, more = '') => { results.push(good); console.log(`${good ? 'PASS' : 'FAIL'}  ${name}${more === '' ? '' : `  -- ${more}`}`); };
const until = async (ask, ms = 12000) => { const from = Date.now(); for (;;) { const said = await ask().catch(() => null); if (said || Date.now() - from > ms) return said; await sleep(150); } };

/** A quiet tone, long enough to play. */
function tone() {
  const body = Buffer.alloc(44 + 8000 * 120, 128);
  body.write('RIFF', 0); body.writeUInt32LE(body.length - 8, 4); body.write('WAVEfmt ', 8); body.writeUInt32LE(16, 16); body.writeUInt16LE(1, 20); body.writeUInt16LE(1, 22);
  body.writeUInt32LE(8000, 24); body.writeUInt32LE(8000, 28); body.writeUInt16LE(1, 32); body.writeUInt16LE(8, 34); body.write('data', 36); body.writeUInt32LE(body.length - 44, 40);
  return body;
}
const SOUND = tone();
const SEED = () => {
  if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.tour.v2') !== null) return;
  const now = new Date().toISOString();
  const put = (key, value) => window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  put('debaser.tour.v2', 'skipped');
  put('debaser.lost-account.never.v1', '1');
  put('debaser.disc.turned.v1', '1');
  put('debaser.disc.returned.v1', '1');
  put('debaser.auth.mock.v1', { users: [{ id: 'drive-user', email: 'drive@example.test', displayName: 'TEST DRIVE', createdAt: now, salt: '', secretHash: '', hidden: true }], sessionUserId: 'drive-user', bannedIds: [] });
  put('debaser.profile.mock.v1', { version: 1, profiles: { 'drive-user': { userId: 'drive-user', displayName: 'TEST DRIVE', bio: '', tags: [], comments: [], updatedAt: now, privacySeen: true } } });
  put('debaser.media.items.v1', [{ id: 'unwritten-1', kind: 'video', bucket: '', path: '', src: `${window.location.origin}/__drive-media/one.wav`, sha256: 'unwritten-1', bytes: 1, mime: 'video/webm', length: '2:00', title: 'UNWRITTEN ONE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: now }]);
};

async function open(browser, address, phone) {
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } } : { viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  await context.route((url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
  await context.route(/\/__drive-media\//, (route) => {
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    const from = range === null ? 0 : Number(range[1]);
    const to = range === null || range[2] === '' ? SOUND.length - 1 : Number(range[2]);
    return route.fulfill({ status: range === null ? 200 : 206, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes', ...(range === null ? {} : { 'Content-Range': `bytes ${from}-${to}/${SOUND.length}` }) }, body: SOUND.subarray(from, to + 1) });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(40000);
  page.on('pageerror', (error) => ok('no page error', false, error.message.split('\n')[0]));
  await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' });
  return { context, page };
}
const kept = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[],"messages":[]}'));
const mine = async (page) => (await kept(page)).rooms.filter((room) => room.hostId === 'drive-user' && room.endedAt === null);
/** The room's window, opened from the dock before anything has played: the room is only in this page. */
async function ownWindow(page) {
  await page.waitForSelector('[data-dock-button="room"], [data-dock-key="room"]');
  await sleep(2500);
  ok('  nothing is written yet', (await mine(page)).length === 0);
  await page.locator('[data-dock-button="room"], [data-dock-key="room"]').first().click();
  await page.waitForSelector('[data-dock-window="stream"]');
  await sleep(1200);
}
async function pressPlay(page) {
  await page.waitForFunction(() => {
    if (document.querySelector('button[aria-label=\'Play "UNWRITTEN ONE" here\']') !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes('UNWRITTEN ONE')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, null, { timeout: 60000, polling: 500 });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "UNWRITTEN ONE" here\']').click());
}
const plays = (page) => page.evaluate(() => { const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]'); return video !== null && /one\.wav$/.test(video.currentSrc) && video.currentTime > 0.5; });
/** What stands on the page and in the store, for a red line. */
const state = (page) => page.evaluate(() => { const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]'); const all = JSON.parse(window.localStorage.getItem('debaser.watch.v1')); return JSON.stringify({ video: video === null ? null : { role: video.getAttribute('data-watch-video'), paused: video.paused, at: video.currentTime, src: video.currentSrc.split('/').pop() }, windows: document.querySelectorAll('[data-dock-window="stream"]').length, rooms: all.rooms.map((room) => [room.id.slice(0, 8), room.isPlaying, room.currentEntryId !== null, room.positionSeconds]), queue: all.queue.map((entry) => [entry.roomId.slice(0, 8), entry.playedAt !== null]) }); });
const fault = (page) => page.evaluate(() => [...document.querySelectorAll('[role="alert"]')].map((each) => each.textContent.trim()).filter(Boolean).join(' | '));

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const step = async (name, run) => { console.log(name); try { await run(); } catch (error) { ok(`${name}: it came to its end`, false, String(error.message).split('\n').slice(0, 2).join(' ')); } };

  await step('1. PLAY IN FILES WITH THE ROOM OPEN', async () => {
    const { context, page } = await open(browser, '/files?kind=video', false);
    await ownWindow(page);
    await pressPlay(page);
    ok('the film is filed in my room', (await until(async () => { const all = await kept(page); const [room] = all.rooms.filter((each) => each.hostId === 'drive-user' && each.endedAt === null); return room !== undefined && all.queue.some((entry) => entry.roomId === room.id && entry.mediaItemId === 'unwritten-1'); })) === true, await fault(page));
    ok('and plays in its window', (await until(() => plays(page))) === true);
    ok('one room, no more', (await mine(page)).length === 1);
    await page.screenshot({ path: join(SHOTS, '1-play.png') });
    // Ended, and begun again: the next room is as good as the first.
    const [first] = await mine(page);
    await page.locator('[data-room-settings-key]').first().click();
    await page.locator('[data-main-room-end="first"]').first().click();
    await page.locator('[data-main-room-end="confirm"]').first().click();
    ok('END ROOM ends it, without an error', (await until(async () => (await kept(page)).rooms.some((room) => room.id === first.id && room.endedAt !== null))) === true, await fault(page));
    await until(async () => (await page.locator('[data-dock-window="stream"]').count()) === 0);
    await page.locator('[data-dock-key="room"]').first().click();
    await page.waitForSelector('[data-dock-window="stream"]');
    await sleep(800);
    await pressPlay(page);
    ok('opened again, PLAY lands in the new room', (await until(async () => { const all = await kept(page); return all.queue.some((entry) => entry.roomId !== first.id && entry.mediaItemId === 'unwritten-1' && all.rooms.some((room) => room.id === entry.roomId && room.endedAt === null)); })) === true, await fault(page));
    ok('and plays', (await until(() => plays(page))) === true);
    await context.close();
  });
  await step('2. GO LIVE IN THE COG', async () => {
    const { context, page } = await open(browser, '/files?kind=video', false);
    await ownWindow(page);
    await page.locator('[data-room-settings-key]').first().click();
    await page.locator('[data-main-room-start]').click();
    ok('my room is live', (await until(async () => (await mine(page)).some((room) => room.isPublic))) === true, await fault(page));
    await page.screenshot({ path: join(SHOTS, '2-live.png') });
    await context.close();
  });
  await step('3. ANOTHER DEVICE MADE THE ROOM MEANWHILE', async () => {
    const { context, page } = await open(browser, '/files?kind=video', false);
    await page.waitForSelector('[data-dock-button="room"], [data-dock-key="room"]');
    await sleep(2500);
    await page.evaluate(() => {
      const now = new Date().toISOString();
      const room = { id: 'made-elsewhere', originalHostId: 'drive-user', originalHostLabel: 'TEST DRIVE', hostId: 'drive-user', forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: now, updatedAt: now, endedAt: null, origin: 'music', isPublic: false, privacy: 'private', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true };
      window.localStorage.setItem('debaser.watch.v1', JSON.stringify({ rooms: [room], queue: [], messages: [], crowns: [{ roomId: room.id, userId: 'drive-user', givenBy: 'drive-user', givenAt: now }], members: [{ roomId: room.id, userId: 'drive-user', label: 'TEST DRIVE', removedAt: null }], passwords: {}, attempts: [], privateRows: [], links: {} }));
    });
    await page.locator('[data-dock-button="room"], [data-dock-key="room"]').first().click();
    await page.waitForSelector('[data-dock-window="stream"]');
    await sleep(1500);
    await pressPlay(page);
    ok('the film is filed in the room that was there', (await until(async () => (await kept(page)).queue.some((entry) => entry.roomId === 'made-elsewhere' && entry.mediaItemId === 'unwritten-1'))) === true, await fault(page));
    const began = Date.now();
    const went = (await until(() => plays(page), 25000)) === true;
    ok('and plays in the window, which went there', went, `${Math.round((Date.now() - began) / 100) / 10} s; ${await state(page)}`);
    await page.screenshot({ path: join(SHOTS, '3-elsewhere.png') });
    ok('one room, no more', (await mine(page)).length === 1);
    await context.close();
  });
  await step('4. A WORD IN ONE\'S OWN ROOM ON THE PHONE', async () => {
    const { context, page } = await open(browser, '/m/disc/room?try=b', true);
    await page.waitForSelector('[data-room-seat]');
    await sleep(1500);
    await page.locator('[data-rt-say]').tap();
    await page.fill('[data-rt-field]', 'Only a word');
    await page.locator('[data-rt-send]').tap();
    ok('it is said, in a room that is there', (await until(async () => { const all = await kept(page); return all.messages.some((line) => line.body === 'Only a word' && all.rooms.some((room) => room.id === line.roomId)); })) === true, (await page.locator('[data-rt-writer]').innerText().catch(() => '')).replace(/\s+/g, ' '));
    await page.screenshot({ path: join(SHOTS, '4-phone.png') });
    await context.close();
  });

  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
