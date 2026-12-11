/*
 * LISTEN OFFLINE push 1, KEEP OFFLINE (SPEC-listen-offline.md, card R1205-23) in a real browser on a LOCAL dev server
 * running on MOCK data and mock sign-in. It touches no database and asks YouTube nothing: the account and its playlists
 * are seeded into that browser's own storage, DOWNLOAD's routes (`/api/web/download`, its jobs, its ticket) and the
 * songs' own addresses are answered by this script, and any request off this computer is cut. Not in `npm run checks`
 * (the rules of the keep are `check-listen-offline`).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-listen-offline.cjs        (starts a mock server, runs, stops it)
 *   node scripts/drive-listen-offline.cjs --base http://localhost:<port> [--headed] [--shots <folder>]
 *
 *   a. [ KEEP OFFLINE ] on a 3-song playlist (a YouTube song made by DOWNLOAD's job, an Archive track from its play
 *      address, a song of the site's own): all 3 kept one at a time, the job asked signed in, SONG ONLY; the key turns
 *      KEPT OFFLINE ✓;
 *   b. DOWNLOADS (Ctrl+J) shows KEPT OFFLINE: the playlist by name, its 3 songs and their sizes, "600 KB OF 2 GB"; the
 *      browser's answer to keeping the space is said only when it refused;
 *   c. the files are in the browser's own folder (OPFS keep/<account>/), read back in the page, each its size;
 *   d. the playlist changed (a song taken out, one added) is followed on the next visit: the one taken out is let go
 *      (its file gone), the one added is kept;
 *   e. a shrunk room (the test switch, mock only): keeping one more lets the one played longest ago go, and the key and
 *      the window say "1 SONG MADE ROOM: HARBOUR SONG"; a song yt-dlp can't fetch is NOT KEPT with its words;
 * Push 2, PLAYS EVERYWHERE (after e). A MEDIA Archive row's sound and a MEDIA YouTube row's VIDEO are put in the keep the
 * way the keep writes them (the browser's folder, then its index), named as KEEP on those rows names them. On mock a
 * playlist's PLAY reaches your room empty (older mock behaviour, drive-profile-playlists), so the bar is driven from
 * MEDIA's rows, which play in it directly:
 *   g. KEPT marks: on a playlist's song rows (the kept ones only) and on MEDIA's rows (the two kept, not the other);
 *      PLAY on the kept Archive row: it plays from the browser (a blob address, its time moving) with no request for its
 *      file or off this computer, and its playedAt is now;
 *   h. the connection drops mid-listen (the browser set offline while a row not kept streams its file): the bar lets it go
 *      and says "OFFLINE: NOTHING IN THIS QUEUE IS KEPT";
 *   i. with no connection: PLAY on the row not kept passes it over as it loads, and nothing plays; PLAY on the kept row
 *      plays it from the keep, and the bar says "OFFLINE: PLAYING WHAT IS KEPT (1 OF 1)";
 *   j. with no connection, PLAY on the kept YouTube row plays the kept video in the floating player's own <video>, not your
 *      room (which takes a row's video online, and can't be reached offline), no frame; pausing it there pauses it (the
 *      MEDIA window's no-preview rule reads that player).
 *   k. [ SIGN OUT ] in the ACCOUNT window stops the bar and the floating player, and the keep's blob addresses no longer read.
 *   l. the QUEUE window (R1206-22), your room's queue seeded into the mock's own store: KEPT on the kept song, the kept video
 *      and the YouTube entry kept as SONG ONLY, not on the two not kept; with no connection, the bar's NEXT passes over the
 *      YouTube entry not kept and plays the SONG ONLY one in the bar, from the keep, no frame (your room's `takeNext`).
 *   m. a playlist row (R1206-14): its name reads in full beside its keys at 1366 and 390; at 390 an open row with KEPT and
 *      MATCH fits, nothing sideways.
 * Push 4, OPENS WITH NO CONNECTION (after m):
 *   r. with no connection, any address opens the saved OFFLINE page: what is kept, grouped as DOWNLOADS groups it, plays from
 *      it (a song, then the next, then the video), nothing asked of anyone; the connection back while something plays: it
 *      goes on until [ OPEN THE SITE ]; back with nothing played: the site opens by itself; with a connection, every page
 *      is the site's own; signed out, it shows nothing of anyone's; at 390 nothing sideways.
 * Push 5, the asleep page's key (after r):
 *   s. SERVER off (its version unanswered): /asleep has [ PLAY WHAT YOU KEPT ] for someone who keeps something here, and only
 *      then (signed out: no key); it opens the OFFLINE page, which says DEBASER_OS IS ASLEEP and plays; SERVER back while it
 *      plays: DEBASER_OS IS AWAKE, and [ OPEN THE SITE ] opens the address asked for, never another site's.
 *   f. [ FREE SPACE ] asks first, then empties the folder (read back: no file left) and the window says nothing is kept.
 * Push 3, KEEP ON THIS PC (after f). No drive can press the browser's own picker, so it hands over a folder made in the
 * browser's own storage (a real folder handle), with a file of the person's own in it; the real picker is tried by hand.
 *   n. [ KEEP ON THIS PC ]: what is kept, and then a playlist as it is kept, are plain files in the folder by their names,
 *      the .m3u8 beside them; the person's own file of the same name is untouched; a song that makes room in the browser
 *      stays, ON THIS PC, and plays from the folder;
 *   o. the browser's space cleared (index, files and folder handle all gone): pressing it again on the same folder reads
 *      everything back, the list too, and copies back into the browser what its room holds;
 *   p. the browser asking again: [ OPEN IT AGAIN ]; until pressed, what is only there is not marked KEPT; FREE SPACE keeps
 *      what is in the folder; [ STOP ] forgets it, every file staying; a browser that can't (Firefox) says so;
 *   q. what the person removed never comes back by itself: removed with the folder in use, while the browser asks again,
 *      or after [ STOP ], and the folder picked again; kept again, it is back, as the file it had.
 * Pictures at 1366 in the shots folder.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SHOTS = opt('--shots', join('Temp', 'browse', 'listen-offline'));
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const OWNER = { id: 'keep-owner', name: 'KEEP OWNER' };
const KB = 1024;
const YT = 'harbourSng1';
const YT_BAD = 'privateVid1';
/** Each file's bytes, by the address or job it is fetched from. */
const SIZES = { [YT]: 300 * KB, ia: 200 * KB, walk: 100 * KB, tide: 150 * KB, more: 250 * KB, shelf: 300 * KB };
/** Push 2's MEDIA rows (app/lib/web/mock-web-repository.ts): an Archive recording kept, one not, a YouTube video kept. */
const IA_KEPT = 'principlesofscientificmanagement_2610_librivox';
const IA_NOT = 'burningofrome_2610_librivox';
const YT_KEPT = 'H5TGt-susIY';
const AUDIO_BYTES = 120 * KB;
const VIDEO_BYTES = 50 * KB;
/** A YouTube video kept as SONG ONLY (step l), its own length so it is known by it. */
const YT_SONG = 'songOnly_01';
const SONG_BYTES = 80 * KB;
/** WAV at 8000 bytes a second (8-bit mono): a file of `size` bytes really plays, for (size - 44) / 8000 seconds. */
function wav(size) {
  const bytes = Buffer.alloc(size, 128);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(size - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24);
  bytes.writeUInt32LE(8000, 28);
  bytes.writeUInt16LE(1, 32);
  bytes.writeUInt16LE(8, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(size - 44, 40);
  return bytes;
}
const secondsOf = (size) => (size - 44) / 8000;

function seed({ owner, yt, ytBad }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = new Date(Date.now() - 3600000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    const user = { id: owner.id, email: `${owner.id}@debaser.site`, displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: owner.id, bannedIds: [] }));
  }
  const profile = { userId: owner.id, displayName: owner.name, bio: '', visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true }, tags: [], comments: [], updatedAt: at, privacySeen: true };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile } }));
  if (window.localStorage.getItem('debaser.audio.library.v1') !== null) return;
  const origin = window.location.origin;
  const three = [
    { trackId: `youtube:${yt}`, addedAt: at, link: { url: `https://www.youtube.com/watch?v=${yt}`, kind: 'youtube', title: 'Harbour Song' } },
    { trackId: 'web:internet_archive:oldtunes:2', addedAt: at, link: { url: '/api/web/audio/internet_archive/oldtunes/2', kind: 'audio', title: 'Old Tune' } },
    { trackId: 'song:long-walk', addedAt: at, link: { url: `${origin}/drive-audio/walk.wav`, kind: 'audio', title: 'Long Walk' } },
  ];
  const one = [
    { trackId: 'song:one-more', addedAt: at, link: { url: `${origin}/drive-audio/more.wav`, kind: 'audio', title: 'One More' } },
    { trackId: `youtube:${ytBad}`, addedAt: at, link: { url: `https://www.youtube.com/watch?v=${ytBad}`, kind: 'youtube', title: 'Private One' } },
  ];
  const lists = [
    { id: `${owner.id}:KEEP-THREE`, ownerId: owner.id, name: 'Keep Three', createdAt: at, items: three },
    { id: `${owner.id}:KEEP-ONE`, ownerId: owner.id, name: 'Keep One', createdAt: at, items: one },
  ];
  window.localStorage.setItem('debaser.audio.library.v1', JSON.stringify({ [owner.id]: { likes: [], playlists: lists } }));
}

