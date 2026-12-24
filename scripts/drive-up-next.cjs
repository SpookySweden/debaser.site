/*
 * Drives UP NEXT (SPEC-up-next.md steps 3 and 4) in a real browser, on a local dev server with mock data only:
 *
 *   1. A video ends in your room: the black screen shows UP NEXT, at most three cards, all videos, with the three keys
 *      still there. Nothing plays by itself, and the same three stay when the window is folded away and brought back.
 *   2. The QUEUE window's first tab reads QUEUE.
 *   3. [ ▶ PLAY ] on a card puts it on, and the cards go.
 *   4. A song ends on the player bar with nothing queued: it STOPS (it used to walk on down the shelf) and shows the three
 *      cards above the bar, off its keys; nothing plays until pressed; a press plays; the close key puts them away. With
 *      your room's window open, its screen has them instead; folded away, the bar does. A song ends in a live room: the
 *      cards are all music.
 *   5. A live room, two accounts: each sees its own cards, closing one's leaves the other's; the one without a crown
 *      presses [ + ADD ] (it waits on their list, nothing plays); the host plays a card and both screens' cards go.
 *      The queue search's own ADD keys still add as they did (their list, and straight into the queue).
 *   6. Another site's own player, which never says it has ended: NEXT is on, and brings the cards.
 *   7. AUTOPLAY (`--only auto`; the steps above run with it switched off): it starts ON; the first card counts down ten
 *      seconds and plays; a key press, the switch or the close key stops it; without a crown there is none.
 *
 *   8. AUTOPLAY GOES ON (`--only stall`; Luke, 2026-12-24: the cards stopped coming after a few videos). An Internet Archive
 *      video plays in your room's own player: with the Archive answering after 8 s the cards still come and the first
 *      plays; asked while it plays, they are there as it ends; an answer that fails is asked again; one that never comes
 *      leaves one line and [ LOOK AGAIN ], never silence; and a first card that will not play gives way to the second.
 *
 *   node scripts/drive-up-next.cjs --base http://localhost:3337
 *
 * Start the server with every NEXT_PUBLIC_*_DATA_SOURCE on mock and the Supabase address empty. The browser reaches
 * nothing but this computer: outside addresses and our own /api/web/ routes are answered here or cut off. The
 * "accounts" are made-up ones in the browser's mock store.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { createServer } = require('node:http');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3337');
const SHOTS = join('Temp', 'browse', 'up-next');
mkdirSync(SHOTS, { recursive: true });
const FILES_PORT = 3338;
const FILES = `http://127.0.0.1:${FILES_PORT}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  NOTE ${what}`);

/* --- the files that play: quiet tones made here, served here -------------------------------------- */

function toneWav(seconds, rate = 8000) {
  const samples = seconds * rate;
  const data = Buffer.alloc(44 + samples);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate, 28);
  data.writeUInt16LE(1, 32);
  data.writeUInt16LE(8, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples, 40);
  for (let n = 0; n < samples; n += 1) data[44 + n] = 128 + Math.round(20 * Math.sin((n * 440 * 2 * Math.PI) / rate));
  return data;
}
const TONES = { short: toneWav(4), live: toneWav(30), long: toneWav(60), mid: toneWav(16) };
/** File names this server says it does not have (step 8: a card that will not play). */
const BROKEN = new Set();
function fileHost() {
  const server = createServer((request, response) => {
    if (BROKEN.has(request.url.split('?')[0].slice(1))) return void response.writeHead(404, { 'Access-Control-Allow-Origin': '*' }).end();
    const name = request.url.split('?')[0].slice(1).split('-')[0];
    const body = TONES[name] ?? TONES.long;
    const base = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    const range = /bytes=(\d+)-(\d*)/.exec(request.headers.range ?? '');
    if (range === null) return void response.writeHead(200, { ...base, 'Content-Length': body.length }).end(body);
    const from = Number(range[1]);
    const to = range[2] === '' ? body.length - 1 : Math.min(Number(range[2]), body.length - 1);
    response.writeHead(206, { ...base, 'Content-Range': `bytes ${from}-${to}/${body.length}`, 'Content-Length': to - from + 1 }).end(body.subarray(from, to + 1));
  });
  return new Promise((resolve, reject) => server.once('error', reject).listen(FILES_PORT, '127.0.0.1', () => resolve(server)));
}

/* --- what the browser starts with ----------------------------------------------------------------- */

const video = (id, title, file) => ({ id, kind: 'video', bucket: '', path: '', src: `${FILES}/${file}`, sha256: id, bytes: 1, mime: 'video/webm', length: '1:00', title, credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
const VIDEOS = [
  video('drive-ending', 'KESTREL ENDING', 'short-ending.wav'),
  video('drive-live', 'KESTREL LIVE', 'live-clip.wav'),
  video('drive-two', 'KESTREL TWO', 'long-two.wav'),
  video('drive-three', 'KESTREL THREE', 'long-three.wav'),
  video('drive-four', 'MARMOT FOUR', 'long-four.wav'),
  video('drive-five', 'MARMOT FIVE', 'long-five.wav'),
];
// A room takes https links only: the songs have the address an upload has, and the drive answers it.
const SONG_HOST = 'drive-songs.test';
const song = (id, title, file) => ({ id, title, credit: 'THE BAND', kind: 'UPLOADED TO THE SHELF', src: `https://${SONG_HOST}/storage/v1/object/public/mp3/${file}`, length: '1:00', tags: [], folderPath: null, shelf: 'bucket' });
const SONGS = [song('drive-song-1', 'OTTER SONG', 'short-song.wav'), song('drive-song-2', 'OTTER AGAIN', 'long-s2.wav'), song('drive-song-3', 'BADGER TUNE', 'long-s3.wav'), song('drive-song-4', 'HERON TUNE', 'long-s4.wav')];

const account = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true });
const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? 'null');
    if (kept === null) localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: ${JSON.stringify([account('drive-user', 'TEST DRIVE'), account('drive-other', 'TEST OTHER')])}, bannedIds: [], sessionUserId: 'drive-user' }));
    if (localStorage.getItem('debaser.media.items.v1') === null) localStorage.setItem('debaser.media.items.v1', ${JSON.stringify(JSON.stringify(VIDEOS))});
    if (localStorage.getItem('debaser.audio.mock.v1') === null) localStorage.setItem('debaser.audio.mock.v1', ${JSON.stringify(JSON.stringify({ version: 1, tracks: SONGS }))});
    sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  } catch {}
})()`;

/** A tab that reads the browser's mock sign-in as somebody else: the two tabs share one store, so this is the only way
 *  to have two accounts in one live room. */
const AS_OTHER = `(() => {
  const read = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key) {
    const value = read.call(this, key);
    if (key !== 'debaser.auth.mock.v1' || value === null) return value;
    return JSON.stringify({ ...JSON.parse(value), sessionUserId: 'drive-other' });
  };
})()`;

const AUTOPLAY_OFF = `(() => { try { if (localStorage.getItem('debaser.upnext.autoplay.v1') === null) localStorage.setItem('debaser.upnext.autoplay.v1', '0'); } catch {} })()`;

/* --- driving -------------------------------------------------------------------------------------- */

const pageErrors = [];
/** Every audio or video element that was told to play, and what it was told: the bar's own audio is not in the page. */
const PLAYS = `(() => {
  const play = HTMLMediaElement.prototype.play;
  window.__played = new Set();
  window.__starts = [];
  HTMLMediaElement.prototype.play = function () {
    window.__played.add(this);
    // The address just set first: currentSrc still names the file before until the browser gets to the new one.
    window.__starts.push(String(this.getAttribute('src') || this.currentSrc));
    return play.call(this);
  };
})()`;
async function newContext(browser, { shortSongs = false, viewport = { width: 1440, height: 900 }, autoplay = false } = {}) {
  const context = await browser.newContext({ viewport });
  await context.addInitScript(SEED);
  // AUTOPLAY starts ON: off for the steps that watch that nothing starts by itself.
  if (!autoplay) await context.addInitScript(AUTOPLAY_OFF);
  await context.addInitScript(PLAYS);
  await context.route(
    (url) => !['localhost', '127.0.0.1'].includes(url.hostname),
    (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === 'archive.org' && url.pathname.startsWith('/metadata/')) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ metadata: { mediatype: 'movies', creator: 'THE DRIVE' } }) });
      if (url.hostname === 'archive.org' && url.pathname.startsWith('/embed/')) return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title><p>ANOTHER SITE\'S PLAYER</p>' });
      return route.abort();
    },
  );
  await context.route(
    (url) => url.hostname === SONG_HOST,
    (route) => {
      const name = new URL(route.request().url()).pathname.split('/').pop().split('-')[0];
      return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'Access-Control-Allow-Origin': '*' }, body: shortSongs ? TONES.short : (TONES[name] ?? TONES.long) });
    },
  );
  await context.route(/\/api\/web\//, (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  // The queue search's outside half: nothing found (added after, so it is asked first).
  await context.route(/\/api\/web\/search/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [], statuses: [], nextCursor: null }) }));
  return context;
}
async function newPage(context, who) {
  const page = await context.newPage();
  page.on('pageerror', (error) => { pageErrors.push(`${who}: ${error.message}`); if (process.env.DRIVE_STACKS) console.log(error.stack); });
  // A dev server builds a page the first time it is asked for.
  page.setDefaultNavigationTimeout(180000);
  return page;
}
async function visit(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await page.mouse.move(400, 300);
  await sleep(1500);
}
/** PLAY on a row of FILES' list, pressed in the page itself. */
async function pressRow(page, title, group) {
  await page.waitForFunction(([wanted, fold]) => {
    if (document.querySelector(`button[aria-label='Play "${wanted}" here']`) !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes(wanted)) ?? shut.find((button) => button.textContent.includes(fold)))?.click();
    return false;
  }, [title, group], { timeout: 60000, polling: 500 });
  await page.evaluate((wanted) => document.querySelector(`button[aria-label='Play "${wanted}" here']`).click(), title);
}
const ROOM = '[data-dock-window="stream"]';
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}'));
const openRoomOf = async (page) => (await store(page)).rooms.find((room) => room.origin === 'music' && room.originalHostId === 'drive-user' && room.endedAt === null);
const rowsOf = async (page) => {
  const room = await openRoomOf(page);
  return (await store(page)).queue.filter((row) => row.roomId === room.id);
};
const cards = (page) =>
  page.evaluate((room) => [...document.querySelectorAll(`${room} [data-up-next-card]`)].map((card) => ({
    job: card.getAttribute('data-up-next-card'),
    ref: card.getAttribute('data-up-next-ref'),
    format: card.getAttribute('data-up-next-format'),
    why: card.querySelector('[data-up-next-why]')?.textContent ?? '',
    key: card.querySelector('button, a')?.textContent.trim() ?? null,
  })), ROOM);
async function waitCards(page, who, timeout = 60000) {
  await page.waitForSelector(`${ROOM} [data-up-next="shown"]`, { timeout }).catch(() => {
    throw new Error(`${who}: no UP NEXT cards`);
  });
  return cards(page);
}
/** Where the VIDEO key sits inside the room's window: it must not move as cards come and go. */
const keyPlace = (page) =>
  page.evaluate((room) => {
    const key = document.querySelector(`${room} [data-blank-key="video"]`).getBoundingClientRect();
    const around = document.querySelector(room).getBoundingClientRect();
    return [key.x - around.x, key.y - around.y, key.width, key.height].map(Math.round);
  }, ROOM);
const noCards = (page, who) =>
  page.waitForFunction((room) => document.querySelector(`${room} [data-up-next]`) === null, ROOM, { timeout: 20000 }).catch(() => {
    throw new Error(`${who}: the cards did not go`);
  });
const playing = (page) =>
  page.evaluate((room) => {
    const element = document.querySelector(`${room} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.2;
  }, ROOM);
