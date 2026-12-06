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
 *   f. [ FREE SPACE ] asks first, then empties the folder (read back: no file left) and the window says nothing is kept.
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
const SIZES = { [YT]: 300 * KB, ia: 200 * KB, walk: 100 * KB, tide: 150 * KB, more: 250 * KB };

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

async function open(browser) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    offSite += 1;
    return route.abort();
  });
  // The songs' own addresses (the Archive track's play address, the site's songs): answered here with bytes of a known size.
  await context.route((url) => url.pathname.startsWith('/api/web/audio/') || url.pathname.startsWith('/drive-audio/'), (route) => {
    const path = new URL(route.request().url()).pathname;
    const name = path.startsWith('/api/web/audio/') ? 'ia' : path.replace('/drive-audio/', '').replace('.wav', '');
    asks.push(`GET ${path}`);
    return route.fulfill({ status: 200, contentType: 'audio/wav', body: Buffer.alloc(SIZES[name] ?? 1000, 1) });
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

async function run(browser) {
  const { page } = await open(browser);
  await profile(page);
  const three = page.locator('[data-playlist="Keep Three"]');
  const listThree = `${OWNER.id}:KEEP-THREE`;

  // a. KEEP OFFLINE on the 3-song playlist.
  assert.equal(((await three.locator('[data-playlist-keep]').textContent()) ?? '').trim(), '[ KEEP OFFLINE ]', 'the key, beside DOWNLOAD');
  await three.locator('[data-playlist-keep]').click();
  await page.waitForFunction(() => document.querySelector('[data-playlist="Keep Three"] [data-playlist-keep]')?.getAttribute('data-playlist-keep') === 'all', null, { timeout: 30000 });
  assert.match((await three.locator('[data-playlist-keep-said]').textContent()) ?? '', /KEPT OFFLINE ✓ 3 THINGS/, 'it says all 3 were kept');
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

  // f. FREE SPACE asks first, then empties the folder.
  await kept.locator('[data-kept-free]').click();
  assert.equal(await kept.locator('[data-kept-free]').getAttribute('data-asking'), '', 'the first press asks');
  assert.equal((await folder(page)).length, 3, 'and lets nothing go yet');
  await kept.locator('[data-kept-free]').click();
  await kept.locator('[data-kept-empty]').waitFor({ timeout: 15000 });
  assert.deepEqual(await folder(page), [], 'the folder is empty, read back');
  assert.equal(((await kept.locator('[data-kept-room]').textContent()) ?? '').trim(), '0 KB OF 700 KB', 'the room is empty');
  pass('f. [ FREE SPACE ] asks first, then every kept file goes (the folder read back empty) and the window says nothing is kept');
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