const asks = [];
const jobPolls = {};
let offSite = 0;
/** What was asked of other computers (all cut): its kind and address, so a step can say which. */
const offAsks = [];

async function open(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    offSite += 1;
    offAsks.push({ kind: route.request().resourceType(), url: route.request().url() });
    return route.abort();
  });
  // The songs' own addresses (the Archive track's play address, the site's songs): answered here with bytes of a known size.
  await context.route((url) => url.pathname.startsWith('/api/web/audio/') || url.pathname.startsWith('/drive-audio/'), (route) => {
    const path = new URL(route.request().url()).pathname;
    if (/^\/api\/web\/audio\/[a-z_]+\/[^/]+$/.test(path)) {
      asks.push(`LIST ${path}`);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'A Mock Recording', creator: 'Mock Creator', files: [{ title: '', seconds: 25 }] }) });
    }
    const name = path.startsWith('/api/web/audio/') ? 'ia' : path.replace('/drive-audio/', '').replace('.wav', '');
    asks.push(`GET ${path}`);
    return route.fulfill({ status: 200, contentType: 'audio/wav', body: wav(SIZES[name] ?? 1000) });
  });
  // DOWNLOAD's own routes: the ask makes a job, the job is asked how far it is, the ticket is fetched by the page.
  await context.route((url) => url.pathname === '/api/web/download' || url.pathname === '/api/web/download/jobs', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/web/download/jobs') {
      const job = url.searchParams.get('job') ?? '';
      jobPolls[job] = (jobPolls[job] ?? 0) + 1;
      if (jobPolls[job] < 2) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'working', words: 'FETCHING FROM YOUTUBE', percent: 40 }) });
      if (job === `job-${YT_BAD}`) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'failed', words: 'YOUTUBE SAYS THIS VIDEO IS PRIVATE.' }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'ready', ticket: `ticket-${job}`, name: 'Harbour Song.m4a' }) });
    }
    if (request.method() === 'POST') {
      const body = JSON.parse(request.postData() ?? '{}');
      asks.push(`POST ${request.headers()['x-debaser-mock-user'] ?? 'nobody'} ${body.platform} ${body.externalId} ${body.choice}`);
      return route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job: `job-${body.externalId}` }) });
    }
    const ticket = url.searchParams.get('ticket') ?? '';
    asks.push(`TICKET ${ticket}`);
    return route.fulfill({ status: 200, headers: { 'content-type': 'audio/mp4', 'content-disposition': 'attachment; filename="Harbour Song.m4a"' }, body: Buffer.alloc(SIZES[YT], 2) });
  });
  await context.addInitScript(seed, { owner: OWNER, yt: YT, ytBad: YT_BAD });
  // The music bar's <audio> is made in script and not put in the page: every media element asked to play is noted.
  await context.addInitScript(() => {
    const seen = new Set();
    window.__driveMedia = seen;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function notedPlay(...rest) {
      seen.add(this);
      return play.apply(this, rest);
    };
  });
  // KEEP ON THIS PC: the picker answered with a folder in the browser's own storage; the permission as the drive says.
  await context.addInitScript(() => {
    if (sessionStorage.getItem('drive.noPicker') !== null) {
      delete window.showDirectoryPicker;
      delete Window.prototype.showDirectoryPicker;
      return;
    }
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(sessionStorage.getItem('drive.folder') ?? 'My Music', { create: true });
    FileSystemHandle.prototype.queryPermission = async () => (sessionStorage.getItem('drive.asks') === null ? 'granted' : 'prompt');
    FileSystemHandle.prototype.requestPermission = async () => {
      sessionStorage.removeItem('drive.asks');
      return 'granted';
    };
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.setDefaultNavigationTimeout(180000);
  return { context, page };
}

async function profile(page) {
  await page.goto(`${BASE}/profile/${OWNER.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((name) => document.body.innerText.includes(name), OWNER.name, { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await page.locator('[data-playlist="Keep Three"] [data-playlist-keep]').waitFor({ timeout: 60000 });
  await sleep(800);
}

/** What the browser's own folder of the keep holds for this account, read in the page: [name, bytes] each. */
const folder = (page) =>
  page.evaluate(async (account) => {
    try {
      const keep = await (await navigator.storage.getDirectory()).getDirectoryHandle('keep');
      const dir = await keep.getDirectoryHandle(account);
      const out = [];
      for await (const [name, handle] of dir.entries()) out.push([name, (await handle.getFile()).size]);
      return out;
    } catch {
      return [];
    }
  }, OWNER.id);

const sizesOf = async (page) => (await folder(page)).map(([, bytes]) => bytes).sort((a, b) => a - b);
const keptRows = (page, group) => page.locator(`[data-kept-group="${group}"] [data-kept-thing]`);

/** The bar's own player and the floating one, as the page has them: each element's address, time, length and whether it plays. */
const players = (page) =>
  page.evaluate(() =>
    [...new Set([...document.querySelectorAll('audio, video'), ...(window.__driveMedia ?? [])])].map((one) => ({ tag: one.tagName.toLowerCase(), src: one.currentSrc || one.getAttribute('src') || '', time: one.currentTime, length: one.duration, paused: one.paused })),
  );
/** Waits for an element of that kind playing from the keep (a blob address) whose time has moved past a second. */
async function playingFromKeep(page, tag, what) {
  for (let tries = 0; tries < 60; tries += 1) {
    const found = (await players(page)).find((one) => one.tag === tag && one.src.startsWith('blob:') && !one.paused && one.time > 1);
    if (found !== undefined) return found;
    await sleep(500);
  }
  await page.screenshot({ path: join(SHOTS, 'failed-1366.png') }).catch(() => undefined);
  const said = await page.locator('[data-playlist-said], [role="status"]').allTextContents().catch(() => []);
  throw new Error(`${what}: nothing played from the keep (${JSON.stringify(await players(page))}; said: ${JSON.stringify(said).slice(0, 600)})`);
}
const bodyText = (page) => page.evaluate(() => document.body.innerText);
/** PLAY on a playlist row; a second press when it asks to replace what is waiting. */
async function playList(page, name) {
  const key = page.locator(`[data-playlist="${name}"] [data-playlist-play]`);
  await key.click();
  await sleep(300);
  if (/REPLACE/.test((await key.textContent()) ?? '')) await key.click();
}
/** The kept-thing index as the browser holds it (idb-keyval's store), read raw. */
const rawIndex = (page) =>
  page.evaluate(
    (account) =>
      new Promise((resolve) => {
        const open = indexedDB.open('debaser.keep.v1');
        open.onsuccess = () => {
          const read = open.result.transaction('index', 'readonly').objectStore('index').get(account);
          read.onsuccess = () => resolve(read.result ?? []);
          read.onerror = () => resolve([]);
        };
        open.onerror = () => resolve([]);
      }),
    OWNER.id,
  );

/** Writes a file into the keep and its entry into the index, as the keep does (file first, then the index). */
async function putInKeep(page, { thingId, form, title, url, bytes, file }) {
  await page.evaluate(
    async ({ owner, thingId, form, title, url, bytes, file }) => {
      const at = new Date(Date.now() - 1800000).toISOString();
      const body = new Uint8Array(bytes).fill(128);
      const view = new DataView(body.buffer);
      const text = (where, words) => [...words].forEach((c, i) => view.setUint8(where + i, c.charCodeAt(0)));
      text(0, 'RIFF'); view.setUint32(4, bytes - 8, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
      view.setUint16(22, 1, true); view.setUint32(24, 8000, true); view.setUint32(28, 8000, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
      text(36, 'data'); view.setUint32(40, bytes - 44, true);
      const folder = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('keep', { create: true })).getDirectoryHandle(owner, { create: true });
      const writer = await (await folder.getFileHandle(file, { create: true })).createWritable();
      await writer.write(body);
      await writer.close();
      await new Promise((resolve, reject) => {
        const open = indexedDB.open('debaser.keep.v1');
        open.onsuccess = () => {
          const store = open.result.transaction('index', 'readwrite').objectStore('index');
          const read = store.get(owner);
          read.onsuccess = () => {
            const entry = { key: `${owner}|${form}|${thingId}`, accountId: owner, thingId, form, title, url, bytes, keptAt: at, playedAt: at, lists: [], own: true, file };
            const put = store.put([...(read.result ?? []), entry], owner);
            put.onsuccess = resolve;
            put.onerror = reject;
          };
        };
        open.onerror = reject;
      });
    },
    { owner: OWNER.id, thingId, form, title, url, bytes, file },
  );
}

/** A MEDIA row by its item id, scrolled to (the stream adds screens as it scrolls). */
async function mediaRow(page, itemId) {
  const row = page.locator(`li[data-view]:has(p#web-row-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')})`).first();
  for (let tries = 0; tries < 12 && (await row.count()) === 0; tries += 1) {
    await page.evaluate(() => {
      const pane = document.querySelector('main [data-scroll-pane="page"]') ?? document.scrollingElement;
      pane.scrollTop = pane.scrollHeight;
    });
    await sleep(1200);
  }
  assert.ok((await row.count()) > 0, `the MEDIA row ${itemId} is on the page`);
  await row.scrollIntoViewIfNeeded();
  return row;
}
const playRow = (row) => row.getByRole('button', { name: /^Play / }).first().click();

async function playsEverywhere(page, context) {
  // The playlist for the marks, and what MEDIA's rows keep, written as the keep writes them.
  await page.evaluate(({ owner }) => {
    const at = new Date(Date.now() - 1800000).toISOString();
    const origin = window.location.origin;
    const all = JSON.parse(window.localStorage.getItem('debaser.audio.library.v1'));
    all[owner].playlists.push({ id: `${owner}:KEEP-MIXED`, ownerId: owner, name: 'Keep Mixed', createdAt: at, items: [
      { trackId: 'song:long-walk', addedAt: at, link: { url: `${origin}/drive-audio/walk.wav`, kind: 'audio', title: 'Long Walk' } },
      { trackId: 'song:tide', addedAt: at, link: { url: `${origin}/drive-audio/tide.wav`, kind: 'audio', title: 'Tide Song' }, from: { title: 'Tide Song', artist: 'The Shore' }, fit: { score: 88, reasons: ['THE SAME LENGTH'] }, alts: [{ id: 'altVideo_01', title: 'Tide Song (live)', channel: 'The Shore', source: 'youtube', score: 71, reasons: ['LIVE'] }] },
      { trackId: 'web:internet_archive:oldtunes:2', addedAt: at, link: { url: '/api/web/audio/internet_archive/oldtunes/2', kind: 'audio', title: 'Old Tune' } },
    ] });
    window.localStorage.setItem('debaser.audio.library.v1', JSON.stringify(all));
  }, { owner: OWNER.id });
  await putInKeep(page, { thingId: `internet_archive:${IA_KEPT}`, form: 'audio', title: 'A Mock Recording', url: `https://archive.org/details/${IA_KEPT}`, bytes: AUDIO_BYTES, file: 'drive-kept-sound.wav' });
  await putInKeep(page, { thingId: `youtube:${YT_KEPT}`, form: 'video', title: 'A Mock Video', url: `https://youtu.be/${YT_KEPT}`, bytes: VIDEO_BYTES, file: 'drive-kept-video.wav' });
  await profile(page);

  // g. KEPT marks: a playlist's songs, then MEDIA's rows.
  const mixed = page.locator('[data-playlist="Keep Mixed"]');
  await mixed.locator('[data-playlist-open]').click();
  await mixed.locator('[data-playlist-item]').nth(2).waitFor({ timeout: 15000 });
  const marks = await mixed.locator('[data-playlist-item]').evaluateAll((rows) => rows.map((row) => row.querySelector('[data-kept-mark]') !== null));
  assert.deepEqual(marks, [false, true, true], 'KEPT on Tide Song and Old Tune, not on Long Walk (let go in d)');
  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-more-keys]', { timeout: 180000 });
  await sleep(1500);
  const kept = await mediaRow(page, `internet_archive:${IA_KEPT}`);
  const notKept = await mediaRow(page, `internet_archive:${IA_NOT}`);
  const video = await mediaRow(page, `youtube:${YT_KEPT}`);
  await page.waitForFunction(() => document.querySelectorAll('[data-kept-mark]').length >= 2, null, { timeout: 15000 });
  assert.deepEqual([await kept.locator('[data-kept-mark]').count(), await notKept.locator('[data-kept-mark]').count(), await video.locator('[data-kept-mark]').count()], [1, 0, 1], 'KEPT on the kept recording and the kept video, not on the other');
  const fileOf = (id) => `GET /api/web/audio/internet_archive/${id}/0`;
  const offBefore = offAsks.length;
  const startedAt = Date.now();
  await kept.scrollIntoViewIfNeeded();
  await playRow(kept);
  const one = await playingFromKeep(page, 'audio', 'g. the kept recording');
  assert.ok(Math.abs(one.length - secondsOf(AUDIO_BYTES)) < 0.5, `the kept file is the one playing (${one.length} s)`);
  assert.ok(!asks.includes(fileOf(IA_KEPT)), `its file was not asked for (${JSON.stringify(asks.slice(-4))})`);
  // MEDIA's other rows may still be loading their pictures: anything else asked of another computer is the play's.
  const offNow = offAsks.slice(offBefore).filter((one) => one.kind !== 'image');
  assert.deepEqual(offNow, [], 'and nothing off this computer but pictures of other rows');
  let played = null;
  for (let tries = 0; tries < 20 && !(played !== null && Date.parse(played) >= startedAt - 1000); tries += 1) {
    played = (await rawIndex(page)).find((entry) => entry.thingId === `internet_archive:${IA_KEPT}`)?.playedAt ?? null;
    if (!(played !== null && Date.parse(played) >= startedAt - 1000)) await sleep(500);
  }
  assert.ok(played !== null && Date.parse(played) >= startedAt - 1000, `its playedAt is now (${played})`);
  await page.screenshot({ path: join(SHOTS, 'plays-from-keep-1366.png') });
  pass('g. KEPT marks on a playlist\'s kept songs and MEDIA\'s kept rows only; PLAY on the kept recording: it plays from the browser (a blob address, its time moving), its file not asked for, nothing off this computer but pictures, its playedAt now');

  // h. The connection drops mid-listen.
  await notKept.scrollIntoViewIfNeeded();
  await playRow(notKept);
  let streaming;
  for (let tries = 0; tries < 60 && streaming === undefined; tries += 1) {
    streaming = (await players(page)).find((one) => one.tag === 'audio' && one.src.includes(`/api/web/audio/internet_archive/${IA_NOT}/0`) && !one.paused && one.time > 0.5);
    if (streaming === undefined) await sleep(500);
  }
  assert.ok(streaming !== undefined, `the row not kept streams its file online (${JSON.stringify(await players(page))})`);
  await context.setOffline(true);
  await page.waitForFunction(() => navigator.onLine === false, null, { timeout: 5000 });
  await page.waitForFunction(() => document.body.innerText.includes('OFFLINE: NOTHING IN THIS QUEUE IS KEPT'), null, { timeout: 10000 });
  await sleep(1500);
  assert.ok((await players(page)).every((one) => one.paused || one.src === '' || one.src.startsWith('blob:')), `the stream is let go (${JSON.stringify(await players(page))})`);
  pass('h. the connection dropped mid-listen: the stream not kept is let go, and the bar says "OFFLINE: NOTHING IN THIS QUEUE IS KEPT"');

  // i. No connection: passed over as it loads; the kept one plays.
  await playRow(notKept);
  await sleep(2500);
  assert.ok((await players(page)).every((one) => one.paused || !(one.time > 0.3) || one.src === ''), `passed over: nothing plays (${JSON.stringify(await players(page))})`);
  assert.ok((await bodyText(page)).includes('OFFLINE: NOTHING IN THIS QUEUE IS KEPT'), 'and the bar says so');
  await kept.scrollIntoViewIfNeeded();
  await playRow(kept);
  const again = await playingFromKeep(page, 'audio', 'i. the kept recording, offline');
  assert.ok(Math.abs(again.length - secondsOf(AUDIO_BYTES)) < 0.5, `the kept one plays (${again.length} s)`);
  await page.waitForFunction(() => document.body.innerText.includes('OFFLINE: PLAYING WHAT IS KEPT (1 OF 1)'), null, { timeout: 10000 });
  await page.screenshot({ path: join(SHOTS, 'offline-playing-kept-1366.png') });
  pass('i. offline: the row not kept is passed over as it loads (nothing plays); the kept one plays from the keep, "OFFLINE: PLAYING WHAT IS KEPT (1 OF 1)"');

  // j. No connection: the kept video in the floating player's own <video>. (Online a row's video goes to your room, Luke's
  // 2026-11-16 rule, and plays in the platform's own player there.)
  await video.scrollIntoViewIfNeeded();
  await playRow(video);
  const film = await playingFromKeep(page, 'video', 'j. the kept video, offline');
  assert.ok(Math.abs(film.length - secondsOf(VIDEO_BYTES)) < 0.5, `the kept video's file (${film.length} s)`);
  assert.equal(await page.locator('iframe[src*="youtube"]').count(), 0, 'no YouTube frame');
  // media-window's no-preview rule reads the floating player (an entry on, its clock not paused): the kept copy is that
  // player's own <video>, and pausing it says paused (the clock itself: check-listen-offline).
  const screen = () => page.evaluate(() => { const one = document.querySelector('[data-floating-player] video'); return one === null ? null : { src: one.currentSrc, paused: one.paused }; });
  const onScreen = await screen();
  assert.ok(onScreen !== null && onScreen.src === film.src && !onScreen.paused, `the kept video is the floating player's own <video>, playing (${JSON.stringify(onScreen)})`);
  await page.evaluate(() => document.querySelector('[data-floating-player] video').pause());
  await page.waitForFunction(() => document.querySelector('[data-floating-player] video')?.paused === true, null, { timeout: 5000 });
  await page.evaluate(() => document.querySelector('[data-floating-player] video').play());
  await page.waitForFunction(() => document.querySelector('[data-floating-player] video')?.paused === false, null, { timeout: 5000 });
  await page.screenshot({ path: join(SHOTS, 'offline-kept-video-1366.png') });
  pass('j. offline: PLAY on the kept YouTube row plays the kept video in the floating player\'s own <video> (paused and played again there), not your room, no YouTube frame');
  await context.setOffline(false);
  await sleep(1500);

  // k. Signing out lets the keep's addresses go: the bar and the floating player stop, and the addresses no longer read.
  await kept.scrollIntoViewIfNeeded();
  await playRow(kept);
  const mine = await playingFromKeep(page, 'audio', 'k. the kept recording, before signing out');
  const addresses = [mine.src, film.src];
  // [ SIGN OUT ] in the ACCOUNT window (a sign-out in another tab leaves this tab's account as it is: AuthProvider.tsx).
  await page.click('[data-dock-key][aria-label^="ACCOUNT"]');
  await page.locator('[data-account-window-sign-out]').waitFor({ timeout: 30000 });
  await page.click('[data-account-window-sign-out]');
  await page.waitForFunction(() => JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1') ?? '{}').sessionUserId === null, null, { timeout: 15000 });
  await sleep(2500);
  const after = await players(page);
  assert.ok(after.every((one) => one.paused || !one.src.startsWith('blob:')), `signed out: nothing plays from the keep (${JSON.stringify(after)})`);
  assert.equal(await page.locator('[data-floating-player] video[src^="blob:"]').count(), 0, 'the floating player holds no kept video');
  const read = await page.evaluate((list) => Promise.all(list.map((one) => fetch(one).then(() => 'read', () => 'gone'))), addresses);
  assert.deepEqual(read, ['gone', 'gone'], `the recording's and the video's addresses are let go (${JSON.stringify(read)})`);
  await page.evaluate((owner) => {
    const key = 'debaser.auth.mock.v1';
    window.localStorage.setItem(key, JSON.stringify({ ...JSON.parse(window.localStorage.getItem(key)), sessionUserId: owner }));
  }, OWNER.id);
  pass('k. signing out lets the keep go: the bar and the floating player stop, the recording\'s and the video\'s blob addresses no longer read');
}

const fillQueue = (page, rows) =>
  page.evaluate(({ owner, rows }) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.watch.v1'));
    const room = all.rooms.find((one) => one.origin === 'music' && one.originalHostId === owner);
    const at = new Date().toISOString();
    all.queue = all.queue.filter((entry) => entry.roomId !== room.id);
    all.rooms = all.rooms.map((one) => (one.id === room.id ? { ...one, currentEntryId: null, isPlaying: false } : one));
    rows.forEach((link, position) => all.queue.push({ id: crypto.randomUUID(), roomId: room.id, position, inQueue: true, mediaItemId: null, link, series: null, addedBy: owner, addedAt: at, playedAt: null, playIndex: null }));
    window.localStorage.setItem('debaser.watch.v1', JSON.stringify(all));
  }, { owner: OWNER.id, rows });

/** The site's song plays in the bar (PLAY repeats it, a second press ends the repeat): what comes next is the queue. */
async function shelfSongPlays(page) {
  await page.waitForFunction(() => document.querySelector('button[aria-label="Next track"]')?.disabled === false, null, { timeout: 15000 });
  const key = page.locator('button[aria-label="Next track"]').locator('xpath=preceding-sibling::span[1]//button');
  await key.click();
  await page.waitForFunction(() => [...document.querySelectorAll('audio'), ...(window.__driveMedia ?? [])].some((one) => /shelf/.test(one.currentSrc) && !one.paused && one.currentTime > 1), null, { timeout: 15000 });
  await key.click();
  assert.equal(((await key.textContent()) ?? '').replace(/[^A-Za-z]/g, ''), 'Playing', 'the bar plays, not repeating');
}

/** l. The QUEUE window's KEPT marks, and your room's queue playing the keep with no connection (takeNext). */
async function queueWindow(page, context) {
  await profile(page);
  await putInKeep(page, { thingId: `youtube:${YT_SONG}`, form: 'audio', title: 'Song Only', url: `https://www.youtube.com/watch?v=${YT_SONG}`, bytes: SONG_BYTES, file: 'drive-kept-song-only.wav' });
  await page.waitForFunction((owner) => (JSON.parse(window.localStorage.getItem('debaser.watch.v1') ?? '{}').rooms ?? []).some((room) => room.origin === 'music' && room.originalHostId === owner), OWNER.id, { timeout: 30000 });
  await fillQueue(page, [
    { url: 'https://www.youtube.com/watch?v=notKeptVid1', kind: 'youtube', title: 'A Video Not Kept' },
    { url: `https://www.youtube.com/watch?v=${YT_SONG}`, kind: 'youtube', title: 'Song Only' },
    { url: `/api/web/audio/internet_archive/${IA_KEPT}/0`, kind: 'audio', title: 'A Kept Recording' },
    { url: `/api/web/audio/internet_archive/${IA_NOT}/0`, kind: 'audio', title: 'A Recording Not Kept' },
    { url: `https://www.youtube.com/watch?v=${YT_KEPT}`, kind: 'youtube', title: 'A Kept Video' },
  ]);
  // The bar's keys rest while the site's shelf is empty (the mock's is): one song on it, as the site has.
  await page.evaluate(() => window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [{ id: 'shelf-song', title: 'SHELF SONG', credit: 'THE DRIVE', kind: 'TEST', src: `${window.location.origin}/drive-audio/shelf.wav`, length: '0:10', tags: [], folderPath: null, shelf: 'bucket' }] })));
  await page.goto(`${BASE}/forum?queues=1`, { waitUntil: 'domcontentloaded' });
  const rows = page.locator('[data-dock-window="queue"] [data-watch-queue] [data-queue-state]');
  await rows.nth(4).waitFor({ timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-dock-window="queue"] [data-kept-mark]') !== null, null, { timeout: 15000 }).catch(() => undefined);
  await sleep(800);
  await page.screenshot({ path: join(SHOTS, 'queue-kept-marks-1366.png') });
  const marks = await rows.evaluateAll((all) => all.map((row) => row.querySelector('[data-kept-mark]') !== null));
  assert.deepEqual(marks, [false, true, true, false, true], `l. KEPT on the SONG ONLY video, the kept recording and the kept video only (${JSON.stringify(marks)})`);
  const cut = await rows.evaluateAll((all) => all.map((row) => [...row.children].every((one) => one.getBoundingClientRect().right <= row.getBoundingClientRect().right + 1)));
  assert.ok(cut.every(Boolean), 'and no row runs out of the window');
  await shelfSongPlays(page);
  await context.setOffline(true);
  const song = await playingFromKeep(page, 'audio', 'l. the queue, offline');
  assert.ok(Math.abs(song.length - secondsOf(SONG_BYTES)) < 0.5, `the SONG ONLY video plays in the bar (${song.length} s)`);
  assert.equal(await page.locator('iframe[src*="youtube"]').count(), 0, 'no YouTube frame');
  const on = await page.evaluate((owner) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.watch.v1'));
    const room = all.rooms.find((one) => one.origin === 'music' && one.originalHostId === owner);
    return all.queue.find((entry) => entry.id === room.currentEntryId)?.link?.title ?? null;
  }, OWNER.id);
  assert.equal(on, 'Song Only', 'and it is what your room has on: the video not kept was passed over');
  await context.setOffline(false);
  await sleep(1000);
  await fillQueue(page, []);
  pass('l. the QUEUE window: KEPT on the kept song, the kept video and the SONG ONLY one, on nothing else; the connection dropped under a song, the bar passes over the video not kept and plays the SONG ONLY one from the keep, no frame');
}