/** Which cards are wholly on the screen, key and all, without scrolling. */
const cardsInSight = (page) =>
  page.evaluate((room) => {
    const view = document.querySelector(`${room} [data-up-next-place]`).getBoundingClientRect();
    return [...document.querySelectorAll(`${room} [data-up-next-card]`)].map((card) => {
      const box = card.getBoundingClientRect();
      return box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
    });
  }, ROOM);
/** Nothing starts on its own: the room's row, its player and the queue stay as they are for a while. */
async function staysQuiet(page, who, ms = 7000) {
  const before = JSON.stringify((await rowsOf(page)).map((row) => [row.id, row.inQueue, row.playedAt !== null]));
  const until = Date.now() + ms;
  while (Date.now() < until) {
    assert.equal((await openRoomOf(page)).currentEntryId, null, `${who}: nothing was put on`);
    assert.equal(await playing(page), false, `${who}: nothing plays`);
    await sleep(500);
  }
  assert.equal(JSON.stringify((await rowsOf(page)).map((row) => [row.id, row.inQueue, row.playedAt !== null])), before, `${who}: nothing was queued`);
}
const names = (list) => list.map((card) => `${card.job} ${card.ref} (${card.why})`).join('; ');
function threeAtMost(list, format) {
  assert.ok(list.length >= 1 && list.length <= 3, `one to three cards (${list.length})`);
  assert.equal(new Set(list.map((card) => card.job)).size, list.length, 'one card a job');
  assert.deepEqual([...new Set(list.map((card) => card.format))], [format], `every card is ${format}: ${names(list)}`);
}

/* --- the steps ------------------------------------------------------------------------------------ */