/** m. A playlist row (R1206-14): its name reads in full beside its keys; at 390 an open one with KEPT and MATCH fits. */
async function playlistRow(page) {
  await profile(page);
  const uncut = () =>
    page.evaluate(() => [...document.querySelectorAll('[data-playlist] [data-playlist-open]')].map((one) => ({ name: one.textContent.trim(), cut: one.scrollWidth > one.clientWidth + 1, width: Math.round(one.getBoundingClientRect().width) })));
  const wide = await uncut();
  assert.ok(wide.length >= 3 && wide.every((one) => !one.cut), `m. every playlist's name in full at 1366 (${JSON.stringify(wide)})`);
  await page.screenshot({ path: join(SHOTS, 'playlist-names-1366.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await profile(page);
  const mixed = page.locator('[data-playlist="Keep Mixed"]');
  await mixed.locator('[data-playlist-open]').click();
  const tide = mixed.locator('[data-playlist-item]').nth(1);
  await tide.locator('[data-kept-mark]').waitFor({ timeout: 15000 });
  await tide.locator('[data-playlist-match]').waitFor({ timeout: 15000 });
  await mixed.scrollIntoViewIfNeeded();
  await sleep(500);
  const narrow = await uncut();
  const look = await page.evaluate(() => {
    const row = document.querySelectorAll('[data-playlist="Keep Mixed"] [data-playlist-item]')[1];
    const name = row.querySelector('[data-playlist-item-name]') ?? row.querySelector('span');
    return { page: document.documentElement.scrollWidth, row: Math.round(row.getBoundingClientRect().right), name: Math.round(name.getBoundingClientRect().width), nameCut: name.scrollWidth > name.clientWidth + 1, words: row.innerText.replace(/\s+/g, ' ') };
  });
  await page.screenshot({ path: join(SHOTS, 'playlist-row-390.png') });
  assert.ok(look.name >= 120 && !look.nameCut, `m. at 390 the song's name is there to read (${JSON.stringify(look)})`);
  assert.equal(look.page, 390, `m. at 390 nothing scrolls sideways (${JSON.stringify(look)})`);
  assert.ok(narrow.every((one) => !one.cut), `m. every playlist's name in full at 390 (${JSON.stringify(narrow)})`);
  await page.setViewportSize({ width: 1366, height: 900 });
  pass(`m. a playlist's name reads in full beside its keys at 1366 (${wide.map((one) => one.width).join(', ')} px) and 390 (${narrow.map((one) => one.width).join(', ')} px); at 390 an open row, KEPT and MATCH, page 390 wide: ${JSON.stringify(look)}`);
}

/** Asks the page until it answers with something (an asynchronous ask: waitForFunction takes its promise for a yes). */
async function until(page, ask, ms, what) {
  let last;
  for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) {
    last = await page.evaluate(ask).catch((failure) => ({ no: failure.message }));
    if (last.yes !== undefined) return last.yes;
  }
  throw new Error(`${what} (${JSON.stringify(last)})`);
}

/** r. The OFFLINE page (push 4). Real navigations, through the site's own worker. */
async function opensOffline(page, context) {
  await page.setViewportSize({ width: 1366, height: 900 });
  await profile(page);
  // Saved when the first thing was kept (step a): the page, the account, the site's lettering.
  const saved = await until(
    page,
    async () => {
      const ready = await navigator.serviceWorker.getRegistration('/');
      if (!(await caches.has('debaser-offline-v1'))) return { no: 'no store', worker: ready?.active?.state };
      const store = await caches.open('debaser-offline-v1');
      const whose = await store.match('/offline/whose');
      const names = (await store.keys()).map((one) => new URL(one.url).pathname).sort();
      return ready?.active && whose && names.length === 3 ? { yes: [await whose.text(), names] } : { no: names, worker: ready?.active?.state };
    },
    60000,
    'r. the OFFLINE page saved',
  );
  assert.deepEqual(saved, [OWNER.id, ['/offline', '/offline/face', '/offline/whose']], 'r. only the page, whose keep it shows and the lettering are saved');
  // With a connection: the site's own page, through the same worker.
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller !== null), true, 'r. the worker is in charge of the page');
  for (const path of ['/media', '/offline-not-a-page']) {
    const answer = await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('[data-offline-page]').count(), 0, `r. with a connection, ${path} is the site's own (${answer.status()})`);
  }

  // Not while a page is still fetching its own code (the backdrop's worker): that is another thing's test.
  const cutOff = async () => {
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => undefined);
    await sleep(1000);
    await context.setOffline(true);
  };
  await cutOff();
  const cut = async (path) => {
    await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('html[data-offline-ready] [data-offline-page]').waitFor({ timeout: 15000 });
    await sleep(600);
  };
  await cut('/media?q=anything');
  assert.equal((await page.locator('#title').textContent()) ?? '', 'NO CONNECTION', 'r. it says so');
  assert.match(await page.locator('#why').innerText(), /WHAT YOU KEPT PLAYS WITHOUT IT/, 'r. and that what is kept plays');
  const shown = await page.evaluate(() => [...document.querySelectorAll('#kept section')].map((one) => [one.querySelector('h2').textContent, [...one.querySelectorAll('.row .name')].map((name) => name.textContent)]));
  assert.deepEqual(shown, [['KEEP THREE', ['Old Tune', 'Tide Song']], ['KEEP ONE', ['One More']], ['KEPT ON THEIR OWN', shown[2]?.[1]]], `r. what is kept, by playlist (${JSON.stringify(shown)})`);
  assert.equal(shown[2][1].length, 3, 'r. and the three kept on their own');
  const dressed = await page.evaluate(() => ({ back: getComputedStyle(document.body).backgroundColor, desk: getComputedStyle(document.documentElement).getPropertyValue('--color-desktop').trim(), face: document.fonts.check("13px 'Site Face'") && [...document.fonts].some((one) => one.family.includes('Site Face') && one.status === 'loaded') }));
  assert.ok(dressed.desk !== '' && dressed.back !== 'rgba(0, 0, 0, 0)' && dressed.face, `r. in the reader's colours and the site's lettering (${JSON.stringify(dressed)})`);
  await page.screenshot({ path: join(SHOTS, 'offline-page-1366.png') });

  // Plays, from this browser alone.
  const asked = [];
  const note = (request) => {
    if (!/^(blob|data):/.test(request.url()) && !request.url().endsWith('/api/version')) asked.push(request.url());
  };
  page.on('request', note);
  const playing = () => page.waitForFunction(() => { const m = document.getElementById('media'); return !m.paused && m.currentTime > 0.5 && m.currentSrc.startsWith('blob:'); }, null, { timeout: 15000 });
  await page.locator('.row', { hasText: 'Old Tune' }).locator('button').click();
  await playing();
  assert.equal(await page.locator('#name').textContent(), 'Old Tune', 'r. PLAY plays the one pressed');
  assert.equal(await page.locator('.row.on .name').textContent(), 'Old Tune', 'r. and its row is lit');
  await page.screenshot({ path: join(SHOTS, 'offline-playing-1366.png') });
  await page.locator('#media').evaluate((media) => { media.currentTime = media.duration - 0.3; });
  await page.waitForFunction(() => document.getElementById('name').textContent === 'Tide Song', null, { timeout: 15000 });
  await playing();
  await page.locator('#play').click();
  assert.equal(await page.locator('#media').evaluate((media) => media.paused), true, 'r. PAUSE pauses it');
  const played = await page.evaluate(
    (account) =>
      new Promise((resolve) => {
        const open = indexedDB.open('debaser.keep.v1');
        open.onsuccess = () => {
          const ask = open.result.transaction('index').objectStore('index').get(account);
          ask.onsuccess = () => resolve(ask.result.filter((one) => Date.now() - Date.parse(one.playedAt) < 60000).map((one) => one.title).sort());
        };
      }),
    OWNER.id,
  );
  assert.ok(played.includes('Old Tune') && played.includes('Tide Song'), `r. both are marked played (${played})`);
  const video = page.locator('.row', { hasText: 'VIDEO' });
  await video.locator('button').click();
  await playing();
  assert.equal(await page.locator('#media').isVisible(), true, 'r. a kept video shows its picture');
  assert.equal(await page.locator('#full').isVisible(), true, 'r. with [ FULL SCREEN ]');
  page.off('request', note);
  assert.deepEqual(asked, [], 'r. and nothing is asked of anyone');

  // The connection back while it plays: never cut off.
  await context.setOffline(false);
  await page.waitForFunction(() => document.getElementById('again').textContent === '[ OPEN THE SITE ]', null, { timeout: 45000 });
  assert.equal(await page.locator('#title').textContent(), 'THE CONNECTION IS BACK', 'r. it says the connection is back');
  assert.equal(await page.locator('#media').evaluate((media) => !media.paused || media.ended), true, 'r. and what plays goes on');
  await page.screenshot({ path: join(SHOTS, 'offline-back-1366.png') });
  await page.locator('#again').click();
  await page.locator('[data-offline-page]').waitFor({ state: 'detached', timeout: 60000 });
  assert.equal(new URL(page.url()).pathname, '/media', 'r. [ OPEN THE SITE ] opens the address that was asked for');

  // Nothing played: the site opens by itself.
  await cutOff();
  await cut('/forum');
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(400);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'r. at 390 nothing is sideways');
  await page.screenshot({ path: join(SHOTS, 'offline-page-390.png') });
  await page.setViewportSize({ width: 1366, height: 900 });
  await context.setOffline(false);
  await page.locator('[data-offline-page]').waitFor({ state: 'detached', timeout: 60000 });

  // Signed out: nothing of anyone's.
  const sessionIs = (id) => page.evaluate((owner) => {
    const key = 'debaser.auth.mock.v1';
    window.localStorage.setItem(key, JSON.stringify({ ...JSON.parse(window.localStorage.getItem(key)), sessionUserId: owner }));
  }, id);
  await sessionIs(null);
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await until(page, async () => ((await (await caches.open('debaser-offline-v1')).match('/offline/whose')) ? { no: 'still noted' } : { yes: true }), 30000, 'r. signed out: whose keep it was is forgotten');
  await cutOff();
  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-offline-page]').waitFor({ timeout: 15000 });
  await sleep(1000);
  assert.equal(await page.locator('.row').count(), 0, 'r. signed out: nothing listed');
  assert.match((await page.locator('#none').textContent()) ?? '', /NOBODY IS SIGNED IN/, 'r. and it says why');
  assert.equal((await page.locator('#why').innerText()).trim(), "DEBASER CAN'T BE REACHED FROM HERE RIGHT NOW.", 'r. with no word of what plays');
  await page.screenshot({ path: join(SHOTS, 'offline-signed-out-1366.png') });
  await sessionIs(OWNER.id);
  await context.setOffline(false);
  await page.locator('[data-offline-page]').waitFor({ state: 'detached', timeout: 60000 });
  pass('r. with no connection any address opens the OFFLINE page: what is kept, by playlist, plays (song, next, video) with nothing asked of anyone; the connection back never cuts off what plays; every page is the site\'s own otherwise; signed out it shows nothing');
}

/** s. The asleep page's key (push 5). What the worker does with SERVER off is Temp/check-asleep-sw.cjs's. */
async function asleepKey(page, context) {
  let off = true;
  const version = (url) => url.pathname === '/api/version';
  const answer = (route) => (off ? route.fulfill({ status: 503, body: 'asleep' }) : route.continue());
  await context.route(version, answer);
  try {
    await page.setViewportSize({ width: 1366, height: 900 });
    await profile(page);
    await until(page, async () => ((await (await caches.open('debaser-offline-v1')).match('/offline/whose')) ? { yes: true } : { no: 'not noted' }), 30000, 's. whose keep it is, noted');
    await page.goto(`${BASE}/asleep`, { waitUntil: 'domcontentloaded' });
    const key = page.locator('#kept');
    await key.waitFor({ timeout: 15000 });
    assert.equal(await key.textContent(), '[ PLAY WHAT YOU KEPT ]', 's. the key is there');
    await page.screenshot({ path: join(SHOTS, 'asleep-key-1366.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(300);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, 's. at 390 nothing is sideways');
    await page.screenshot({ path: join(SHOTS, 'asleep-key-390.png') });
    await page.setViewportSize({ width: 1366, height: 900 });
    await key.click();
    await page.locator('html[data-offline-ready] [data-offline-page]').waitFor({ timeout: 15000 });
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).hash, '/offline#/asleep', 's. it opens the OFFLINE page, with the address asked for');
    assert.equal(await page.locator('#title').textContent(), 'DEBASER_OS IS ASLEEP', 's. which says the site is asleep');
    assert.equal((await page.locator('#why').innerText()).trim(), 'THE COMPUTER THE SITE RUNS ON IS SWITCHED OFF FOR NOW. WHAT YOU KEPT PLAYS WITHOUT IT.', 's. and why');

    // As it is from any address: the one asked for comes after the #.
    await page.goto(`${BASE}/asleep`, { waitUntil: 'domcontentloaded' });
    await page.goto(`${BASE}/offline#/media?in=books#row`, { waitUntil: 'domcontentloaded' });
    await page.locator('.row', { hasText: 'Old Tune' }).locator('button').click();
    await page.waitForFunction(() => { const m = document.getElementById('media'); return !m.paused && m.currentTime > 0.5; }, null, { timeout: 15000 });
    await page.screenshot({ path: join(SHOTS, 'asleep-playing-1366.png') });
    await page.locator('#again').click();
    await page.waitForFunction(() => document.getElementById('again').textContent === '[ TRY AGAIN ]', null, { timeout: 15000 });
    assert.equal(await page.locator('#title').textContent(), 'DEBASER_OS IS ASLEEP', 's. SERVER still off: it goes on saying so');
    off = false;
    await page.locator('#again').click();
    await page.waitForFunction(() => document.getElementById('again').textContent === '[ OPEN THE SITE ]', null, { timeout: 15000 });
    assert.equal(await page.locator('#title').textContent(), 'DEBASER_OS IS AWAKE', 's. SERVER back: it says so');
    assert.equal(await page.locator('#media').evaluate((media) => !media.paused), true, 's. and what plays goes on');
    await page.locator('#again').click();
    await page.waitForURL((url) => url.pathname === '/media', { timeout: 60000 });
    assert.equal(new URL(page.url()).search, '?in=books', 's. [ OPEN THE SITE ] opens the address asked for');
    // An address after the # that is not this site's opens the front page.
    for (const bad of ['//example.com/x', 'https://example.com/', '/offline', '/asleep']) {
      await page.goto(`${BASE}/asleep`, { waitUntil: 'domcontentloaded' });
      await page.goto(`${BASE}/offline#${bad}`, { waitUntil: 'domcontentloaded' });
      await page.locator('html[data-offline-ready] [data-offline-page]').waitFor({ timeout: 15000 });
      await page.locator('#again').click();
      await page.locator('[data-offline-page]').waitFor({ state: 'detached', timeout: 60000 });
      assert.equal(new URL(page.url()).origin, new URL(BASE).origin, `s. ${bad} after the # never leaves the site`);
      assert.ok(!['/offline', '/asleep'].includes(new URL(page.url()).pathname), `s. nor opens a page like this one (${page.url()})`);
    }

    // Signed out: the asleep page as it always was.
    off = true;
    const sessionIs = (id) => page.evaluate((owner) => {
      const name = 'debaser.auth.mock.v1';
      window.localStorage.setItem(name, JSON.stringify({ ...JSON.parse(window.localStorage.getItem(name)), sessionUserId: owner }));
    }, id);
    await profile(page);
    await sessionIs(null);
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await until(page, async () => ((await (await caches.open('debaser-offline-v1')).match('/offline/whose')) ? { no: 'still noted' } : { yes: true }), 30000, 's. signed out: forgotten');
    await page.goto(`${BASE}/asleep`, { waitUntil: 'domcontentloaded' });
    await sleep(2000);
    assert.equal(await key.isVisible(), false, 's. signed out: no key');
    await sessionIs(OWNER.id);
  } finally {
    await context.unroute(version, answer);
  }
  pass("s. the asleep page has [ PLAY WHAT YOU KEPT ] for someone who keeps something here, and only then; it opens the OFFLINE page, which says DEBASER_OS IS ASLEEP and plays; SERVER back: IS AWAKE, what plays goes on, [ OPEN THE SITE ] opens the address asked for, never another site's");
}

async function run(browser) {
  const { context: browserContext, page } = await open(browser);
  await profile(page);
  const three = page.locator('[data-playlist="Keep Three"]');
  const listThree = `${OWNER.id}:KEEP-THREE`;

  // a. KEEP OFFLINE on the 3-song playlist.
  assert.equal(((await three.locator('[data-playlist-keep]').textContent()) ?? '').trim(), '[ KEEP OFFLINE ]', 'the key, beside DOWNLOAD');
  await three.locator('[data-playlist-keep]').click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep Three"] [data-playlist-keep]')?.getAttribute('data-playlist-keep') === 'all', null, { timeout: 30000 });
  assert.match((await three.locator('[data-playlist-keep-said]').textContent()) ?? '', /KEPT OFFLINE ✓ 3 SONGS/, 'it says all 3 were kept');
  assert.equal(((await three.locator('[data-playlist-keep]').textContent()) ?? '').trim(), '[ KEPT OFFLINE ✓ ]', 'and the key says so');
  assert.deepEqual(
    asks,
    [`POST ${OWNER.id} youtube ${YT} audio`, `TICKET ticket-job-${YT}`, 'GET /api/web/audio/internet_archive/oldtunes/2', 'GET /drive-audio/walk.wav'],
    `one at a time, in order: the YouTube song through DOWNLOAD's job (signed in, SONG ONLY) and its ticket, then each song's own address (${JSON.stringify(asks)})`,
  );
  await page.screenshot({ path: join(SHOTS, 'keep-playlist-1366.png') });
  pass('a. [ KEEP OFFLINE ] keeps the 3 songs one at a time: the YouTube one through DOWNLOAD\'s job (signed in, SONG ONLY), the others from their own addresses');

  // b. DOWNLOADS (Ctrl+J): KEPT OFFLINE.
  await page.keyboard.press('Control+j');
  const kept = page.locator('[data-kept-offline]');
  await kept.waitFor({ timeout: 15000 });
  await page.waitForFunction((group) => document.querySelectorAll(`[data-kept-group="${group}"] [data-kept-thing]`).length === 3, listThree, { timeout: 15000 });
  assert.equal(((await kept.locator(`[data-kept-group="${listThree}"] h4`).textContent()) ?? '').trim(), 'KEEP THREE', 'the playlist by name');
  assert.deepEqual(await keptRows(page, listThree).locator('[data-kept-size]').allTextContents(), ['300 KB', '200 KB', '100 KB'], 'its 3 songs, each with its size');
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '600 KB OF 2 GB', 'the room used, of 2 GB');
  const persisted = await page.evaluate(() => navigator.storage.persisted());
  assert.equal(await kept.locator('[data-kept-persist]').count(), persisted ? 0 : 1, `the browser's answer (${persisted ? 'kept' : 'refused'}) is said only when it refused`);
  if (!persisted) assert.match((await kept.locator('[data-kept-persist]').textContent()) ?? '', /KEEP ON THIS PC TO BE SURE/, 'with the way to be sure');
  await page.locator('[data-dock-window="downloads"], [data-downloads-list]').first().screenshot({ path: join(SHOTS, 'kept-offline-window-1366.png') }).catch(() => page.screenshot({ path: join(SHOTS, 'kept-offline-window-1366.png') }));
  pass(`b. DOWNLOADS shows KEPT OFFLINE: KEEP THREE, its 3 songs and their sizes, "600 KB OF 2 GB" (persist ${persisted ? 'granted: no warning' : 'refused: the warning'})`);

  // c. The files, read back from the browser's own folder.
  assert.deepEqual(await sizesOf(page), [100 * KB, 200 * KB, 300 * KB], 'three files in keep/<account>/, each its size');
  assert.ok((await folder(page)).every(([name]) => /^[A-Za-z0-9-]+\.(m4a|wav)$/.test(name)), 'named by a fresh id and their kind');
  pass('c. the 3 files are in the browser\'s own folder (OPFS keep/keep-owner/), read back with their sizes');

  // d. The playlist changes (Long Walk out, Tide Song in): followed on the next visit.
  await page.evaluate(({ owner }) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.audio.library.v1'));
    const list = all[owner].playlists.find((one) => one.name === 'Keep Three');
    list.items = list.items.filter((item) => item.trackId !== 'song:long-walk');
    list.items.push({ trackId: 'song:tide', addedAt: new Date().toISOString(), link: { url: `${window.location.origin}/drive-audio/tide.wav`, kind: 'audio', title: 'Tide Song' } });
    window.localStorage.setItem('debaser.audio.library.v1', JSON.stringify(all));
  }, { owner: OWNER.id });
  await profile(page);
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep Three"] [data-playlist-keep]')?.getAttribute('data-playlist-keep') === 'all', null, { timeout: 30000 });
  for (let tries = 0; tries < 20 && JSON.stringify(await sizesOf(page)) !== JSON.stringify([150 * KB, 200 * KB, 300 * KB]); tries += 1) await sleep(500);
  assert.deepEqual(await sizesOf(page), [150 * KB, 200 * KB, 300 * KB], 'Long Walk\'s file let go, Tide Song\'s kept');
  assert.ok(asks.includes('GET /drive-audio/tide.wav'), 'the song added was fetched on the visit, unasked (under 50 songs)');
  pass('d. a kept playlist follows its playlist: the song taken out is let go, the song added is kept on the next visit');

  // e. A shrunk room (700 KB; mock only): keeping one more lets the one played longest ago go.
  await page.evaluate(() => window.localStorage.setItem('debaser.keep.testRoom', String(700 * 1024)));
  const one = page.locator('[data-playlist="Keep One"]');
  await one.locator('[data-playlist-keep]').click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep One"] [data-playlist-keep-said]')?.textContent?.includes('MADE ROOM'), null, { timeout: 30000 });
  const said = (await one.locator('[data-playlist-keep-said]').textContent()) ?? '';
  assert.match(said, /1 SONG MADE ROOM: HARBOUR SONG/, `the key says which made room (${said})`);
  assert.match(said, /NOT KEPT: PRIVATE ONE \(YOUTUBE SAYS THIS VIDEO IS PRIVATE\.\)/, 'and the song yt-dlp could not fetch, with its words');
  assert.equal(((await one.locator('[data-playlist-keep]').textContent()) ?? '').trim(), '[ KEEP OFFLINE · 1 OF 2 ]', 'the key: 1 of its 2 kept');
  assert.deepEqual(await sizesOf(page), [150 * KB, 200 * KB, 250 * KB], 'Harbour Song (kept first, played longest ago) went; One More is in; 600 KB in a 700 KB room');
  await page.keyboard.press('Control+j');
  await kept.waitFor({ timeout: 15000 });
  await page.waitForFunction(() => /1 SONG MADE ROOM: HARBOUR SONG/.test(document.querySelector('[data-kept-made-room]')?.textContent ?? ''), null, { timeout: 10000 });
  assert.match((await kept.locator('[data-kept-not-kept]').first().textContent()) ?? '', /NOT KEPT: PRIVATE ONE/, 'the window lists the one not kept');
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '600 KB OF 700 KB', 'the shrunk room is the room shown');
  await page.screenshot({ path: join(SHOTS, 'made-room-1366.png') });
  pass('e. the shrunk room: One More kept, Harbour Song let go ("1 SONG MADE ROOM: HARBOUR SONG", key and window); Private One NOT KEPT with yt-dlp\'s words');

  // Each on its own: one that fails is said, and the rest still run.
  for (const [name, step] of [['g-k', playsEverywhere], ['l', queueWindow], ['m', playlistRow], ['r', opensOffline], ['s', asleepKey]]) {
    try {
      await step(page, browserContext);
    } catch (failure) {
      await page.screenshot({ path: join(SHOTS, `failed-${name}-1366.png`) }).catch(() => undefined);
      failed.push(`${name}: ${String(failure.message ?? failure).split('\n').slice(0, 12).join(' ')}`);
      console.log(`  STOPPED ${name}: ${String(failure.stack ?? failure).slice(0, 1600)}`);
      await browserContext.setOffline(false).catch(() => undefined);
      await page.setViewportSize({ width: 1366, height: 900 }).catch(() => undefined);
      await page.evaluate((owner) => {
        const key = 'debaser.auth.mock.v1';
        window.localStorage.setItem(key, JSON.stringify({ ...JSON.parse(window.localStorage.getItem(key)), sessionUserId: owner }));
      }, OWNER.id).catch(() => undefined);
    }
  }
  await profile(page);
  await page.keyboard.press('Control+j');
  await kept.waitFor({ timeout: 15000 });

  // f. FREE SPACE asks first, then empties the folder.
  await kept.locator('[data-kept-free]').click();
  assert.equal(await kept.locator('[data-kept-free]').getAttribute('data-asking'), '', 'the first press asks');
  assert.equal((await folder(page)).length, 6, 'and lets nothing go yet (the 3 songs, the recording, the video and the SONG ONLY one)');
  await kept.locator('[data-kept-free]').click();
  await kept.locator('[data-kept-empty]').waitFor({ timeout: 15000 });
  assert.deepEqual(await folder(page), [], 'the folder is empty, read back');
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '0 KB OF 700 KB', 'the room is empty');
  pass('f. [ FREE SPACE ] asks first, then every kept file goes (the folder read back empty) and the window says nothing is kept');

  await onThisPc(page, browserContext).catch(async (failure) => {
    await page.screenshot({ path: join(SHOTS, 'failed-pc-1366.png') }).catch(() => undefined);
    throw failure;
  });
}