async function ownRoom(browser) {
  console.log('A VIDEO ENDS IN YOUR ROOM');
  const context = await newContext(browser);
  const page = await newPage(context, 'own');
  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL ENDING', '[+] VIDEOS');
  // The cards' place is there from the moment the queue ends, before anything is looked for.
  await page.waitForSelector(`${ROOM} [data-up-next-place]`, { timeout: 60000 });
  const place = await keyPlace(page);
  if ((await page.locator(`${ROOM} [data-up-next-card]`).count()) > 0) note('the cards were there as the queue ended: looked for while it played');
  const ended = Date.now();
  const first = await waitCards(page, 'own');
  note(`the cards came ${((Date.now() - ended) / 1000).toFixed(1)} s after the queue ended`);
  assert.deepEqual(await keyPlace(page), place, "the cards' arriving did not move the keys");
  threeAtMost(first, 'video');
  assert.equal(first.length, 3, `three cards when three things fit: ${names(first)}`);
  assert.ok(!first.some((card) => card.ref === 'file:drive-ending'), 'what just ended is not offered');
  assert.deepEqual(await cardsInSight(page), [true, true, true], 'every card and its key is on the screen without scrolling');
  assert.deepEqual([...new Set(first.map((card) => card.key))], ['[ ▶ PLAY ]'], 'in your own room a card plays');
  assert.equal(await page.locator(`${ROOM} [data-blank-key]`).count(), 3, 'BOOKS, VIDEO and MUSIC stay');
  assert.equal(await page.locator(`${ROOM} [data-up-next-card] [data-up-next-thumb]`).count(), first.length * 2, 'a thumbs up and down on every card');
  assert.equal(await page.locator(`${ROOM} [data-up-next-thumb][aria-pressed="true"]`).count(), 0, 'neither is lit: no opinion');
  await page.screenshot({ path: join(SHOTS, '1-video-ended.png') });
  pass(`the video ended: ${first.length} video cards: ${names(first)}`);

  await staysQuiet(page, 'own');
  pass('nothing played or was queued by itself in 7 seconds');

  await page.locator(`${ROOM} button[aria-label^="Close"]`).first().click();
  await page.waitForSelector('[data-room-shelf-key]', { timeout: 10000 });
  await page.locator('[data-room-shelf-key] button').click();
  assert.deepEqual((await waitCards(page, 'own again')).map((card) => card.ref), first.map((card) => card.ref));
  pass('the window folded away and back: the same three, not reshuffled');

  const wide = await page.evaluate(() => {
    document.documentElement.dataset.driveWide = String(document.documentElement.scrollWidth);
    return document.documentElement.scrollWidth;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1200);
  const narrow = await page.evaluate(() => document.documentElement.scrollWidth);
  note(`page width at 1440: ${wide}; at 390: ${narrow}`);
  await page.screenshot({ path: join(SHOTS, '1b-narrow.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await sleep(800);

  const queue = await newPage(context, 'queue window');
  await visit(queue, '/forum?queues=queues');
  await queue.getByRole('tab', { name: /QUEUE/ }).waitFor({ timeout: 30000 });
  const tabs = (await queue.getByRole('tab').allInnerTexts()).map((text) => text.trim());
  assert.ok(tabs.includes('[ QUEUE ]'), `the tab reads QUEUE (${tabs.join(' ')})`);
  assert.ok(!tabs.some((text) => /UP NEXT/.test(text)), 'and no tab reads UP NEXT');
  await queue.close();
  pass(`the QUEUE window's tabs: ${tabs.join(' ')}`);

  const picked = (await waitCards(page, 'own'))[0];
  await page.locator(`${ROOM} [data-up-next-card] [data-up-next-key]`).first().click();
  await noCards(page, 'own');
  await page.waitForFunction((room) => {
    const element = document.querySelector(`${room} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.5;
  }, ROOM, { timeout: 30000 });
  const room = await openRoomOf(page);
  const on = (await rowsOf(page)).find((row) => row.id === room.currentEntryId);
  assert.equal(`file:${on.mediaItemId}`, picked.ref, 'what plays is the card that was pressed');
  pass(`[ ▶ PLAY ] put ${picked.ref} on, and the cards went`);
  await context.close();
}

/** The first tab plays a catalogue video in its own room and goes live with it. */
async function goLive(context, title) {
  const host = await newPage(context, 'host');
  await visit(host, '/files?kind=video');
  await pressRow(host, title, '[+] VIDEOS');
  await host.waitForSelector('[data-main-room-live="private"]', { timeout: 30000 });
  await host.locator('[data-main-room-live="private"]').first().click();
  await host.waitForSelector('[data-main-room-who]', { timeout: 10000 });
  const open = host.locator('[data-main-room-who] button, [data-main-room-who] label', { hasText: 'OPEN' });
  if (await open.count()) await open.first().click();
  await host.locator('[data-main-room-start]').click();
  await host.waitForSelector('[data-main-room-live="live"]', { timeout: 15000 });
  if ((await host.locator('[data-room-settings]').count()) !== 0) await host.keyboard.press('Escape');
  return host;
}

async function songs(browser) {
  console.log('A SONG ENDS IN A LIVE ROOM');
  const context = await newContext(browser);
  const host = await goLive(context, 'KESTREL LIVE');
  const row = await searchRoom(host, 'OTTER SONG');
  await row.locator('[data-add-queue]').click();
  await host.waitForFunction(() => (document.querySelector('[data-watch-results]')?.innerText ?? '').includes('QUEUED'), null, { timeout: 10000 });
  // The video, then the four-second song, then nothing waits.
  const list = await waitCards(host, 'song', 120000);
  assert.ok((await rowsOf(host)).some((one) => one.link?.title?.includes('OTTER SONG') && one.playedAt !== null), 'the song is what played last');
  threeAtMost(list, 'music');
  // A site song, or music from MEDIA's stream: never one of the videos, though one just played here.
  assert.ok(!list.some((card) => card.ref.startsWith('file:') || card.ref.startsWith('peertube:')), `no video among them: ${names(list)}`);
  assert.ok(list.some((card) => card.ref.includes(SONG_HOST)), `one of the site's songs is offered: ${names(list)}`);
  // The queue search's window is over the room: closed for the picture.
  await host.keyboard.press('Escape');
  await sleep(800);
  await host.screenshot({ path: join(SHOTS, '2-song-ended.png') });
  pass(`the song ended: music only: ${names(list)}`);
  await context.close();
}

/* --- the player bar ------------------------------------------------------------------------------- */

const BAR = '[data-bar-up-next]';
const starts = (page) => page.evaluate(() => [...window.__starts]);
const sounding = (page) => page.evaluate(() => [...window.__played].some((one) => !one.paused && !one.ended));
const middleKey = (page) => page.getByRole('button', { name: /^(Playing|Looping|Paused)$/ }).first();
/** The middle key walks paused, looping, playing: stop on playing, with repeat off. */
async function playOnce(page) {
  const key = middleKey(page);
  for (let press = 0; press < 4 && (await key.getAttribute('title')) !== 'Playing'; press += 1) {
    await key.click();
    await sleep(700);
  }
  assert.equal(await key.getAttribute('title'), 'Playing', 'the bar is playing, repeat off');
}
const barCards = (page) =>
  page.evaluate((where) => [...document.querySelectorAll(`${where} [data-up-next-card]`)].map((card) => ({
    job: card.getAttribute('data-up-next-card'),
    ref: card.getAttribute('data-up-next-ref'),
    format: card.getAttribute('data-up-next-format'),
    why: card.querySelector('[data-up-next-why]')?.textContent ?? '',
    key: card.querySelector('button, a')?.textContent.trim() ?? null,
  })), BAR);
async function waitBarCards(page, who) {
  await page.waitForSelector(`${BAR} [data-up-next="shown"]`, { timeout: 60000 }).catch(() => {
    throw new Error(`${who}: no UP NEXT cards above the bar (${page.url()})`);
  });
  return barCards(page);
}
const noBarCards = (page, who) =>
  page.waitForFunction((where) => document.querySelector(where) === null, BAR, { timeout: 20000 }).catch(() => {
    throw new Error(`${who}: the cards above the bar did not go`);
  });
/** Nothing sounds and nothing is told to play for a while: no autoplay, and no walking on down the shelf. */
async function barStaysStopped(page, who, ms = 7000) {
  const before = (await starts(page)).length;
  const until = Date.now() + ms;
  while (Date.now() < until) {
    assert.equal(await sounding(page), false, `${who}: nothing sounds`);
    await sleep(300);
  }
  assert.equal((await starts(page)).length, before, `${who}: nothing was told to play`);
}
/** Where the cards' box stands against the bar: the bar's keys are reachable and none of them is under it. */
const boxAndBar = (page) =>
  page.evaluate((where) => {
    const box = document.querySelector(`${where} > div`).getBoundingClientRect();
    const top = window.innerHeight - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--music-top'));
    const name = (key) => (key.getAttribute('aria-label') ?? key.textContent).trim().replace(/\s+/g, ' ').slice(0, 40);
    const keys = [...document.querySelectorAll('button, a[href], input')].filter((key) => key.closest(where) === null && key.getClientRects().length > 0);
    const middle = (key) => {
      const rect = key.getBoundingClientRect();
      return [rect.x + rect.width / 2, rect.y + rect.height / 2];
    };
    // The bar's own keys: below its top and really on top there (page buttons scrolled behind the bar are not).
    const barKeys = keys.filter((key) => middle(key)[1] >= top && middle(key)[1] < window.innerHeight && key.contains(document.elementFromPoint(...middle(key))));
    // And anything below that line that the box itself is over.
    const hidden = keys.filter((key) => middle(key)[1] >= top && document.elementFromPoint(...middle(key))?.closest(where) != null);
    const covered = keys.filter((key) => {
      const [x, y] = middle(key);
      return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });
    const close = document.querySelector(`${where} [data-up-next-close]`);
    return {
      box: [box.left, box.top, box.width, box.height].map(Math.round),
      barTop: Math.round(top),
      screen: [window.innerWidth, window.innerHeight],
      aboveBar: box.bottom <= top + 1,
      barKeys: barKeys.length,
      hiddenBarKeys: hidden.map(name),
      covered: covered.map(name),
      closeReachable: close.contains(document.elementFromPoint(...middle(close))),
      wide: document.documentElement.scrollWidth,
    };
  }, BAR);

async function ownSongs(browser) {
  console.log('A SONG ENDS ON THE PLAYER BAR: IT STOPS, AND SHOWS UP NEXT');
  const context = await newContext(browser, { shortSongs: true, viewport: { width: 1366, height: 768 } });
  const page = await newPage(context, 'bar');
  await visit(page, '/files?kind=audio');
  assert.equal(await page.locator(BAR).count(), 0, 'no cards before anything has played');
  await playOnce(page);
  assert.ok((await page.locator('[data-sound-graph]').count()) > 0, 'the sound graph is there');
  assert.equal(await page.locator(BAR).count(), 0, 'no cards while the song plays');
  const list = await waitBarCards(page, 'bar');
  threeAtMost(list, 'music');
  assert.equal(await middleKey(page).getAttribute('title'), 'Paused', 'the bar reads paused: it stopped');
  const heard = [...new Set((await starts(page)).filter((src) => src.includes(SONG_HOST)))];
  assert.equal(heard.length, 1, `only the one song was ever played: no walking on (${heard.join(', ')})`);
  assert.ok(!list.some((card) => card.ref === heard[0]), 'what just ended is not offered');
  assert.deepEqual([...new Set(list.map((card) => card.key))], ['[ ▶ PLAY ]']);
  pass(`the song ended and the bar stopped: ${names(list)}`);

  await barStaysStopped(page, 'bar');
  assert.deepEqual((await barCards(page)).map((card) => card.ref), list.map((card) => card.ref), 'the same cards, not reshuffled');
  pass('nothing played by itself in 7 seconds, and the cards stayed as they were');

  const at = await boxAndBar(page);
  note(`at ${at.screen.join('x')} the box is x ${at.box[0]}, y ${at.box[1]}, ${at.box[2]} wide, ${at.box[3]} tall; the bar starts at y ${at.barTop}; keys under the box: ${at.covered.join(' | ') || 'none'}`);
  assert.equal(at.aboveBar, true, 'the box stands above the bar');
  assert.ok(at.barKeys >= 4, `the bar's keys were found (${at.barKeys})`);
  assert.deepEqual(at.hiddenBarKeys, [], "none of the bar's keys is covered");
  assert.equal(at.closeReachable, true, 'the close key can be pressed');
  await page.screenshot({ path: join(SHOTS, '4-bar.png') });
  pass(`the box is above the bar and covers none of its ${at.barKeys} keys`);

  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1200);
  // A narrow screen folds the player to its tile unless it was chosen open; folded, no box. Open it.
  // (On a local dev server Next's own badge lies over the tile, so the tile itself is told to be clicked.)
  if ((await page.locator(BAR).count()) === 0) await page.getByRole('button', { name: /\[ ♪ PLAY(ER|ING) \]/ }).evaluate((tile) => tile.click());
  await waitBarCards(page, 'narrow');
  const narrow = await boxAndBar(page);
  await page.screenshot({ path: join(SHOTS, '4b-bar-narrow.png') });
  const without = await page.evaluate((where) => {
    const box = document.querySelector(where);
    box.style.display = 'none';
    const wide = document.documentElement.scrollWidth;
    box.style.display = '';
    return wide;
  }, BAR);
  assert.ok(narrow.box[0] >= 0 && narrow.box[0] + narrow.box[2] <= 390, `inside a 390 wide screen (${narrow.box.join(',')})`);
  assert.equal(narrow.wide, without, 'the box adds no sideways scroll');
  note(`at 390: box ${narrow.box.join(',')}, page width ${narrow.wide} with it and ${without} without`);
  await page.setViewportSize({ width: 1366, height: 768 });
  await sleep(800);

  const pick = list.find((card) => card.ref.includes(SONG_HOST));
  assert.ok(pick !== undefined, `one of the site's songs is offered: ${names(list)}`);
  const before = (await starts(page)).length;
  await page.locator(`${BAR} [data-up-next-ref="${pick.ref}"] [data-up-next-key]`).click();
  await noBarCards(page, 'bar, pressed');
  await page.waitForFunction(([count, ref]) => window.__starts.slice(count).includes(ref) && [...window.__played].some((one) => !one.paused && one.currentTime > 0.3), [before, pick.ref], { timeout: 20000 });
  pass(`[ ▶ PLAY ] played ${pick.ref} in the bar, and the cards went`);

  const again = await waitBarCards(page, 'bar, the second ending');
  assert.ok(!again.some((card) => card.ref === pick.ref), 'the song just heard is not offered again');
  await page.locator(`${BAR} [data-up-next-close]`).click();
  await noBarCards(page, 'bar, closed');
  await barStaysStopped(page, 'bar, closed', 3000);
  assert.equal(await page.locator(BAR).count(), 0, 'closed cards stay closed');
  pass('the next song ended: new cards; the close key put them away and nothing played');
  await context.close();
}

async function ownWindow(browser) {
  console.log("YOUR ROOM'S WINDOW: ITS SCREEN HAS THE CARDS; FOLDED AWAY, THE BAR DOES");
  const context = await newContext(browser, { shortSongs: true, viewport: { width: 1366, height: 768 } });
  const page = await newPage(context, 'own window');
  await visit(page, '/files?kind=audio');
  // Your own room is made the first time something plays.
  await playOnce(page);
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[]}').rooms ?? []).some((room) => room.origin === 'music'), null, { timeout: 30000 });
  const room = await openRoomOf(page);
  await visit(page, `/forum?watch=${room.id}`);
  await page.waitForSelector(ROOM, { timeout: 30000 });
  // With your room's window open the bar is the room's: its own PLAY key (unless the song is already going).
  await sleep(1500);
  const play = page.locator('[data-stream-bar] button[aria-label="Play"]');
  if (await play.count()) await play.click({ force: true });
  const onScreen = await waitCards(page, 'own window');
  threeAtMost(onScreen, 'music');
  await sleep(1500);
  assert.equal(await page.locator(BAR).count(), 0, 'one set only: none above the bar while the screen is in sight');
  await barStaysStopped(page, 'own window', 4000);
  pass(`your room's screen has the cards, the bar none: ${names(onScreen)}`);

  await page.locator(`${ROOM} button[aria-label^="Close"]`).first().click();
  const above = await waitBarCards(page, 'own window, folded');
  assert.deepEqual(above.map((card) => card.ref), onScreen.map((card) => card.ref), 'the same cards');
  await page.screenshot({ path: join(SHOTS, '5-folded.png') });
  const at = await boxAndBar(page);
  note(`over the room's bar the box is ${at.box.join(',')}; the bar starts at y ${at.barTop}; keys under the box: ${at.covered.join(' | ') || 'none'}`);
  assert.equal(at.aboveBar, true, "the box stands above the room's bar");
  assert.deepEqual(at.hiddenBarKeys, [], "none of the room bar's keys is covered");
  await page.locator('[data-room-shelf-key] button').click();
  await noBarCards(page, 'own window, back');
  assert.deepEqual((await waitCards(page, 'own window, back')).map((card) => card.ref), onScreen.map((card) => card.ref));
  pass('folded away, the same cards stand above the bar; brought back, only the screen has them');

  // A press on the screen's card, right after the song before ended: the room keeps it on and it plays on, once.
  const wanted = (await waitCards(page, 'own window, before the press'))[0].ref;
  await page.locator(`${ROOM} [data-up-next-card] [data-up-next-key]`).first().click();
  await noCards(page, 'own window, pressed');
  await page.waitForFunction(() => [...window.__played].some((one) => !one.paused && one.currentTime > 0.3), null, { timeout: 20000 });
  const told = (await starts(page)).length;
  for (let n = 0; n < 5; n += 1) {
    assert.equal(await sounding(page), true, 'own window, pressed: the song goes on sounding');
    await sleep(250);
  }
  assert.equal((await starts(page)).length, told, 'own window, pressed: it is not started over and over');
  const on = await page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const own = kept.rooms.find((one) => one.origin === 'music');
    return kept.queue.find((row) => row.id === own.currentEntryId)?.link?.url ?? null;
  });
  assert.equal(on, wanted, "own window, pressed: the room has the pressed song on");
  pass(`a card pressed on your room's screen plays, and stays on: ${wanted.split('/').pop()}`);

  // And an ending that happens while the window is folded.
  await page.locator(`${ROOM} button[aria-label^="Close"]`).first().click();
  const folded = await waitBarCards(page, 'own window, ended while folded');
  threeAtMost(folded, 'music');
  await barStaysStopped(page, 'own window, ended while folded', 4000);
  pass(`a song that ended while the window was folded: cards above the bar: ${names(folded)}`);
  await context.close();
}

async function ownDoor(browser) {
  console.log('YOUR ROOM OPENED AFTER THE BAR STOPPED: THE ENDED SONG STAYS ENDED');
  const context = await newContext(browser, { shortSongs: true, viewport: { width: 1366, height: 768 } });
  const page = await newPage(context, 'own door');
  await visit(page, '/files?kind=audio');
  await playOnce(page);
  const above = await waitBarCards(page, 'own door');
  const before = (await starts(page)).length;
  // [ ▲ ROOM ]: your room's window, never opened since the page loaded.
  await page.locator('[data-own-room-door] button').click();
  await page.waitForSelector(ROOM, { timeout: 30000 });
  await barStaysStopped(page, 'own door, opened', 6000);
  assert.equal((await starts(page)).length, before, 'own door: opening the room plays nothing');
  const onScreen = await waitCards(page, 'own door, opened');
  assert.deepEqual(onScreen.map((card) => card.ref), above.map((card) => card.ref), 'own door: the same cards on the screen');
  assert.equal(await page.locator(BAR).count(), 0, 'own door: and none above the bar');
  pass(`opening your room after the bar stopped plays nothing; its screen has the same cards: ${names(onScreen)}`);

  // The canvas over the screen hides the screen's cards: the bar has them meanwhile.
  await page.locator(`${ROOM} [data-canvas-toggle]`).first().click({ force: true });
  const meanwhile = await waitBarCards(page, 'own door, canvas');
  assert.deepEqual(meanwhile.map((card) => card.ref), above.map((card) => card.ref), 'own door, canvas: the same cards above the bar');
  assert.equal(await page.locator(`${ROOM} [data-up-next-card]:visible`).count(), 0, 'own door, canvas: one set only');
  await page.locator(`${ROOM} [data-canvas-toggle]`).first().click({ force: true });
  await noBarCards(page, 'own door, picture again');
  pass('with the canvas over your room screen the cards stand above the bar; back on the picture, only the screen has them');
  await context.close();
}

/** The room's queue search: a word typed, SEARCH, and that row's keys. */
async function searchRoom(page, words) {
  if ((await page.locator('#stream-queue-search').count()) === 0) await page.locator('[data-watch-queue-key], [data-stream-bar-queue]').first().click();
  await page.locator('#stream-queue-search').fill(words);
  await page.locator('#stream-queue-search').press('Enter');
  const row = page.locator('[data-watch-results] li', { hasText: words }).first();
  await row.waitFor({ timeout: 30000 });
  return row;
}

async function liveRoom(browser) {
  console.log('A LIVE ROOM, TWO ACCOUNTS');
  const context = await newContext(browser);
  const host = await goLive(context, 'KESTREL LIVE');
  const room = await openRoomOf(host);
  note(`live room: privacy ${room.privacy}`);

  const other = await newPage(context, 'other');
  await other.addInitScript(AS_OTHER);
  await visit(other, `/forum?watch=${room.id}`);
  await other.waitForSelector(ROOM, { timeout: 30000 });

  const mine = await waitCards(host, 'host', 90000);
  const theirs = await waitCards(other, 'other', 60000);
  threeAtMost(mine, 'video');
  threeAtMost(theirs, 'video');
  assert.deepEqual([...new Set(mine.map((card) => card.key))], ['[ ▶ PLAY ]'], 'the host, crowned, plays');
  assert.deepEqual([...new Set(theirs.map((card) => card.key))], ['[ + ADD ]'], 'somebody without a crown adds');
  await other.screenshot({ path: join(SHOTS, '3-other.png') });
  pass(`both see their own cards. Host: ${names(mine)}. Other: ${names(theirs)}`);

  await other.locator(`${ROOM} [data-up-next-card] [data-up-next-key]`).first().click();
  await other.waitForFunction((place) => document.querySelector(`${place} [data-up-next-card] [data-up-next-key]`)?.textContent.includes('ADDED'), ROOM, { timeout: 15000 });
  let added = (await rowsOf(host)).filter((row) => row.addedBy === 'drive-other');
  assert.equal(added.length, 1, 'one row added by the other account');
  assert.equal(added[0].inQueue, false, 'it waits on their own list');
  assert.equal(`file:${added[0].mediaItemId}`, theirs[0].ref, 'and it is the card they pressed');
  await staysQuiet(host, 'host after their ADD', 4000);
  assert.equal((await cards(host)).length, mine.length, "the host's cards stay");
  assert.equal((await cards(other)).length, theirs.length, 'theirs stay too: nothing has played');
  const sent = await host.evaluate(() => localStorage.getItem('debaser.watch.v1'));
  for (const card of theirs) assert.ok(!sent.includes(card.why), `why a card was there is not written to the room (${card.why})`);
  pass('[ + ADD ] put it on their own list (ADDED); nothing played; nobody was told why');

  const shownAt = await keyPlace(other);
  await other.locator(`${ROOM} [data-up-next-close]`).click();
  await noCards(other, 'other, closed');
  assert.deepEqual(await keyPlace(other), shownAt, 'closing the cards did not move the keys');
  assert.equal((await cards(host)).length, mine.length);
  pass("closing one account's cards leaves the other's");

  // The queue search's ADD, whose words moved into room-add.ts: their own list, and (the host) straight into the queue.
  let row = await searchRoom(other, 'MARMOT FOUR');
  await row.getByText('[ + ADD ]', { exact: false }).click();
  await other.waitForFunction(() => (document.querySelector('[data-watch-results]')?.innerText ?? '').includes('ADDED'), null, { timeout: 10000 });
  added = (await rowsOf(host)).filter((one) => one.addedBy === 'drive-other' && one.mediaItemId === 'drive-four');
  assert.deepEqual(added.map((one) => one.inQueue), [false], "the search's ADD: their own list");
  assert.equal(await row.locator('[data-add-queue]').count(), 0, 'no straight-into-the-queue key without a crown');
  await staysQuiet(host, "host after the search's ADD", 2000);
  pass("the queue search's [ + ADD ] without a crown: their own list, reads ADDED, as before");

  // A third ending is not wanted here: the host plays a card first, then searches.
  await host.locator(`${ROOM} [data-up-next-card] [data-up-next-key]`).first().click();
  await noCards(host, 'host');
  await noCards(other, 'other');
  await host.waitForFunction((place) => {
    const element = document.querySelector(`${place} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.3;
  }, ROOM, { timeout: 30000 });
  pass('the host pressed a card: it plays, and no screen shows cards');

  row = await searchRoom(host, 'MARMOT FIVE');
  await row.locator('[data-add-queue]').click();
  await host.waitForFunction(() => (document.querySelector('[data-watch-results]')?.innerText ?? '').includes('QUEUED'), null, { timeout: 10000 });
  added = (await rowsOf(host)).filter((one) => one.mediaItemId === 'drive-five' && one.addedBy === 'drive-user');
  assert.ok(added.some((one) => one.inQueue && one.playedAt === null), "the search's crown key: straight into the queue, waiting");
  pass("the queue search's straight-into-the-queue key: reads QUEUED, as before");
  await context.close();
}

async function neverEnds(browser) {
  console.log("ANOTHER SITE'S OWN PLAYER: IT NEVER SAYS IT HAS ENDED");
  const context = await newContext(browser);
  const page = await newPage(context, 'never');
  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL TWO', '[+] VIDEOS');
  await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
  await sleep(1500);
  const room = await openRoomOf(page);
  // The row that is on becomes an embed, written into the mock store as a queued link would be.
  await page.evaluate((id) => {
    const kept = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const on = kept.rooms.find((one) => one.id === id).currentEntryId;
    kept.queue = kept.queue.map((row) => (row.id === on ? { ...row, mediaItemId: null, link: { kind: 'embed', url: 'https://archive.org/embed/drive-never', title: 'DRIVE NEVER ENDS' } } : row));
    localStorage.setItem('debaser.watch.v1', JSON.stringify(kept));
  }, room.id);
  await visit(page, `/forum?watch=${room.id}`);
  await page.waitForSelector(`${ROOM} iframe`, { timeout: 30000 });
  await sleep(3000);
  assert.equal(await page.locator(`${ROOM} [data-up-next]`).count(), 0, 'no cards while it is on');
  // With another site's player on, the room's keys are in the bar at the foot of the screen.
  const next = page.locator('button[aria-label="Skip to the next video"]').first();
  assert.equal(await next.isDisabled(), false, 'NEXT is on with nothing queued');
  await next.click();
  const list = await waitCards(page, 'never');
  assert.ok(list.length >= 1 && list.length <= 3);
  assert.deepEqual([...new Set(list.map((card) => card.format))], ['video'], names(list));
  pass(`NEXT cleared it and brought the cards: ${names(list)}`);
  await context.close();
}

/* --- autoplay ------------------------------------------------------------------------------------- */

const counting = (where) => `${where} [data-up-next-count]:not([data-up-next-count=""])`;
const switchOf = (page, where) => page.locator(`${where} [data-up-next-autoplay]`);
const countStarts = (page, where, who) =>
  page.waitForSelector(counting(where), { timeout: 20000 }).catch(() => {
    throw new Error(`${who}: no countdown started`);
  });
/** A video of your own room ends, and the first card is counting. */
async function videoCounting(browser, who) {
  const context = await newContext(browser, { autoplay: true });
  const page = await newPage(context, who);
  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL ENDING', '[+] VIDEOS');
  const list = await waitCards(page, who);
  await countStarts(page, ROOM, who);
  assert.equal(await page.locator(`${ROOM} [data-up-next-count]`).count(), 1, `${who}: only the first card counts`);
  return { context, page, list };
}
/** Longer than the countdown: nothing started. */
async function neverStarts(page, who) {
  assert.equal(await page.locator(counting(ROOM)).count(), 0, `${who}: the countdown is gone`);
  await staysQuiet(page, who, 13000);
}

async function autoplay(browser) {
  console.log('AUTOPLAY');
  let { context, page, list } = await videoCounting(browser, 'auto, a key');
  assert.equal((await switchOf(page, ROOM).textContent()).trim(), '[ AUTOPLAY: ON ]', 'it starts ON');
  const place = await keyPlace(page);
  assert.deepEqual(await cardsInSight(page), list.map(() => true), 'every card is on the screen while it counts');
  await page.screenshot({ path: join(SHOTS, '7-counting.png') });
  await page.keyboard.press('Shift');
  await neverStarts(page, 'auto, a key');
  assert.deepEqual(await keyPlace(page), place, 'the countdown stopping moved nothing');
  assert.equal((await cards(page)).length, list.length, 'the cards stay');
  pass('it starts ON and counts on the first card; one key press stopped it, and nothing played in 13 seconds');
  await context.close();

  ({ context, page } = await videoCounting(browser, 'auto, switched off'));
  await switchOf(page, ROOM).click();
  assert.equal((await switchOf(page, ROOM).textContent()).trim(), '[ AUTOPLAY: OFF ]');
  assert.equal(await page.evaluate(() => localStorage.getItem('debaser.upnext.autoplay.v1')), '0', 'the choice is kept');
  await neverStarts(page, 'auto, switched off');
  await switchOf(page, ROOM).click();
  assert.equal((await switchOf(page, ROOM).textContent()).trim(), '[ AUTOPLAY: ON ]');
  await neverStarts(page, 'auto, on again at the same ending');
  pass('[ AUTOPLAY: ON ] pressed: OFF, kept, nothing played; ON again does not restart this ending');
  await context.close();

  ({ context, page } = await videoCounting(browser, 'auto, closed'));
  await page.locator(`${ROOM} [data-up-next-close]`).click();
  await noCards(page, 'auto, closed');
  await staysQuiet(page, 'auto, closed', 13000);
  pass('the close key stopped it: nothing played');
  await context.close();

  ({ context, page, list } = await videoCounting(browser, 'auto, left alone'));
  const from = Date.now();
  await noCards(page, 'auto, left alone');
  const took = (Date.now() - from) / 1000;
  assert.ok(took > 8 && took < 14, `about ten seconds (${took.toFixed(1)})`);
  await page.waitForFunction((room) => {
    const element = document.querySelector(`${room} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.5;
  }, ROOM, { timeout: 30000 });
  const room = await openRoomOf(page);
  const on = (await rowsOf(page)).find((row) => row.id === room.currentEntryId);
  assert.equal(`file:${on.mediaItemId}`, list[0].ref, 'what plays is the first card');
  assert.equal((await rowsOf(page)).filter((row) => row.mediaItemId === on.mediaItemId).length, 1, 'added once');
  pass(`left alone: the first card played after ${took.toFixed(1)} s, added once`);
  await context.close();

  context = await newContext(browser, { shortSongs: true, viewport: { width: 1366, height: 768 }, autoplay: true });
  page = await newPage(context, 'auto, bar');
  await visit(page, '/files?kind=audio');
  await playOnce(page);
  list = await waitBarCards(page, 'auto, bar');
  await countStarts(page, BAR, 'auto, bar');
  const before = (await starts(page)).length;
  await page.screenshot({ path: join(SHOTS, '7b-bar-counting.png') });
  await page.waitForFunction(([count, ref]) => window.__starts.slice(count).includes(ref), [before, list[0].ref], { timeout: 20000 });
  pass(`above the player bar: the first card (${list[0].ref.split('/').pop()}) played by itself`);
  const again = await waitBarCards(page, 'auto, bar again');
  await countStarts(page, BAR, 'auto, bar again');
  await page.mouse.click(5, 5);
  const told = (await starts(page)).length;
  await sleep(13000);
  assert.equal((await starts(page)).length, told, 'a click anywhere stopped it');
  assert.equal(await page.locator(counting(BAR)).count(), 0);
  assert.equal((await barCards(page)).length, again.length);
  pass('the next ending counts again; a click anywhere on the page stopped it');
  await context.close();

  context = await newContext(browser, { shortSongs: true, viewport: { width: 1366, height: 768 }, autoplay: true });
  page = await newPage(context, 'auto, own window');
  await visit(page, '/files?kind=audio');
  await playOnce(page);
  await page.waitForFunction(() => (JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[]}').rooms ?? []).some((one) => one.origin === 'music'), null, { timeout: 30000 });
  await visit(page, `/forum?watch=${(await openRoomOf(page)).id}`);
  await page.waitForSelector(ROOM, { timeout: 30000 });
  await sleep(1500);
  const play = page.locator('[data-stream-bar] button[aria-label="Play"]');
  if (await play.count()) await play.click({ force: true });
  list = await waitCards(page, 'auto, own window');
  await countStarts(page, ROOM, 'auto, own window');
  assert.equal(await page.locator(BAR).count(), 0, 'one countdown: none above the bar');
  const was = (await starts(page)).length;
  await page.waitForFunction(([count, ref]) => window.__starts.slice(count).includes(ref), [was, list[0].ref], { timeout: 20000 });
  pass("on your room's screen a song's ending counts down and plays the first card");
  await context.close();

  context = await newContext(browser, { autoplay: true });
  const host = await goLive(context, 'KESTREL LIVE');
  const other = await newPage(context, 'auto, other');
  await other.addInitScript(AS_OTHER);
  await visit(other, `/forum?watch=${(await openRoomOf(host)).id}`);
  await other.waitForSelector(ROOM, { timeout: 30000 });
  const theirs = await waitCards(other, 'auto, other', 90000);
  assert.deepEqual([...new Set(theirs.map((card) => card.key))], ['[ + ADD ]']);
  assert.equal(await other.locator(`${ROOM} [data-up-next-autoplay], ${ROOM} [data-up-next-count]`).count(), 0, 'no switch and no countdown without a crown');
  await countStarts(host, ROOM, 'auto, host');
  await noCards(host, 'auto, host');
  await noCards(other, 'auto, other');
  assert.equal((await rowsOf(host)).filter((row) => row.addedBy === 'drive-other').length, 0, 'the other account added nothing');
  pass('live room: only the host counts down; without a crown there is no switch and nothing is added');
  await context.close();
}

/** What the mock site keeps of the thumbs. */
const keptThumbs = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('debaser.upnext.thumbs.mock.v1') ?? '[]').map((thumb) => ({ ref: thumb.ref, up: thumb.up, format: thumb.format, maker: thumb.maker })));

async function thumbs(browser) {
  console.log('THUMBS');
  const { context, page, list } = await videoCounting(browser, 'thumbs');
  const thumb = (at, way) => page.locator(`${ROOM} [data-up-next-card]`).nth(at).locator(`[data-up-next-thumb="${way}"]`);
  const lit = (at, way, on) => page.waitForFunction(([room, nth, which, wanted]) => document.querySelectorAll(`${room} [data-up-next-card]`)[nth]?.querySelector(`[data-up-next-thumb="${which}"]`)?.getAttribute('aria-pressed') === wanted, [ROOM, at, way, String(on)], { timeout: 10000 });
  const place = await keyPlace(page);
  assert.deepEqual([list[0].job, list[0].ref], ['carry', 'file:drive-live'], 'the card the later checks lean on');
  assert.ok(list.length >= 2, 'two cards to thumb');

  await thumb(1, 'up').click();
  await lit(1, 'up', true);
  assert.deepEqual(await keptThumbs(page), [{ ref: list[1].ref, up: true, format: 'video', maker: 'THE DRIVE' }]);
  await neverStarts(page, 'thumbs, the countdown');
  await thumb(1, 'up').click();
  await lit(1, 'up', false);
  assert.deepEqual(await keptThumbs(page), [], 'a lit thumb pressed again takes it back');
  await thumb(1, 'up').click();
  await lit(1, 'up', true);
  await thumb(0, 'down').click();
  await lit(0, 'down', true);
  assert.deepEqual((await keptThumbs(page)).map((one) => [one.ref, one.up]), [[list[0].ref, false], [list[1].ref, true]]);
  assert.deepEqual((await cards(page)).map((card) => card.ref), list.map((card) => card.ref), 'the cards on show do not reshuffle');
  assert.deepEqual(await cardsInSight(page), list.map(() => true), 'every card and its keys are on the screen without scrolling');
  assert.deepEqual(await keyPlace(page), place, 'thumbing moved nothing');
  await page.screenshot({ path: join(SHOTS, '8-thumbs.png') });
  pass('a thumb lights and is kept, a second press takes it back, a press stops the countdown, nothing reshuffles or plays');

  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL ENDING', '[+] VIDEOS');
  await page.waitForFunction((room) => document.querySelector(`${room} [data-up-next]`) === null, ROOM, { timeout: 30000 }).catch(() => undefined);
  const next = await waitCards(page, 'thumbs, the next ending');
  assert.ok(!next.some((card) => card.ref === list[0].ref), `the thumbed-down thing is not offered again: ${names(next)}`);
  assert.ok(next.some((card) => card.job === 'carry'), 'CARRY ON still has a card: the next best');
  pass(`the next ending leaves the thumbed-down one out: ${names(next)}`);

  await visit(page, '/account?tab=privacy');
  // The room's window and a new account's first-look window float over the page: out of sight for this part.
  await page.addStyleTag({ content: `${ROOM}, [data-bar-up-next], [data-dock-window="privacy-first-look"] { display: none !important; }` });
  const panel = page.locator('[data-thumbs-panel]');
  await panel.locator('li').first().waitFor({ timeout: 60000 });
  const lines = (await panel.locator('li').allInnerTexts()).map((line) => line.replace(/\s+/g, ' ').trim());
  assert.equal(lines.length, 2, `both thumbs are listed (${lines.join(' | ')})`);
  assert.match(lines[0], /^DOWN · VIDEO ·/);
  assert.match(lines[1], /^UP · VIDEO ·/);
  await panel.screenshot({ path: join(SHOTS, '8b-privacy-thumbs.png') });
  await panel.locator('li').first().getByRole('button').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-thumbs-panel] li').length === 1, null, { timeout: 10000 });
  assert.deepEqual((await keptThumbs(page)).map((one) => one.up), [true], 'TAKE BACK removed the line');
  const history = page.locator('[data-history-panel] [data-history-erase]');
  await history.click();
  await history.click();
  await page.waitForFunction(() => document.querySelectorAll('[data-thumbs-panel] li').length === 0, null, { timeout: 10000 });
  assert.deepEqual(await keptThumbs(page), [], 'ERASE MY HISTORY cleared the thumbs');
  assert.match(await panel.innerText(), /NO THUMBS\./);
  pass('the PRIVACY tab lists them, TAKE BACK removes one, ERASE MY HISTORY clears the rest');
  await context.close();
}

/** A play the mock site keeps from `days` ago: older than the 30 days that keep a thing off the cards. */
const oldPlay = (ref, days, minutes) => ({
  id: `drive-${ref}-${days}`, kind: 'video', ref, title: ref, maker: '', picture: null, how: 'room', whereLabel: '', whereHref: null, addedBy: null, addedByName: '',
  roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: new Date(Date.now() - days * 86400000 + minutes * 60000).toISOString(),
  stoppedAt: null, leftAtSeconds: null, lengthSeconds: null,
});

async function learnt(browser) {
  console.log('LEARNT');
  const before = await videoCounting(browser, 'learnt, nothing learnt');
  await before.context.close();
  const carry = (list) => list.find((card) => card.job === 'carry')?.ref;
  const ended = 'file:drive-ending';
  const wanted = 'file:drive-three';
  note(`with nothing learnt: ${names(before.list)}`);
  assert.notEqual(carry(before.list), wanted, 'CARRY ON starts on another one');

  const context = await newContext(browser, { autoplay: true });
  const seeded = [1, 2, 3].flatMap((n) => [oldPlay(ended, 40 + n, 0), oldPlay(wanted, 40 + n, 5)]);
  await context.addInitScript((plays) => localStorage.setItem('debaser.plays.mock.v1', plays), JSON.stringify(seeded));
  const page = await newPage(context, 'learnt, after seeding');
  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL ENDING', '[+] VIDEOS');
  const after = await waitCards(page, 'learnt, after seeding');
  assert.equal(carry(after), wanted, `what was usually played next comes first: ${names(after)}`);
  pass(`what you usually play straight after it comes first: ${names(after)}`);

  const hide = () => page.addStyleTag({ content: `${ROOM}, [data-bar-up-next], [data-dock-window="privacy-first-look"] { display: none !important; }` });
  const says = (word) => page.waitForFunction((wanted) => document.querySelector('[data-history-browser]')?.textContent?.includes(wanted), word, { timeout: 30000 });
  await visit(page, '/account?tab=privacy');
  await hide();
  await says('SUGGESTIONS: ON');
  await page.locator('[data-history-browser]').click();
  await says('SUGGESTIONS: OFF');
  await visit(page, '/account?tab=privacy');
  await hide();
  await says('SUGGESTIONS: OFF');
  await page.locator('[data-history-panel]').screenshot({ path: join(SHOTS, '9-browser-switch.png') });
  pass('the PRIVACY switch starts on, flips off and is kept');
  await context.close();
}

/* --- the reader: a finished book offers three books ------------------------------------------------ */

const { crc32 } = require('node:zlib');
/** A tiny EPUB made here (a stored zip): three short chapters of made-up words. */
function miniEpub() {
  const chapter = (n) => `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>c${n}</title></head><body><h1>CHAPTER ${n}</h1>${Array.from({ length: 14 }, (_, p) => `<p>Drive page text number ${n}.${p}, made up for the drive and nobody's book at all, long enough to fill a line or two of the page.</p>`).join('')}</body></html>`;
  const files = [
    ['mimetype', 'application/epub+zip'],
    ['META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'],
    ['OEBPS/content.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">drive-book</dc:identifier><dc:title>THE DRIVE ENDING TALE</dc:title><dc:language>en</dc:language><dc:creator>Lewis Carroll</dc:creator><meta property="dcterms:modified">2026-11-30T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${[1, 2, 3].map((n) => `<item id="c${n}" href="c${n}.xhtml" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${[1, 2, 3].map((n) => `<itemref idref="c${n}"/>`).join('')}</spine></package>`],
    ['OEBPS/nav.xhtml', `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>nav</title></head><body><nav epub:type="toc"><ol>${[1, 2, 3].map((n) => `<li><a href="c${n}.xhtml">Chapter ${n}</a></li>`).join('')}</ol></nav></body></html>`],
    ...[1, 2, 3].map((n) => [`OEBPS/c${n}.xhtml`, chapter(n)]),
  ];
  const parts = [];
  const central = [];
  let at = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, 'utf8');
    const label = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x21, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(label.length, 26);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(20, 6);
    head.writeUInt16LE(0x21, 14);
    head.writeUInt32LE(crc, 16);
    head.writeUInt32LE(data.length, 20);
    head.writeUInt32LE(data.length, 24);
    head.writeUInt16LE(label.length, 28);
    head.writeUInt32LE(at, 42);
    parts.push(local, label, data);
    central.push(head, label);
    at += 30 + label.length + data.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

const BOOK_REF = 'books:OL50W-pg50';
const bookItem = (id, title, creator, more = {}) => {
  const [platform, externalId] = id.split(/:(.+)/);
  return { id, platform, externalId, kind: 'text', url: `https://openlibrary.org/${externalId}`, canonicalUrl: `https://openlibrary.org/${externalId}`, title, creator, publishedAt: '1900-01-01T00:00:00Z', fetchedAt: '2026-11-30T00:00:00Z', ...more };
};
/** What every BOOKS search finds here: two free ones, a scan, one lent only, the one just read, and one read three days ago. */
const BOOK_FINDS = [
  bookItem('books:OL51W-pg51', 'THROUGH THE LOOKING GLASS', 'Carroll, Lewis'),
  bookItem('books:OL52W-pg52', 'PETER PAN', 'J. M. Barrie'),
  bookItem('books:OL53W-pg53', 'HARPOON WHALING', 'Herman Melville'),
  bookItem('internet_archive:drive-scan', 'MOBY SCAN', 'Herman Melville'),
  bookItem('books:OL54W', 'LENT BOOK', 'Somebody Else', { book: { editions: 3 } }),
  bookItem(BOOK_REF, 'THE DRIVE ENDING TALE', 'Lewis Carroll'),
];
const bookPlay = (ref, title, maker, days) => ({
  id: `drive-book-${ref}`, kind: 'book', ref, title, maker, picture: null, how: 'reader', whereLabel: 'THE READER', whereHref: `/read/${ref}`, addedBy: null, addedByName: '',
  roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: new Date(Date.now() - days * 86400000).toISOString(), stoppedAt: null, leftAtSeconds: null, lengthSeconds: null,
});

/** The reader at a book of its own: a context that serves the book and its searches from here, and reads it to its end. */
async function finishedBook(browser, who, { autoplay: on }) {
  const context = await newContext(browser, { autoplay: on, viewport: { width: 1280, height: 900 } });
  await context.addInitScript((plays) => localStorage.setItem('debaser.plays.mock.v1', plays), JSON.stringify([bookPlay('books:OL53W-pg53', 'HARPOON WHALING', 'Herman Melville', 3)]));
  const epub = miniEpub();
  const asked = [];
  await context.route(/\/api\/web\/book\/epub/, (route) => route.fulfill({ status: 200, contentType: 'application/epub+zip', body: epub }));
  await context.route(/\/api\/web\/book\/info/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: BOOK_FINDS[5] }) }));
  await context.route(/\/api\/web\/search/, (route) => {
    asked.push(new URL(route.request().url()).searchParams.get('q'));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: BOOK_FINDS, statuses: [], nextCursor: null }) });
  });
  const page = await newPage(context, who);
  await page.goto(`${BASE}/read/${BOOK_REF}`, { waitUntil: 'domcontentloaded' });
  const percent = () => page.locator('[data-reader-percent]').innerText().then((text) => Number.parseInt(text, 10)).catch(() => 0);
  await page.waitForSelector('[data-reader-percent]', { timeout: 180000 });
  await page.waitForFunction(() => document.querySelector('foliate-view') !== null, null, { timeout: 60000 });
  await sleep(2500);
  for (let turn = 0; turn < 150 && (await percent()) < 100; turn += 1) {
    await page.evaluate(() => document.querySelector('foliate-view')?.next());
    await sleep(250);
  }
  assert.equal(await percent(), 100, `${who}: the book reaches its last page`);
  return { context, page, asked };
}
const readerCards = (page) =>
  page.$$eval('[data-reader-up-next] [data-up-next-card]', (items) => items.map((item) => ({ job: item.getAttribute('data-up-next-card'), ref: item.getAttribute('data-up-next-ref'), format: item.getAttribute('data-up-next-format') })));