/** The person's folder as it is: each file's name, its size, and its words for the small ones. */
const pcFiles = (page) =>
  page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('My Music', { create: true });
    const out = {};
    for await (const [name, handle] of dir.entries()) {
      const file = await handle.getFile();
      out[name] = file.size < 4096 ? await file.text() : file.size;
    }
    return out;
  });
const sounds = (files) => Object.keys(files).filter((name) => name !== 'debaser-kept.json' && !name.endsWith('.m3u8')).sort();

async function openDownloads(page) {
  const kept = page.locator('[data-kept-offline]');
  if ((await kept.count()) === 0) await page.keyboard.press('Control+j');
  await kept.waitFor({ timeout: 15000 });
  await kept.locator('[data-kept-pc]').waitFor({ timeout: 15000 });
  return kept;
}
const pcWords = (page, wanted) => page.waitForFunction((words) => (document.querySelector('[data-kept-pc-words]')?.textContent ?? '').includes(words), wanted, { timeout: 30000 });
const rowsKept = (page) => page.locator('[data-kept-thing]').evaluateAll((rows) => rows.map((row) => [row.getAttribute('title'), row.querySelector('[data-kept-pc-only]') !== null]).sort());

const titles = async (page) => (await rowsKept(page)).map(([title]) => title);
const remove = async (page, title) => {
  const row = page.locator(`[data-kept-thing][title="${title}"]`);
  await row.locator('[data-kept-forget]').click();
  await row.locator('[data-kept-forget]').click();
  await row.waitFor({ state: 'detached', timeout: 15000 });
  await sleep(1000);
};
const visitDownloads = async (page) => {
  await profile(page);
  const kept = await openDownloads(page);
  await sleep(1500);
  return kept;
};

const stopFolder = async (kept) => {
  await kept.locator('[data-kept-pc-stop]').click();
  await kept.locator('[data-kept-pc-stop]').click();
  await kept.locator('[data-kept-pc-pick]').waitFor({ timeout: 15000 });
};

/** q. Starts after STOP: nothing kept, four things' files and the folder's list in the folder. */
async function removedStaysOut(page) {
  const files = sounds(await pcFiles(page));
  let kept = await openDownloads(page);
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, '4 FILES');
  await sleep(1500);
  // With the folder in use.
  await remove(page, 'A Mock Recording');
  kept = await visitDownloads(page);
  assert.deepEqual(await titles(page), ['Harbour Song', 'Old Tune', 'Tide Song'], 'q. removed with the folder in use: not back on the next visit');
  // While the browser asks again.
  await page.evaluate(() => sessionStorage.setItem('drive.asks', '1'));
  kept = await visitDownloads(page);
  await pcWords(page, 'THE BROWSER ASKS YOU ONCE MORE');
  await remove(page, 'Old Tune');
  await kept.locator('[data-kept-pc-open]').click();
  await pcWords(page, '2 FILES');
  await sleep(1000);
  assert.deepEqual(await titles(page), ['Harbour Song', 'Tide Song'], 'q. removed while the browser asked: not back once the folder is opened');
  // After STOP (what was only there leaves the list), and the folder picked again.
  await stopFolder(kept);
  await remove(page, 'Tide Song');
  // Another folder in between: what was removed is not forgotten with it.
  await page.evaluate(() => sessionStorage.setItem('drive.folder', 'Other Music'));
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, 'THE FOLDER "Other Music"');
  await sleep(1000);
  await stopFolder(kept);
  await page.evaluate(() => sessionStorage.removeItem('drive.folder'));
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, 'THE FOLDER "My Music"');
  await sleep(1500);
  assert.deepEqual(await titles(page), ['Harbour Song'], 'q. removed after STOP: not back when the folder is picked again');
  assert.deepEqual(sounds(await pcFiles(page)), files, 'q. and every file is still in the folder');
  // Kept again: back, as the file it had, and back too when the browser has lost everything; the one not kept again is not.
  await page.keyboard.press('Control+j');
  await page.locator('[data-playlist="Keep Three"] [data-playlist-keep]').click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep Three"] [data-playlist-keep]')?.getAttribute('data-playlist-keep') === 'all', null, { timeout: 30000 });
  kept = await openDownloads(page);
  await pcWords(page, '3 FILES');
  assert.deepEqual(sounds(await pcFiles(page)), files, 'q. kept again: the same files, none put there twice');
  await kept.locator('[data-kept-free]').click();
  await kept.locator('[data-kept-free]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-kept-pc-only]').length === 3, null, { timeout: 15000 });
  await stopFolder(kept);
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, 'THE FOLDER "My Music"');
  await sleep(1500);
  assert.deepEqual(await titles(page), ['Harbour Song', 'Old Tune', 'Tide Song'], 'q. kept again: read back as before');
  await clearBrowser(page);
  kept = await openDownloads(page);
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, '3 FILES');
  assert.deepEqual(await titles(page), ['Harbour Song', 'Old Tune', 'Tide Song'], 'q. the browser cleared: the ones kept again are read back, the one removed for good is not');
  await stopFolder(kept);
}