async function reader(browser) {
  console.log('READER');
  let { context, page, asked } = await finishedBook(browser, 'reader, left alone', { autoplay: true });
  await page.waitForSelector('[data-reader-up-next] [data-up-next="shown"]', { timeout: 30000 });
  const list = await readerCards(page);
  note(`asked ${JSON.stringify(asked)}; cards ${list.map((card) => `${card.job} ${card.ref}`).join('; ')}`);
  assert.equal(list.find((card) => card.job === 'carry')?.ref, 'books:OL51W-pg51', 'CARRY ON is the same author');
  assert.deepEqual(list.map((card) => card.format), list.map(() => 'book'), 'all books');
  const refs = list.map((card) => card.ref);
  for (const never of [BOOK_REF, 'books:OL53W-pg53', 'books:OL54W']) assert.ok(!refs.includes(never), `${never} is not offered`);
  assert.deepEqual(refs.filter((ref) => ref !== 'books:OL51W-pg51').sort(), ['books:OL52W-pg52', 'internet_archive:drive-scan'], 'the other two are the free ones');
  pass(`a finished book offers ${list.length} free books, CARRY ON by its author; the book itself, a recent read and a lent-only one are left out`);
  await page.waitForFunction(() => document.querySelector('[data-reader-up-next] [data-up-next-count]')?.getAttribute('data-up-next-count'), null, { timeout: 15000 });
  await page.screenshot({ path: join(SHOTS, '10-reader-counting.png') });
  await page.waitForURL(/\/read\/books:OL51W-pg51/, { timeout: 25000 });
  pass('AUTOPLAY on, left alone: the first card counted down and opened its book in the reader');
  // The book that opens is its own: the finished one's three books don't stand under it (7bebe1b7), and moving on to it
  // logs no page error (R1130-09: the old book's engine drew once more after its page had gone).
  await page.waitForSelector('[data-reader-percent]', { timeout: 180000 });
  await sleep(4000);
  assert.equal(await page.locator('[data-reader-up-next]').count(), 0, 'the next book starts with no cards under it');
  pass('the next book opens clean: nothing left over from the finished one');
  assert.deepEqual(pageErrors.filter((error) => error.startsWith('reader, left alone')), [], 'no page error moving on to the next book');
  pass('moving on to the next book logged no page error');
  await context.close();

  ({ context, page } = await finishedBook(browser, 'reader, a key', { autoplay: true }));
  await page.waitForFunction(() => document.querySelector('[data-reader-up-next] [data-up-next-count]')?.getAttribute('data-up-next-count'), null, { timeout: 30000 });
  await page.keyboard.press('Shift');
  await sleep(13000);
  assert.ok(page.url().includes(BOOK_REF), 'still on the finished book');
  assert.ok((await readerCards(page)).length > 0, 'the cards stay');
  pass('a key press stopped the countdown: nothing opened');
  await context.close();

  ({ context, page } = await finishedBook(browser, 'reader, off', { autoplay: false }));
  await page.waitForSelector('[data-reader-up-next] [data-up-next="shown"]', { timeout: 30000 });
  await sleep(13000);
  assert.ok(page.url().includes(BOOK_REF), 'AUTOPLAY off: nothing opened');
  await page.locator('[data-reader-up-next] [data-up-next-card="like"] [data-up-next-key]').click();
  await page.waitForURL((url) => /\/read\/(books:OL52W-pg52|internet_archive:drive-scan)/.test(url.href), { timeout: 25000 });
  pass('AUTOPLAY off: nothing opened by itself; OPEN on a card opened its book');
  await context.close();
}

/* --- autoplay goes on ----------------------------------------------------------------------------- */

const CORS = { 'Access-Control-Allow-Origin': '*' };
/**
 * Your room with an Internet Archive video on, as MEDIA files one (its embed; the room plays the item's own file through
 * the series route). `meta(n)` says how archive.org answers its n-th ask: `{ wait, status }`.
 */
async function archiveOn(browser, who, { clip = 'short', meta = () => ({ wait: 0, status: 200 }) } = {}) {
  const context = await newContext(browser, { autoplay: true });
  const asks = { count: 0 };
  await context.route(/\/api\/web\/series/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'THE DRIVE TAPE', episodes: [{ kind: 'file', title: 'THE DRIVE TAPE', seconds: null, url: `https://archive.org/download/drive-tape/${clip}.wav` }] }) }));
  await context.route(/^https:\/\/archive\.org\/download\/drive-tape\//, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: CORS, body: TONES[clip] }));
  await context.route(/^https:\/\/archive\.org\/metadata\/drive-tape/, async (route) => {
    asks.count += 1;
    const { wait, status } = meta(asks.count);
    if (wait > 0) await sleep(wait);
    await route.fulfill({ status, contentType: 'application/json', headers: CORS, body: status === 200 ? JSON.stringify({ metadata: { mediatype: 'movies', creator: 'THE DRIVE' } }) : '{}' }).catch(() => undefined);
  });
  const page = await newPage(context, who);
  await visit(page, '/files?kind=video');
  await pressRow(page, 'KESTREL LIVE', '[+] VIDEOS');
  await page.waitForFunction((room) => {
    const element = document.querySelector(`${room} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.5;
  }, ROOM, { timeout: 60000 });
  // The Archive's video is queued behind what is on, as another tab of yours would add it; NEXT moves the room on to it,
  // as it moved from one to the next in Luke's room.
  const other = await newPage(context, `${who}, adding`);
  await other.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
  await other.evaluate(() => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((one) => one.origin === 'music' && one.originalHostId === 'drive-user' && one.endedAt === null);
    const on = tables.queue.find((one) => one.id === room.currentEntryId);
    tables.queue.push({ ...on, id: 'drive-tape-row', position: on.position + 1, inQueue: true, playedAt: null, playIndex: null, mediaItemId: null, webRef: undefined, series: null, link: { url: 'https://archive.org/embed/drive-tape', kind: 'embed', title: 'THE DRIVE TAPE' } });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
  });
  await other.close();
  await sleep(1500);
  // NEXT only if the room has not moved on by itself (the key is greyed with nothing left to go to).
  const next = page.locator(`${ROOM} [data-bar-key="next"]`).first();
  const moved = await page.evaluate((room) => (document.querySelector(`${room} video[data-watch-video]`)?.getAttribute('src') ?? '').includes('drive-tape'), ROOM);
  if (!moved && (await next.isEnabled().catch(() => false))) await next.click({ timeout: 5000 }).catch(() => undefined);
  // It runs in the room's own player, and to its end.
  await page.waitForFunction((room) => (document.querySelector(`${room} video[data-watch-video]`)?.getAttribute('src') ?? '').includes('archive.org/download/drive-tape'), ROOM, { timeout: 60000 });
  await page.waitForSelector(`${ROOM} [data-up-next-place]`, { timeout: 90000 });
  return { context, page, asks, ended: Date.now() };
}
/** What plays once the first pick has been pressed by the countdown. */
async function playedNext(page, who, timeout = 60000) {
  await page.waitForFunction((room) => {
    const element = document.querySelector(`${room} video[data-watch-video]`);
    return element !== null && !element.paused && element.currentTime > 0.5 && !(element.getAttribute('src') ?? '').includes('drive-tape');
  }, ROOM, { timeout }).catch(() => {
    throw new Error(`${who}: nothing played after it`);
  });
  const room = await openRoomOf(page);
  return (await rowsOf(page)).find((row) => row.id === room.currentEntryId);
}

async function stall(browser) {
  console.log('AUTOPLAY GOES ON');
  let failed = [];
  const part = async (name, run) => {
    try {
      await run();
    } catch (failure) {
      failed.push(name);
      console.log(`  FAIL ${name}: ${failure.message.split('\n').slice(0, 14).join(' | ').slice(0, 900)}`);
      // What the room's player was doing, so a failure says where it stopped.
      for (const page of browser.contexts().flatMap((context) => context.pages())) {
        const state = await page.evaluate((room) => ({
          room: document.querySelector(room) !== null,
          blank: document.querySelector(`${room} [data-blank-key]`) !== null,
          upNext: document.querySelector(`${room} [data-up-next]`)?.getAttribute('data-up-next') ?? null,
          media: [...document.querySelectorAll('video, audio')].map((m) => ({ in: m.closest(room) !== null, src: String(m.currentSrc || m.getAttribute('src')).slice(-40), paused: m.paused, at: Math.round(m.currentTime), of: Math.round(m.duration), ended: m.ended, error: m.error?.code ?? null })),
          says: (document.querySelector(room)?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 240),
        }), ROOM).catch(() => null);
        console.log(`  FAIL   state: ${JSON.stringify(state)}`);
        await page.screenshot({ path: join(SHOTS, `fail-stall-${name}.png`) }).catch(() => undefined);
      }
      for (const context of browser.contexts()) await context.close();
    }
  };
  await part('slow', async () => {
    const { context, page, ended } = await archiveOn(browser, 'stall, 8 s', { meta: () => ({ wait: 8000, status: 200 }) });
    const list = await waitCards(page, 'stall, 8 s', 45000);
    note(`cards ${((Date.now() - ended) / 1000).toFixed(1)} s after the end`);
    const on = await playedNext(page, 'stall, 8 s');
    assert.equal(`file:${on.mediaItemId}`, list[0].ref, 'the first card plays by itself');
    pass('the Archive answering after 8 s: the cards still came and the first played by itself');
    await context.close();
  });
  await part('early', async () => {
    const { context, page, ended } = await archiveOn(browser, 'stall, asked early', { clip: 'mid', meta: () => ({ wait: 8000, status: 200 }) });
    await waitCards(page, 'stall, asked early', 45000);
    const took = (Date.now() - ended) / 1000;
    assert.ok(took < 4, `asked while it played: the cards are there as it ends (${took.toFixed(1)} s)`);
    pass(`a 16 s video, the Archive 8 s slow: asked while it played, cards ${took.toFixed(1)} s after the end`);
    await context.close();
  });
  await part('fails', async () => {
    const { context, page, asks } = await archiveOn(browser, 'stall, fails twice', { meta: (n) => ({ wait: 0, status: n <= 2 ? 500 : 200 }) });
    await waitCards(page, 'stall, fails twice', 60000);
    assert.ok(asks.count >= 3, `asked again (${asks.count} asks)`);
    pass(`two failed answers are not "nothing": asked again, ${asks.count} asks, cards`);
    await context.close();
  });
  await part('nothing', async () => {
    let up = false;
    const { context, page } = await archiveOn(browser, 'stall, never answers', { meta: () => ({ wait: 0, status: up ? 200 : 500 }) });
    await page.waitForSelector(`${ROOM} [data-up-next="nothing"]`, { timeout: 120000 }).catch(() => {
      throw new Error('stall, never answers: silence, no line');
    });
    const line = (await page.locator(`${ROOM} [data-up-next-nothing]`).textContent()).trim();
    assert.match(line, /COULD NOT READ/, 'it says why');
    await page.screenshot({ path: join(SHOTS, '8-nothing.png') });
    up = true;
    await page.locator(`${ROOM} [data-up-next-again]`).click();
    await waitCards(page, 'stall, looked again', 30000);
    pass(`never answering: "${line}" and [ LOOK AGAIN ], which finds them`);
    await context.close();
  });
  await part('next', async () => {
    const { context, page } = await archiveOn(browser, 'stall, first will not play');
    const list = await waitCards(page, 'stall, first will not play', 45000);
    const src = (ref) => VIDEOS.find((one) => `file:${one.id}` === ref).src.split('/').pop();
    BROKEN.add(src(list[0].ref));
    context.on('close', () => BROKEN.clear());
    // The second pick may be another site's video, which this drive does not let play: what is held is that the room is on it.
    const tube = /(?:youtube[\w.-]*\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/;
    const peer = /\/videos\/(?:embed|watch)\/([\w-]+)/;
    const refOf = (row) => {
      const url = row.link?.url ?? '';
      if (row.mediaItemId) return `file:${row.mediaItemId}`;
      if (row.webRef) return row.webRef;
      if (tube.test(url)) return `youtube:${tube.exec(url)[1]}`;
      return peer.test(url) ? `peertube:${peer.exec(url)[1]}` : url;
    };
    let onRef = '';
    for (let i = 0; i < 120 && onRef !== list[1].ref; i += 1) {
      await sleep(500);
      const room = await openRoomOf(page);
      const row = (await rowsOf(page)).find((one) => one.id === room.currentEntryId);
      onRef = row ? refOf(row) : '';
    }
    assert.equal(onRef, list[1].ref, 'the room moved on to the second card');
    assert.match(await page.locator(ROOM).textContent(), /WOULDN'T PLAY/, 'and says why');
    pass(`the first card (${list[0].ref}) would not play: the room moved to the second (${list[1].ref}) by itself`);
    await context.close();
  });
  assert.equal(failed.length, 0, `parts failed: ${failed.join(', ')}`);
}

(async () => {
  const host = await fileHost();
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const only = opt('--only', null);
  const steps = { own: ownRoom, ownsong: ownSongs, window: ownWindow, door: ownDoor, songs, live: liveRoom, never: neverEnds, auto: autoplay, stall, thumbs, learnt, reader };
  let failed = 0;
  for (const [name, step] of Object.entries(steps)) {
    if (only !== null && !only.split(',').includes(name)) continue;
    try {
      await step(browser);
    } catch (failure) {
      failed += 1;
      console.log(`  FAIL ${name}: ${failure.message.split('\n').slice(0, 6).join('\n')}`);
      for (const page of browser.contexts().flatMap((context) => context.pages())) {
        const state = await page.evaluate((room) => ({ upNext: [...document.querySelectorAll('[data-up-next]')].map((node) => `${node.getAttribute('data-up-next')}: ${node.textContent.replace(/\s+/g, ' ').slice(0, 160)}`), media: [...document.querySelectorAll(`${room} video`)].map((m) => ({ paused: m.paused, at: Math.round(m.currentTime), of: Math.round(m.duration), ended: m.ended })) }), ROOM).catch(() => null);
        console.log(`  FAIL   screen: ${JSON.stringify(state)}`);
      }
      for (const [index, page] of browser.contexts().flatMap((context) => context.pages()).entries()) await page.screenshot({ path: join(SHOTS, `fail-${name}-${index}.png`) }).catch(() => undefined);
      for (const context of browser.contexts()) await context.close();
    }
  }
  for (const error of pageErrors) note(`page error ${error}`);
  await browser.close();
  host.close();
  console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}: ${passed} checks held, ${failed} steps failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