/** The browser's space cleared as a browser does it: the keep's index, files and the folder's handle. */
async function clearBrowser(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await sleep(1500);
  await page.evaluate(async () => {
    await (await navigator.storage.getDirectory()).removeEntry('keep', { recursive: true });
    await new Promise((resolve, reject) => {
      const open = indexedDB.open('debaser.keep.v1');
      open.onsuccess = () => {
        const cleared = open.result.transaction('index', 'readwrite').objectStore('index').clear();
        cleared.onsuccess = resolve;
        cleared.onerror = reject;
      };
      open.onerror = reject;
    });
  });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await sleep(2000);
}

async function onThisPc(page, context) {

  const own = "the person's own old tune";
  await page.evaluate(async (text) => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('My Music', { create: true });
    const writer = await (await dir.getFileHandle('Old Tune.wav', { create: true })).createWritable();
    await writer.write(text);
    await writer.close();
  }, own);
  await putInKeep(page, { thingId: `internet_archive:${IA_KEPT}`, form: 'audio', title: 'A Mock Recording', url: `https://archive.org/details/${IA_KEPT}`, bytes: AUDIO_BYTES, file: 'drive-kept-sound.wav' });

  // n. Picked: what is kept goes there; a playlist kept after goes there as it is kept.
  await profile(page);
  let kept = await openDownloads(page);
  assert.equal(((await kept.locator('[data-kept-pc-pick]').textContent()) ?? '').trim(), '[ KEEP ON THIS PC ]', 'the key');
  await page.screenshot({ path: join(SHOTS, 'pc-key-1366.png') });
  await kept.locator('[data-kept-pc-pick]').click();
  await pcWords(page, 'THE FOLDER "My Music" · 1 FILE · 120 KB');
  assert.deepEqual(sounds(await pcFiles(page)), ['A Mock Recording.wav', 'Old Tune.wav'], 'what was kept already is in the folder');
  await page.keyboard.press('Control+j');
  const three = page.locator('[data-playlist="Keep Three"]');
  await three.locator('[data-playlist-keep]').click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep Three"] [data-playlist-keep]')?.getAttribute('data-playlist-keep') === 'all', null, { timeout: 30000 });
  kept = await openDownloads(page);
  await pcWords(page, '4 FILES');
  let files = await pcFiles(page);
  assert.deepEqual(sounds(files), ['A Mock Recording.wav', 'Harbour Song.m4a', 'Old Tune (2).wav', 'Old Tune.wav', 'Tide Song.wav'], 'each kept song is a file by its name');
  assert.equal(files['Old Tune.wav'], own, "the person's own file of the same name is untouched");
  assert.deepEqual([files['Harbour Song.m4a'], files['Old Tune (2).wav'], files['Tide Song.wav']], [300 * KB, 200 * KB, 150 * KB], 'each its size');
  assert.equal(files['Keep Three.m3u8'], '#EXTM3U\n#PLAYLIST:Keep Three\n#EXTINF:-1,Harbour Song\nHarbour Song.m4a\n#EXTINF:-1,Old Tune\nOld Tune (2).wav\n#EXTINF:-1,Tide Song\nTide Song.wav\n', 'the playlist beside them, naming them in order');
  // The room (700 KB): the recording made room, and is still kept, from the folder.
  assert.deepEqual(await rowsKept(page), [['A Mock Recording', true], ['Harbour Song', false], ['Old Tune', false], ['Tide Song', false]], 'the one that made room stays in the list, ON THIS PC');
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '650 KB OF 700 KB', 'and takes none of the room');
  await page.screenshot({ path: join(SHOTS, 'pc-on-1366.png') });
  // With no connection, your room's queue plays it from the folder.
  await fillQueue(page, [{ url: `/api/web/audio/internet_archive/${IA_KEPT}/0`, kind: 'audio', title: 'A Kept Recording' }]);
  await page.goto(`${BASE}/forum?queues=1`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-dock-window="queue"] [data-watch-queue] [data-kept-mark]').waitFor({ timeout: 60000 });
  await shelfSongPlays(page);
  await context.setOffline(true);
  const one = await playingFromKeep(page, 'audio', 'n. the recording only in the folder');
  assert.ok(Math.abs(one.length - secondsOf(AUDIO_BYTES)) < 0.5, `its file in the folder is the one playing (${one.length} s)`);
  await context.setOffline(false);
  await sleep(1000);
  await fillQueue(page, []);
  pass('n. [ KEEP ON THIS PC ]: what is kept, and a playlist as it is kept, are files in the folder by their names with Keep Three.m3u8 beside them; the person\'s own Old Tune.wav untouched; the one that made room stays, ON THIS PC, and plays from the folder');

  // o. The browser's space cleared: index, files and the folder's handle.
  await clearBrowser(page);
  kept = await openDownloads(page);
  await kept.locator('[data-kept-empty]').waitFor({ timeout: 15000 });
  await kept.locator('[data-kept-pc-pick]').click();
  await kept.locator('[data-kept-pc-said]').waitFor({ timeout: 30000 });
  assert.equal(((await kept.locator('[data-kept-pc-said]').textContent()) ?? '').trim(), '4 READ BACK FROM YOUR FOLDER.', 'it says what came back');
  assert.deepEqual((await rowsKept(page)).map(([title]) => title), ['A Mock Recording', 'Harbour Song', 'Old Tune', 'Tide Song'], 'all four are kept again');
  assert.equal(((await kept.locator(`[data-kept-group="${OWNER.id}:KEEP-THREE"] h4`).textContent()) ?? '').trim(), 'KEEP THREE', 'the playlist by its name');
  const held = (await sizesOf(page)).reduce((sum, bytes) => sum + bytes, 0);
  const onlyThere = (await rowsKept(page)).filter(([, only]) => only).length;
  assert.ok(held > 400 * KB && held <= 700 * KB, `copied back into the browser as far as its room goes (${held / KB} KB)`);
  assert.equal(onlyThere, 1, 'the one that did not fit plays from the folder');
  assert.deepEqual(sounds(await pcFiles(page)), sounds(files), 'nothing was put there twice');
  await page.screenshot({ path: join(SHOTS, 'pc-read-back-1366.png') });
  pass(`o. the browser's space cleared: [ KEEP ON THIS PC ] on the same folder reads back all four and the playlist, ${Math.round(held / KB)} KB of it into the browser again, the rest from the folder`);

  // p. The browser asks again on a later visit; then FREE SPACE and STOP; then a browser that can't.
  await page.evaluate(() => sessionStorage.setItem('drive.asks', '1'));
  await profile(page);
  kept = await openDownloads(page);
  await pcWords(page, 'THE BROWSER ASKS YOU ONCE MORE');
  await page.screenshot({ path: join(SHOTS, 'pc-asks-1366.png') });
  await kept.locator('[data-kept-pc-open]').click();
  await pcWords(page, '4 FILES');
  const before = sounds(await pcFiles(page));
  await kept.locator('[data-kept-free]').click();
  await kept.locator('[data-kept-free]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-kept-pc-only]').length === 4, null, { timeout: 15000 });
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '0 KB OF 700 KB', 'FREE SPACE empties the browser');
  assert.deepEqual(await folder(page), [], 'its folder of the keep is empty');
  assert.equal(await kept.locator('[data-kept-free]').count(), 0, 'nothing left to free');
  await page.screenshot({ path: join(SHOTS, 'pc-only-1366.png') });
  await kept.locator('[data-kept-pc-stop]').click();
  await kept.locator('[data-kept-pc-stop]').click();
  await kept.locator('[data-kept-empty]').waitFor({ timeout: 15000 });
  assert.equal(await kept.locator('[data-kept-pc-pick]').count(), 1, 'STOP: the key is back');
  assert.deepEqual(sounds(await pcFiles(page)), before, 'and every file in the folder stays');
  await removedStaysOut(page);
  await page.evaluate(() => sessionStorage.setItem('drive.noPicker', '1'));
  await profile(page);
  kept = await openDownloads(page);
  assert.equal(await kept.locator('[data-kept-pc]').getAttribute('data-kept-pc'), 'unable', 'a browser without the picker');
  assert.match((await kept.locator('[data-kept-pc]').textContent()) ?? '', /NEEDS CHROME, EDGE OR OPERA.*\[ DOWNLOAD \].*ZIP/, 'says so, and the way that works there');
  await page.screenshot({ path: join(SHOTS, 'pc-unable-1366.png') });
  pass('q. removed with [ × ] (the folder in use; the browser asking again; after [ STOP ]), a thing stays out of the list however often the folder is read back; kept again, it is back as the file it had, and stays');
  pass('p. [ OPEN IT AGAIN ] when the browser asks again; FREE SPACE leaves the four ON THIS PC; [ STOP ] leaves every file there; a browser that can\'t write to a folder says so, with the zip');
}

(async () => {
  let browser = null;
  try {
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    await run(browser);
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1200)}`);
  } finally {
    if (browser !== null) await browser.close();
  }
  for (const line of pageErrors.slice(0, 8)) console.log(`  page error: ${line}`);
  console.log(`\n${passed} passed, ${failed.length} failed (${offSite} requests off this computer cut). Pictures in ${SHOTS}`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 && pageErrors.length === 0 ? 0 : 1;
})();
