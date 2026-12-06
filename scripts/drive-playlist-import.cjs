/*
 * IMPORT A PLAYLIST (SPEC-downloads-playlists.md part 3, card R1201-43, build 4) in a real browser on a LOCAL dev server
 * running on MOCK data and mock sign-in. It touches no database and asks YouTube nothing: the account and its playlists
 * are seeded into that browser's own storage, `/api/playlists/match` is answered by this script (the matcher itself is
 * proved by `npm run checks -- --only check-playlist-import`), and any request off this computer fails or is cut.
 * Not in `npm run checks`.
 *
 *   node scripts/drive-playlist-import.cjs --serve [--port 3372] [--headed]
 *   node scripts/drive-playlist-import.cjs --base http://localhost:<port>   (a mock server already running)
 *
 *   a. the owner's PLAYLISTS shelf has [ IMPORT A PLAYLIST ]; it opens the window at FROM;
 *   b. three pasted songs, READ: one section each, in order; the match route was asked once, with the reader's mock
 *      sign-in; MATCHED 2 OF 3; the song nothing matched says so;
 *   c. a section shows the best 3, MORE shows all 5 and FEWER folds them; PICK moves the pick; the search by hand fills
 *      the empty section;
 *   d. PLAY starts that version in the floating player, in the window (not handed to your room), STOP in its place, and
 *      STOP ends it;
 *   e. ▼ moves a song down; SKIP leaves one out (LEFT OUT in the head, the SAVE count drops); the name is changed;
 *   f. the draft is kept: after a reload the window opens to the same name, order and picks; a change made just before
 *      the window is closed (inside the half second) is kept too;
 *   g. a name with the same address as one already used (late-night! for LATE NIGHT) is refused; SAVE PLAYLIST saves the
 *      included, picked songs in order: the shelf shows the new playlist, PRIVATE, with [ RE-PICK ], and its songs are
 *      the picked versions;
 *   (R1206-06: h now finds Pier Song's kept versions back without asking; FIND OTHER VERSIONS moved to j2, an old
 *   imported playlist saved before versions were kept.)
 *   h. RE-PICK opens it again with each song's saved version picked; FIND OTHER VERSIONS looks for others and keeps the
 *      pick; a song added and still being looked for when SAVE is pressed is not lost (the draft stays, STILL LOOKING
 *      FOR 1), and a second SAVE adds it; START OVER asks first, then drops the draft; a song the site never answers
 *      is given up on within the window's 30 s: it says THE SITE TOOK TOO LONG and offers MATCH AGAIN;
 *   m. R1205-22: CHECK SONGS on the imported playlist asks nothing until pressed, then one ask (only the videos, signed
 *      in; answered here) says 1 GONE; FIND ANOTHER opens it with that song marked GONE and looked for again alone, the
 *      gone video never offered, the order kept; SAVE writes the fix in place;
 *   i. at 390 wide with the window open, nothing scrolls sideways;
 *   j. IMPORT 2: a song only the site's own shelf has is matched by it (DEBASER); another shows a YOUTUBE MUSIC line with
 *      its album and an INTERNET ARCHIVE line; each file PLAYs in the floating player (from the site's own address, answered
 *      here); SAVE keeps both by track id with a song link; RE-PICK opens them picked.
 *   k. build 6: FROM names the links it reads, the risk once and the paste way; an Apple Music list that can't be read
 *      says so with the paste way and stays at FROM; a Spotify link is sent to `/api/playlists/read` (answered here) as
 *      its parts only, with the reader's sign-in: the list's name, its songs in order, the partial note (kept through a
 *      reload), each song looked for with its artists and album.
 *   l. build 7: [ DOWNLOAD ] on a shelf row saves the playlist file (.m3u8) and the text list, made in the page and read
 *      back; [ ZIP OF THE SONGS ] sends the list's songs to `/api/playlists/zip` (answered here) signed in, the row says
 *      ZIPPING SONG 1 OF 1, then the browser saves the zip; DOWNLOADS (Ctrl+J) lists all three; leaving the page while a
 *      zip is going sends that zip's STOP (the real zip is proved by check-playlist-download and a real run).
 * Screenshots in Temp/browse/playlist-import/.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

// Step k types an Apple Music link into the box and compares what the (mocked) read route was sent; every request off
// this computer is cut, so the name is data, never a page this drive opens (the heavy-step lane reads this).
const LANE_HOSTS_ARE_DATA = ['music.apple.com'];
void LANE_HOSTS_ARE_DATA;

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3372'));
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SERVE = flag('--serve');
const SHOTS = join('Temp', 'browse', 'playlist-import');
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const OWNER = { id: 'import-owner', name: 'IMPORT OWNER' };

/** Runs in the page before anything else: the mock stores, filled once. */
function seed({ owner }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = (minutesAgo) => new Date(Date.now() - minutesAgo * 60000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    const user = { id: owner.id, email: `${owner.id}@debaser.site`, displayName: owner.name, createdAt: at(5000), salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: owner.id, bannedIds: [] }));
  }
  const profile = {
    userId: owner.id,
    displayName: owner.name,
    bio: '',
    visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true },
    tags: [],
    comments: [],
    updatedAt: at(10),
    privacySeen: true,
  };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [owner.id]: profile } }));
  // One of the site's own songs on the mock shelf, for IMPORT 2's DEBASER source.
  if (window.localStorage.getItem('debaser.audio.mock.v1') === null) {
    const gridlock = { id: 'hexham-gridlock', title: 'Gridlock', credit: 'Hexham', kind: 'theme', src: `${window.location.origin}/drive-audio/gridlock.wav`, length: '3:07', tags: [], folderPath: null };
    window.localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [gridlock] }));
  }
  if (window.localStorage.getItem('debaser.audio.library.v1') === null) {
    const item = { trackId: 'song:harbour-walk', addedAt: at(60), link: { url: `${window.location.origin}/drive-audio/harbour-walk.mp3`, kind: 'audio', title: 'Harbour Walk' } };
    window.localStorage.setItem(
      'debaser.audio.library.v1',
      JSON.stringify({ [owner.id]: { likes: [], playlists: [{ id: `${owner.id}:LATE-NIGHT` /* as playlistId() makes it */, ownerId: owner.id, name: 'LATE NIGHT', createdAt: at(120), items: [item] }] } }),
    );
  }
}

/** The versions the stand-in match route answers, 11-character ids like YouTube's. */
const id = (stem, n) => `${stem}${String(n)}`.padEnd(11, 'x').slice(0, 11);
const version = (stem, n, title, channel, seconds, official = false) => ({
  id: id(stem, n),
  title,
  channel,
  durationSeconds: seconds,
  score: 95 - n * 3,
  official,
  reasons: official ? ['OFFICIAL AUDIO', 'SAME LENGTH'] : ['TITLE MATCHES'],
});
const ANSWERS = {
  'Pier Song': [1, 2, 3, 4, 5].map((n) => version('pierSong', n, `Pier Song (take ${n})`, n === 1 ? 'Harbour Band - Topic' : `Channel ${n}`, 200 + n, n === 1)),
  'Early Light': [1, 2].map((n) => version('earlyLgt', n, `Early Light (version ${n})`, `Quiet Room ${n}`, 180 + n)),
  'Nowhere Song': [],
};
const HAND = [version('handFind', 1, 'Nowhere Song (found by hand)', 'Somebody', 150)];
// IMPORT 2: a YouTube Music row and an Internet Archive file for one song; "Gridlock" is answered by nobody here, so
// only the site's own shelf (seeded above) can match it.
ANSWERS['Old Tune'] = [
  { id: id('oldTuneYtm', 1), title: 'Old Tune', channel: 'Archive Band', durationSeconds: 180, source: 'youtube-music', artists: ['Archive Band'], album: 'Old Album', score: 93, official: true, reasons: ['OFFICIAL AUDIO', 'SAME ARTIST'] },
  { id: 'ia:oldtunes:2', title: 'Old Tune', channel: 'Archive Band', durationSeconds: 182, source: 'archive', artists: ['Archive Band'], album: 'Old Tunes 1931', trackId: 'web:internet_archive:oldtunes:2', url: '/api/web/audio/internet_archive/oldtunes/2', score: 90, official: false, reasons: ['2S APART', 'SAME ARTIST'] },
];
/** Half a second of silence as a WAV, made here: what a file PLAY is given instead of anything from outside. */
function silentWav(seconds = 0.5) {
  const rate = 8000;
  const samples = Math.round(rate * seconds);
  const wav = Buffer.alloc(44 + samples, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  return wav;
}
const fileAsks = [];
ANSWERS['Slow Song'] = [version('slowSong', 1, 'Slow Song', 'Slow Band - Topic', 240, true)];
/** A batch holding "Slow Song" is answered this late, so SAVE can be pressed while it is still being looked for. */
const SLOW_MS = 6000;
/** A batch holding "Stuck Song" is never answered while the window waits (its 30 s), then cut. */
const STUCK_MS = 60000;
const matchAsks = [];
const readAsks = [];
const PAGE_GONE = 'THAT PAGE COULD NOT BE READ (IT MAY BE PRIVATE, GONE, OR THE PLATFORM CHANGED IT). PASTE THE SONGS INSTEAD (ONE A LINE: ARTIST - TITLE), OR UPLOAD A CSV (EXPORTIFY MAKES ONE FROM A SPOTIFY PLAYLIST).';

let offSite = 0;
/** Step n: the files answered here last a minute, so a song can be seen playing on. */
let longFiles = false;
async function open(browser, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    offSite += 1;
    return route.abort();
  });
  // A file's PLAY (the Archive's site address, the shelf's song): answered here, so the dev server asks the Archive nothing.
  await context.route((url) => ['localhost', '127.0.0.1'].includes(url.hostname) && (url.pathname.startsWith('/api/web/audio/') || url.pathname.startsWith('/drive-audio/')), (route) => {
    const asked = new URL(route.request().url()).pathname;
    fileAsks.push(asked);
    // Step n's files play long enough for their time to be seen moving.
    return route.fulfill({ status: 200, contentType: 'audio/wav', body: silentWav(longFiles ? 60 : 0.5) });
  });
  // Build 6: the page-reading route, answered here (the reading itself is proved by check-playlist-import's fixtures).
  await context.route('**/api/playlists/read', async (route) => {
    const request = route.request();
    const body = JSON.parse(request.postData() ?? '{}');
    readAsks.push({ who: request.headers()['x-debaser-mock-user'] ?? null, body });
    if (String(body.link).includes('pl.gone')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: PAGE_GONE }) });
    const songs = [
      { title: 'Lantern Walk', artists: ['Harbour Band'], durationSeconds: 201 },
      { title: 'Tide Clock', artists: ['Quiet Room', 'Guest Singer'], album: 'Shore Lines', durationSeconds: 188, explicit: false },
      { title: 'Salt Air', artists: ['Pier Choir'], durationSeconds: 240 },
    ];
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ name: 'Harbour Mix', songs, dropped: 0, cut: false, platform: 'spotify', partial: true }) });
  });
  // The match route, answered here (registered last, so it is asked first).
  await context.route('**/api/playlists/match', async (route) => {
    const request = route.request();
    const body = JSON.parse(request.postData() ?? '{}');
    matchAsks.push({ who: request.headers()['x-debaser-mock-user'] ?? null, body });
    // R1205-22 CHECK SONGS: Pier Song's take 4 is gone from YouTube, the rest are there.
    if (Array.isArray(body.alive)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ alive: body.alive.map((one) => (one === id('pierSong', 4) ? 'gone' : 'here')) }) });
    if (typeof body.search === 'string') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ matches: HAND }) });
    const results = (body.songs ?? []).map((song) => ({ matches: ANSWERS[song.title] ?? [] }));
    if ((body.songs ?? []).some((song) => song.title === 'Slow Song')) await sleep(SLOW_MS);
    if ((body.songs ?? []).some((song) => song.title === 'Stuck Song')) {
      await sleep(STUCK_MS);
      return route.abort().catch(() => undefined);
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results }) });
  });
  await context.addInitScript(seed, { owner: OWNER });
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
  await page.locator('[data-playlists-import]').waitFor({ timeout: 60000 });
  await sleep(800);
}

const sectionTitles = (page) => page.locator('[data-import-section] [data-import-song-title]').allTextContents();
const sectionOf = (page, title) => page.locator('[data-import-section]').filter({ has: page.locator('[data-import-song-title]', { hasText: title }) });

/** Step n (R1206-06 push 2), its own function so `--only n` runs it alone. */
/**
 * Every version row shows its own match % (its score) in a column of the same place and width on every row, whole
 * (never cut by the title's ellipsis); the full title is in the row's tooltip.
 */
async function percentColumn(rows, scores, where) {
  const seen = await rows.evaluateAll((items) =>
    items.map((row) => {
      const cell = row.querySelector('[data-playlist-version-match]');
      const words = row.querySelector('[data-playlist-version-match] + span');
      const box = cell?.getBoundingClientRect();
      return {
        text: (cell?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        shown: cell === null ? '' : [...cell.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join('').trim(),
        whole: cell !== null && cell.scrollWidth <= cell.clientWidth + 1 && (box?.width ?? 0) > 0,
        left: Math.round(box?.left ?? -1),
        right: Math.round(box?.right ?? -1),
        titleLeft: Math.round(words?.getBoundingClientRect().left ?? -1),
        tooltip: row.getAttribute('title') ?? '',
        title: (row.querySelector('[data-playlist-version-match] + span .font-bold')?.textContent ?? '').trim(),
      };
    }),
  );
  assert.deepEqual(seen.map((row) => row.shown), scores.map((score) => `${score}%`), `each version row shows its own match % ${where}, its score (${JSON.stringify(seen)})`);
  assert.ok(seen.every((row) => row.text.startsWith('Match ')), `and a screen reader hears "Match" before it ${where}`);
  assert.ok(seen.every((row) => row.whole), `the % is never cut ${where} (${JSON.stringify(seen)})`);
  assert.equal(new Set(seen.map((row) => row.left)).size, 1, `the % sits in one column on every row ${where} (${seen.map((row) => row.left).join(',')})`);
  assert.ok(seen.every((row) => row.right <= row.titleLeft), `the title starts after the % ${where}`);
  assert.ok(seen.every((row) => row.title !== '' && row.tooltip.startsWith(`${row.title} · `)), `the row's tooltip holds the whole title ${where}`);
}

async function versionsStep(browser) {
  // n. R1206-06 push 2: SEE THEM, BEST PLAYS, FALLBACK, on a playlist with a song's kept versions.
  const seen = await open(browser, { width: 1366, height: 900 });
  const PIER = id('pierSong', 1);
  await seen.context.addInitScript(({ owner, ids }) => {
    if (window.sessionStorage.getItem('drive-n-planted') !== null) return;
    window.sessionStorage.setItem('drive-n-planted', '1');
    const at = '2026-12-06T00:00:00.000Z';
    const pier = {
      trackId: `youtube:${ids.pier}`,
      addedAt: at,
      link: { url: `https://www.youtube.com/watch?v=${ids.pier}`, kind: 'youtube', title: 'Pier Song (take 1)' },
      from: { title: 'Pier Song', artist: 'Harbour Band' },
      fit: { score: 92, reasons: ['OFFICIAL AUDIO', 'SAME LENGTH'] },
      alts: [
        { id: ids.two, title: 'Pier Song (take 2)', channel: 'Channel 2', seconds: 202, source: 'youtube', score: 89, reasons: ['SAME ARTIST'] },
        { id: ids.three, title: 'Pier Song (take 3)', channel: 'Channel 3', seconds: 203, source: 'youtube', score: 80, reasons: ['3S APART'] },
        { id: 'ia:oldtunes:2', title: 'Pier Song (tape)', channel: 'Harbour Band', seconds: 199, source: 'archive', score: 70, reasons: ['LIVE'], trackId: 'web:internet_archive:oldtunes:2', url: '/api/web/audio/internet_archive/oldtunes/2' },
      ],
    };
    const walk = { trackId: 'song:long-walk', addedAt: at, link: { url: `${window.location.origin}/drive-audio/long-walk.wav`, kind: 'audio', title: 'Long Walk' } };
    const lists = [
      { id: `${owner.id}:VERSIONS-MIX`, ownerId: owner.id, name: 'Versions Mix', createdAt: at, items: [walk, pier] },
    ];
    window.localStorage.setItem('debaser.audio.library.v1', JSON.stringify({ [owner.id]: { likes: [], playlists: lists } }));
  }, { owner: OWNER, ids: { pier: PIER, two: id('pierSong', 2), three: id('pierSong', 3) } });
  // The bar's song plays in a `new Audio()` made outside the page's tree: kept in reach, as drive-one-at-a-time does.
  await seen.context.addInitScript(() => {
    const Orig = window.Audio;
    window.__audios = [];
    window.Audio = function (...given) { const made = new Orig(...given); window.__audios.push(made); return made; };
    window.Audio.prototype = Orig.prototype;
  });
  const p6 = seen.page;
  await profile(p6);
  const shelf6 = p6.locator('[data-profile-playlists]');
  const mix = shelf6.locator('[data-playlist="Versions Mix"]');
  // One playlist is open at a time: open it only when shut, and wait for its songs.
  const openList = async (list) => {
    for (let tries = 0; tries < 4 && (await list.locator('[data-playlist-item]').count()) === 0; tries += 1) {
      if ((await list.locator('[data-playlist-open]').getAttribute('aria-expanded')) !== 'true') await list.locator('[data-playlist-open]').click();
      await list.locator('[data-playlist-item]').first().waitFor({ timeout: 8000 }).catch(() => undefined);
    }
  };
  await openList(mix);
  const pierRow = mix.locator('[data-playlist-item]').filter({ hasText: 'Pier Song (take 1)' });
  const walkRow = mix.locator('[data-playlist-item]').filter({ hasText: 'Long Walk' });
  assert.equal(((await pierRow.locator('[data-playlist-match]').textContent()) ?? '').trim(), 'MATCH 92%', 'an imported song shows MATCH, the fit of what plays');
  assert.equal(((await pierRow.locator('[data-playlist-versions]').textContent()) ?? '').trim(), '[ VERSIONS (3) ]', 'and VERSIONS with how many');
  assert.match((await pierRow.locator('[data-playlist-match]').getAttribute('data-explain')) ?? '', /OFFICIAL AUDIO, SAME LENGTH: THE CLOSEST OF THE 4 VERSIONS FOUND/, "MATCH's explain says why");
  assert.equal(await walkRow.locator('[data-playlist-match], [data-playlist-versions]').count(), 0, 'a song added by hand: neither');
  assert.equal(await pierRow.locator('[data-playlist-version]').count(), 0, 'the versions start folded');

  // Your room, opened from its door on the bar: TRY plays there. (The shelf's PLAY fills the queue, but on a cold mock
  // profile the room reads it empty, as drive-profile-playlists notes; the fallback's room path is the same for both.)
  longFiles = true;
  await mix.locator('[data-playlist-play]').click();
  await mix.locator('[data-playlist-said]').waitFor({ timeout: 30000 });
  const door =p6.locator('[data-room-shelf-key] button, [data-own-room-door] button');
  await door.first().waitFor({ timeout: 30000 });
  await door.first().click();
  await p6.locator('[data-dock-window="stream"]').waitFor({ timeout: 30000 });
  const tape = () => p6.evaluate(() => [...document.querySelectorAll('audio, video'), ...(window.__audios ?? [])].map((a) => ({ src: a.currentSrc || a.src, t: a.currentTime, paused: a.paused })).find((a) => a.src.includes('/api/web/audio/internet_archive/oldtunes/2') && !a.paused) ?? null);

  await pierRow.locator('[data-playlist-versions]').click();
  const versionRows = pierRow.locator('[data-playlist-version]');
  assert.deepEqual(await versionRows.evaluateAll((rows) => rows.map((row) => row.getAttribute('data-playlist-version'))), [id('pierSong', 2), id('pierSong', 3), 'ia:oldtunes:2'], 'VERSIONS opens under the song, best first');
  assert.match((await versionRows.first().textContent()) ?? '', /Pier Song \(take 2\) · YOUTUBE · Channel 2 · 3:22 · SAME ARTIST/, 'each with its source, channel, length and reasons');
  assert.match((await versionRows.nth(2).textContent()) ?? '', /Pier Song \(tape\) · INTERNET ARCHIVE/, 'an Archive version says so');
  await percentColumn(versionRows, [89, 80, 70], 'on the profile');
  assert.equal(await versionRows.first().locator('[data-playlist-try]').count(), 1, 'TRY on each');
  assert.equal(await versionRows.first().locator('[data-playlist-use]').count(), 1, 'and USE THIS for the owner');
  pass('R1206-06 push 2: an imported song shows MATCH 92% and VERSIONS (3); a song added by hand neither; VERSIONS opens under the row best first, each with score, source, channel, length, reasons, TRY and USE THIS');

  // TRY the Archive version: it plays now, and what waits in the queue is left as it was.
  const waiting = () => p6.evaluate(() => JSON.stringify((JSON.parse(window.localStorage.getItem('debaser.watch.v1') ?? '{}').queue ?? []).filter((row) => row.playedAt === null).map((row) => row.id)));
  const waitingBefore = await waiting();
  const filesBefore = fileAsks.filter((asked) => asked.includes('oldtunes')).length;
  await versionRows.nth(2).locator('[data-playlist-try]').click();
  await p6.waitForFunction(() => [...document.querySelectorAll('audio, video'), ...(window.__audios ?? [])].some((a) => (a.currentSrc || a.src).includes('/api/web/audio/internet_archive/oldtunes/2') && !a.paused && a.currentTime > 0.3), null, { timeout: 30000 });
  assert.ok(fileAsks.filter((asked) => asked.includes('oldtunes')).length > filesBefore, 'TRY plays that version now (its file asked for)');
  assert.equal(await waiting(), waitingBefore, 'TRY leaves what waits in the queue as it was');
  // Folding and opening VERSIONS again plays nothing and stops nothing.
  const playedBefore = await tape();
  await pierRow.locator('[data-playlist-versions]').click();
  await pierRow.locator('[data-playlist-versions]').click();
  await versionRows.first().waitFor({ timeout: 5000 });
  await sleep(1500);
  const playedAfter = await tape();
  assert.ok(playedBefore !== null && playedAfter !== null && playedAfter.t > playedBefore.t + 0.8, `with VERSIONS folded and opened again the song playing goes on, its time moving (${JSON.stringify([playedBefore, playedAfter])})`);
  pass('R1206-06 push 2: TRY plays that version now in your room; what waits in the queue is left as it was; folding and opening VERSIONS stops nothing');

  // The FALLBACK: TRY take 2, which won't play here (this drive cuts YouTube, so its player never loads). The room plays
  // the next best not yet failed: the pick (take 1), which fails too and is marked WON'T PLAY, then take 3, then the tape.
  const storedPier = () => p6.evaluate((owner) => JSON.stringify(JSON.parse(window.localStorage.getItem('debaser.audio.library.v1'))[owner].playlists.find((list) => list.name === 'Versions Mix').items[1]), OWNER.id);
  const pierBefore = await storedPier();
  await versionRows.first().locator('[data-playlist-try]').click();
  await p6.waitForFunction(() => document.body.innerText.includes("PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST"), null, { timeout: 45000 });
  await p6.screenshot({ path: join(SHOTS, 'fallback-note-1366.png') });
  await pierRow.locator('[data-playlist-wont-play]').waitFor({ timeout: 20000 });
  assert.equal(await pierRow.locator('[data-playlist-find-another]').count(), 1, "the owner's row: WON'T PLAY with FIND ANOTHER");
  await p6.waitForFunction(() => [...document.querySelectorAll('audio, video'), ...(window.__audios ?? [])].some((a) => (a.currentSrc || a.src).includes('/api/web/audio/internet_archive/oldtunes/2') && !a.paused), null, { timeout: 30000 });
  assert.equal(await storedPier(), pierBefore, 'a fallback saves nothing: the playlist keeps its pick');
  pass("R1206-06 push 2: a version that won't play is replaced by the next best at once, the bar saying PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST, ending on the tape; the owner's row says WON'T PLAY with FIND ANOTHER; the playlist is unchanged");

  // USE THIS: take 2 becomes the one the playlist plays, the old pick among the versions.
  await openList(mix);
  if ((await pierRow.locator('[data-playlist-version]').count()) === 0) await pierRow.locator('[data-playlist-versions]').click();
  await pierRow.locator('[data-playlist-version]').first().locator('[data-playlist-use]').click();
  await p6.waitForFunction(() => document.body.innerText.includes('PIER SONG NOW PLAYS THE 89% VERSION.'), null, { timeout: 10000 });
  const usedRow = mix.locator('[data-playlist-item]').filter({ hasText: 'Pier Song (take 2)' }).first();
  assert.equal(((await usedRow.locator('[data-playlist-match]').textContent()) ?? '').trim(), 'MATCH 89%', 'USE THIS: the row shows the new MATCH');
  const savedMix = await p6.evaluate((owner) => JSON.parse(window.localStorage.getItem('debaser.audio.library.v1'))[owner].playlists.find((list) => list.name === 'Versions Mix').items[1], OWNER.id);
  assert.equal(savedMix.trackId, `youtube:${id('pierSong', 2)}`, 'and it is saved at once');
  assert.deepEqual(savedMix.alts.map((alt) => alt.id), [PIER, id('pierSong', 3), 'ia:oldtunes:2'], 'the old pick joins the versions by its score');
  pass('R1206-06 push 2: USE THIS saves the version as the playlist\'s pick at once; the row shows MATCH 89%; the old pick is among the versions');

  // The picture of VERSIONS open (the room folded to its key on the bar, so it covers nothing).
  const fold = p6.locator('[data-dock-window="stream"] button[aria-label^="Fold"]');
  if (await fold.count()) await fold.first().click();
  await usedRow.scrollIntoViewIfNeeded();
  await sleep(600);
  await p6.screenshot({ path: join(SHOTS, 'versions-open-1366.png') });

  // The same playlist in the MEDIA window's YOURS > PLAYLISTS, which draws it with QueuePlaylists' `only` (R1205-10
  // stage 4): MATCH and VERSIONS there too, and USE THIS works there (take 1 back).
  await p6.goto(`${BASE}/forum?mediawin=1`, { waitUntil: 'load', timeout: 120000 });
  const mediaWin = p6.locator('[data-dock-window="media-medium"]');
  await mediaWin.locator('[data-media-window-yours-key]').click({ timeout: 60000 });
  await mediaWin.locator('[data-media-window-yours-list="playlists"]').click();
  await mediaWin.locator('[data-media-window-playlist="Versions Mix"]').click();
  const onlyList = mediaWin.locator('[data-media-window-playlist-songs="Versions Mix"]');
  const onlyPier = onlyList.locator('[data-playlist-item]').filter({ hasText: 'Pier Song (take 2)' }).first();
  await onlyPier.waitFor({ timeout: 20000 });
  assert.equal(((await onlyPier.locator('[data-playlist-match]').textContent()) ?? '').trim(), 'MATCH 89%', 'the only view: MATCH');
  assert.equal(((await onlyPier.locator('[data-playlist-versions]').textContent()) ?? '').trim(), '[ VERSIONS (3) ]', 'the only view: VERSIONS');
  await onlyPier.locator('[data-playlist-versions]').click();
  const onlyRows = onlyPier.locator('[data-playlist-version]');
  assert.deepEqual(await onlyRows.evaluateAll((rows) => rows.map((row) => row.getAttribute('data-playlist-version'))), [PIER, id('pierSong', 3), 'ia:oldtunes:2'], 'the only view: VERSIONS best first');
  assert.equal(await onlyRows.first().locator('[data-playlist-try]').count(), 1, 'the only view: TRY');
  await percentColumn(onlyRows, [92, 80, 70], 'in the only view');
  await sleep(400);
  await p6.screenshot({ path: join(SHOTS, 'versions-only-view-1366.png') });
  await onlyRows.first().locator('[data-playlist-use]').click();
  await p6.waitForFunction(() => document.body.innerText.includes('PIER SONG NOW PLAYS THE 92% VERSION.'), null, { timeout: 10000 });
  const backRow = onlyList.locator('[data-playlist-item]').filter({ hasText: 'Pier Song (take 1)' }).first();
  assert.equal(((await backRow.locator('[data-playlist-match]').textContent()) ?? '').trim(), 'MATCH 92%', 'the only view: USE THIS works there');
  pass("R1206-06 push 2: in the MEDIA window's YOURS > PLAYLISTS (QueuePlaylists `only`) the song shows MATCH 89% and VERSIONS (3), best first with TRY; USE THIS there puts take 1 back (MATCH 92%)");

  // 390 wide with VERSIONS open: nothing scrolls sideways.
  await p6.setViewportSize({ width: 390, height: 844 });
  await sleep(600);
  const over6 = await p6.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(over6 <= 1, `no sideways scroll at 390 wide with VERSIONS open (${over6}px over)`);
  pass('R1206-06 push 2: at 390 wide with VERSIONS open, nothing scrolls sideways');
  await seen.context.close();
}

async function run(browser) {
  const { context, page } = await open(browser);
  await profile(page);

  // a. the key and the window.
  await page.locator('[data-playlists-import]').click();
  const window = page.locator('[data-dock-window="playlist-import"]');
  await window.locator('[data-import-from]').waitFor({ timeout: 20000 });
  await page.screenshot({ path: join(SHOTS, 'from-1440.png') });
  pass('[ IMPORT A PLAYLIST ] on the owner\'s shelf opens the IMPORT window at FROM');

  // b. paste, READ, sections.
  await window.locator('[data-import-text]').fill('Harbour Band - Pier Song\nQuiet Room - Early Light (3:01)\nNobody - Nowhere Song');
  await window.locator('[data-import-read]').click();
  await window.locator('[data-import-draft]').waitFor({ timeout: 10000 });
  await page.waitForFunction(() => document.querySelectorAll('[data-import-section][data-import-state="waiting"]').length === 0 && document.querySelectorAll('[data-import-section]').length === 3, null, { timeout: 20000 });
  assert.deepEqual(await sectionTitles(page), ['Pier Song', 'Early Light', 'Nowhere Song'], 'one section a song, in order');
  assert.equal(matchAsks.length, 1, `one batch asked for all three (${matchAsks.length})`);
  assert.equal(matchAsks[0].who, OWNER.id, 'the match route was asked with the reader\'s sign-in');
  assert.deepEqual(matchAsks[0].body.songs.map((song) => [song.title, song.artists.join('|')]), [['Pier Song', 'Harbour Band'], ['Early Light', 'Quiet Room'], ['Nowhere Song', 'Nobody']], 'the songs as read');
  assert.equal(matchAsks[0].body.songs[1].durationSeconds, 181, 'a length in brackets is read');
  const progressText = (await window.locator('[data-import-progress]').textContent()) ?? '';
  assert.match(progressText, /MATCHED 2 OF 3/, `the head counts the matches: ${progressText}`);
  assert.equal(await sectionOf(page, 'Nowhere Song').locator('[data-import-none]').count(), 1, 'the song nothing matched says so');
  assert.equal(await sectionOf(page, 'Pier Song').getAttribute('data-import-state'), 'matched');
  await page.screenshot({ path: join(SHOTS, 'sections-1440.png') });
  pass(`three pasted songs make three sections in order, one batch asked with the sign-in; "${progressText.trim()}"; the empty one says NOTHING FOUND`);

  // c. best 3, MORE, PICK, search by hand.
  const pier = sectionOf(page, 'Pier Song');
  assert.equal(await pier.locator('[data-import-match]').count(), 3, 'the best 3 shown');
  assert.equal(await pier.locator('[data-import-match]').first().getAttribute('data-import-picked'), 'yes', 'the best is picked to start');
  assert.match((await pier.locator('[data-import-match]').first().textContent()) ?? '', /YOUTUBE · OFFICIAL AUDIO · Harbour Band · 3:21/, 'source, channel without "- Topic", length');
  await pier.locator('[data-import-more]').click();
  assert.equal(await pier.locator('[data-import-match]').count(), 5, 'MORE shows all 5');
  await pier.locator(`[data-import-match="${id('pierSong', 4)}"] [data-import-pick]`).click();
  assert.equal(await pier.locator(`[data-import-match="${id('pierSong', 4)}"]`).getAttribute('data-import-picked'), 'yes', 'PICK moves the pick');
  assert.equal(await pier.locator('[data-import-picked="yes"]').count(), 1, 'one pick a song');
  await pier.locator('[data-import-more]').click();
  assert.equal(await pier.locator('[data-import-match]').count(), 4, 'FEWER folds them to the best 3, and the pick (4th) stays in view');
  assert.equal(await pier.locator('[data-import-match]').nth(3).getAttribute('data-import-match'), id('pierSong', 4), 'the pick shows after the best 3');
  const nowhere = sectionOf(page, 'Nowhere Song');
  await nowhere.locator('[data-import-search-open]').click();
  await nowhere.locator('[data-import-search-words]').fill('nowhere song live');
  await nowhere.locator('[data-import-search-go]').click();
  await nowhere.locator(`[data-import-match="${id('handFind', 1)}"]`).waitFor({ timeout: 10000 });
  assert.equal(matchAsks.at(-1).body.search, 'nowhere song live', 'the search by hand sends its words');
  assert.equal(await nowhere.getAttribute('data-import-state'), 'matched');
  pass('a section shows the best 3, MORE all 5 and FEWER folds (the pick further down stays in view); PICK moves the one pick; a search by hand fills the empty section');

  // d. PLAY in the floating player.
  const earlyFirst = sectionOf(page, 'Early Light').locator('[data-import-match]').first();
  await earlyFirst.locator('[data-import-play]').click();
  await earlyFirst.locator('[data-import-play="playing"]').waitFor({ timeout: 10000 });
  const frame = await page.evaluate(() => [...document.querySelectorAll('iframe')].map((one) => one.getAttribute('src') ?? '').find((src) => src.includes('/embed/')) ?? '');
  assert.ok(frame.includes(id('earlyLgt', 1)), `the floating player holds that version (${frame.slice(0, 80)})`);
  assert.equal(await page.locator('[data-dock-window="stream"]').count(), 0, 'it stays in the IMPORT window: your room does not open');
  await page.screenshot({ path: join(SHOTS, 'play-1440.png') });
  await earlyFirst.locator('[data-import-play="playing"]').click();
  await earlyFirst.locator('[data-import-play]:not([data-import-play="playing"])').waitFor({ timeout: 10000 });
  pass('PLAY starts that version in the floating player in the IMPORT window (your room does not open), STOP in its place, and STOP ends it');

  // e. move, skip, rename.
  await sectionOf(page, 'Pier Song').locator('[data-import-down]').click();
  assert.deepEqual(await sectionTitles(page), ['Early Light', 'Pier Song', 'Nowhere Song'], '▼ moves Pier Song down one');
  await sectionOf(page, 'Nowhere Song').locator('[data-import-include]').click();
  assert.equal(await sectionOf(page, 'Nowhere Song').getAttribute('data-import-included'), 'no', 'SKIP leaves it out');
  assert.match((await window.locator('[data-import-progress]').textContent()) ?? '', /1 LEFT OUT/, 'the head says one is left out');
  assert.match((await window.locator('[data-import-save]').textContent()) ?? '', /SAVE PLAYLIST \(2\)/, 'SAVE counts two');
  await window.locator('[data-import-name]').fill('Harbour Picks');
  await window.locator('[data-import-name]').blur();
  pass('▼ moves a song down, SKIP leaves one out (1 LEFT OUT, SAVE PLAYLIST (2)), and the name changes');

  // f. kept in this browser.
  await sleep(1200);
  await profile(page);
  await page.locator('[data-playlists-import]').click();
  await window.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.equal(await window.locator('[data-import-name]').inputValue(), 'Harbour Picks', 'the name kept');
  assert.deepEqual(await sectionTitles(page), ['Early Light', 'Pier Song', 'Nowhere Song'], 'the order kept');
  assert.equal(await sectionOf(page, 'Pier Song').locator(`[data-import-match="${id('pierSong', 4)}"]`).getAttribute('data-import-picked'), 'yes', 'the pick kept');
  assert.equal(await sectionOf(page, 'Nowhere Song').getAttribute('data-import-included'), 'no', 'the skip kept');
  // A change and the window closed at once, inside the half second the draft waits before it is kept.
  await sectionOf(page, 'Early Light').locator(`[data-import-match="${id('earlyLgt', 2)}"] [data-import-pick]`).click();
  await page.getByRole('button', { name: 'Close IMPORT A PLAYLIST', exact: true }).click();
  await sleep(1200);
  await profile(page);
  await page.locator('[data-playlists-import]').click();
  await window.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.equal(await sectionOf(page, 'Early Light').locator(`[data-import-match="${id('earlyLgt', 2)}"]`).getAttribute('data-import-picked'), 'yes', 'a pick made just before closing is kept');
  await sectionOf(page, 'Early Light').locator(`[data-import-match="${id('earlyLgt', 1)}"] [data-import-pick]`).click();
  pass('after a reload the window opens to the same name, order, pick and skip (kept in this browser), and a pick made just before closing the window is kept');

  // g. a used name refused, then SAVE.
  await window.locator('[data-import-name]').fill('late-night!');
  await window.locator('[data-import-name]').blur();
  await window.locator('[data-import-save]').click();
  assert.match((await window.locator('[data-import-problem]').textContent()) ?? '', /ALREADY HAVE A PLAYLIST CALLED LATE NIGHT/, 'a used name is refused');
  await window.locator('[data-import-name]').fill('Harbour Picks');
  await window.locator('[data-import-name]').blur();
  await window.locator('[data-import-save]').click();
  const saved = window.locator('[data-import-saved]');
  await saved.waitFor({ timeout: 10000 });
  assert.match((await saved.textContent()) ?? '', /SAVED: HARBOUR PICKS, 2 SONGS\. IT IS ON YOUR PLAYLISTS SHELF, PRIVATE\./, 'it says what it saved');
  const shelf = page.locator('[data-profile-playlists]');
  const made = shelf.locator('[data-playlist="Harbour Picks"]');
  await made.waitFor({ timeout: 15000 });
  assert.equal(await made.locator('[data-playlist-public]').getAttribute('data-playlist-public'), 'private', 'it starts PRIVATE');
  assert.equal(await made.locator('[data-playlist-repick]').count(), 1, 'it has RE-PICK');
  const stored = await page.evaluate((owner) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.audio.library.v1') ?? '{}');
    return (all[owner]?.playlists ?? []).find((list) => list.name === 'Harbour Picks')?.items.map((item) => [item.trackId, item.from?.title ?? '']) ?? [];
  }, OWNER.id);
  assert.deepEqual(stored, [[`youtube:${id('earlyLgt', 1)}`, 'Early Light'], [`youtube:${id('pierSong', 4)}`, 'Pier Song']], `the saved songs are the picked versions, in order, the skipped one left out: ${JSON.stringify(stored)}`);
  await made.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'saved-1440.png') });
  pass('a name with the same address as one already used (late-night!) is refused; SAVE PLAYLIST puts HARBOUR PICKS on the shelf, PRIVATE, with RE-PICK, holding the picked versions in order');

  // h. RE-PICK, then START OVER.
  // The open window sits over the shelf: put it away first, as a person would.
  await page.getByRole('button', { name: 'Close IMPORT A PLAYLIST', exact: true }).click();
  await made.locator('[data-playlist-repick]').click();
  await window.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.deepEqual(await sectionTitles(page), ['Early Light', 'Pier Song'], 'RE-PICK opens its songs');
  assert.equal(await window.locator('[data-import-name]').inputValue(), 'Harbour Picks');
  assert.equal(await sectionOf(page, 'Pier Song').locator(`[data-import-match="${id('pierSong', 4)}"]`).getAttribute('data-import-picked'), 'yes', 'the saved version is picked');
  pass('RE-PICK opens the playlist with its saved versions picked');
  // KEEP THE VERSIONS (R1206-06, updated on purpose): SAVE kept the song's other versions, so RE-PICK has them back
  // without asking, and FIND OTHER VERSIONS (for a song saved with none) is not offered.
  const pierAgain = sectionOf(page, 'Pier Song');
  assert.equal(await pierAgain.locator('[data-import-find-others]').count(), 0, 'its other versions were kept: no FIND OTHER VERSIONS');
  assert.equal(await pierAgain.getAttribute('data-import-state'), 'matched', 'nothing is being looked for');
  await pierAgain.locator('[data-import-more]').click();
  assert.equal(await pierAgain.locator('[data-import-match]').count(), 5, 'the 4 kept versions are back beside the saved one');
  assert.equal(await pierAgain.locator(`[data-import-match="${id('pierSong', 4)}"]`).getAttribute('data-import-picked'), 'yes', 'the pick stays');
  // SAVE while a song is still being looked for.
  await window.locator('[data-import-add-line]').fill('Slow Band - Slow Song');
  await window.locator('[data-import-add-go]').click();
  await sectionOf(page, 'Slow Song').waitFor({ timeout: 5000 });
  assert.equal(await sectionOf(page, 'Slow Song').getAttribute('data-import-state'), 'waiting', 'the added song is being looked for');
  await window.locator('[data-import-save]').click();
  await window.locator('[data-import-saved]').waitFor({ timeout: 10000 });
  assert.match((await window.locator('[data-import-saved]').textContent()) ?? '', /SAVED: HARBOUR PICKS, 2 SONGS\..*STILL LOOKING FOR 1/, 'it says one is still being looked for');
  assert.equal(await window.locator('[data-import-draft]').count(), 1, 'the draft stays');
  await page.waitForFunction(() => document.querySelector('[data-import-section][data-import-state="waiting"]') === null, null, { timeout: 20000 });
  await window.locator('[data-import-save]').click();
  await window.locator('[data-import-from] [data-import-saved]').waitFor({ timeout: 10000 });
  assert.match((await window.locator('[data-import-saved]').textContent()) ?? '', /SAVED: HARBOUR PICKS, 3 SONGS\. IT IS ON YOUR PLAYLISTS SHELF, PRIVATE\.$/, 'the second SAVE adds it to the same playlist');
  assert.equal(await shelf.locator('[data-playlist="Harbour Picks"]').count(), 1, 'still one HARBOUR PICKS');
  pass('FIND OTHER VERSIONS finds others and keeps the pick; SAVE while a song is still being looked for keeps the draft (STILL LOOKING FOR 1), and a second SAVE adds it to the same playlist');
  // START OVER, on a re-pick again. This time RE-PICK is pressed with the window still open, as if moved aside (the
  // press goes to the key under it), so its SAVED line is still up: the re-pick must not carry it over.
  await made.locator('[data-playlist-repick]').dispatchEvent('click');
  await window.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.equal(await window.locator('[data-import-saved]').count(), 0, 'RE-PICK opens without the last SAVED line');
  const startOver = window.locator('[data-import-start-over]');
  await startOver.click();
  assert.match((await startOver.textContent()) ?? '', /YES, DROP THIS IMPORT/, 'START OVER asks first');
  assert.equal(await window.locator('[data-import-draft]').count(), 1, 'nothing dropped on the first press');
  await startOver.click();
  await window.locator('[data-import-from]').waitFor({ timeout: 10000 });
  assert.equal(await made.count(), 1, 'the saved playlist is untouched');
  pass('RE-PICK opens without an old SAVED line; START OVER asks first, then drops only the draft');

  // m. R1205-22 HEAL A PLAYLIST: CHECK SONGS asks only on the press; FIND ANOTHER marks the gone song and finds others.
  const aliveAsks = () => matchAsks.filter((ask) => 'alive' in ask.body);
  assert.equal(aliveAsks().length, 0, 'no CHECK SONGS ask before the press (the shelf has been showing all along)');
  await page.getByRole('button', { name: 'Close IMPORT A PLAYLIST', exact: true }).click();
  const checkKey = made.locator('[data-playlist-check]');
  assert.match((await checkKey.textContent()) ?? '', /\[ CHECK SONGS \]/, 'an imported playlist has CHECK SONGS');
  assert.equal(await shelf.locator('[data-playlist="LATE NIGHT"] [data-playlist-check]').count(), 0, 'a playlist not imported has none');
  await checkKey.click();
  await made.locator('[data-playlist-checked]').waitFor({ timeout: 15000 });
  assert.equal((await made.locator('[data-playlist-checked]').textContent())?.trim(), '1 GONE', 'it says how many are gone');
  assert.equal(aliveAsks().length, 1, 'one ask for the whole playlist');
  const aliveAsk = aliveAsks()[0];
  assert.equal(aliveAsk.who, OWNER.id, 'asked signed in');
  assert.deepEqual(Object.keys(aliveAsk.body), ['alive'], 'the ask holds only the videos');
  assert.deepEqual(aliveAsk.body.alive, [id('earlyLgt', 1), id('pierSong', 4), id('slowSong', 1)], 'the playlist\'s videos, in order');
  const asksBeforeHeal = matchAsks.length;
  await made.locator('[data-playlist-find-another]').click();
  await window.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  const pierGone = sectionOf(page, 'Pier Song');
  await pierGone.locator('[data-import-gone]').waitFor({ timeout: 10000 });
  assert.match((await window.locator('[data-import-note]').textContent()) ?? '', /^1 SONG WAS GONE FROM YOUTUBE/, 'the note says what was gone');
  await page.waitForFunction(() => document.querySelectorAll('[data-import-section][data-import-state="waiting"]').length === 0, null, { timeout: 20000 });
  const healAsks = matchAsks.slice(asksBeforeHeal).flatMap((ask) => ask.body.songs ?? []);
  assert.deepEqual(healAsks.map((song) => song.title), ['Pier Song'], `only the gone song is looked for again (${JSON.stringify(healAsks.map((song) => song.title))})`);
  assert.deepEqual(await sectionTitles(page), ['Early Light', 'Pier Song', 'Slow Song'], 'the order stays');
  if (await pierGone.locator('[data-import-more]').count()) await pierGone.locator('[data-import-more]').click();
  assert.equal(await pierGone.locator(`[data-import-match="${id('pierSong', 4)}"]`).count(), 0, 'the gone video is not offered again');
  assert.equal(await pierGone.locator('[data-import-match]').count(), 4, 'the other four are offered');
  assert.equal(await sectionOf(page, 'Early Light').locator('[data-import-gone]').count(), 0, 'a song still there is not marked');
  await page.screenshot({ path: join(SHOTS, 'heal-1440.png') });
  await pierGone.locator(`[data-import-match="${id('pierSong', 2)}"] [data-import-pick]`).click();
  await window.locator('[data-import-save]').click();
  await window.locator('[data-import-from] [data-import-saved]').waitFor({ timeout: 10000 });
  const healed = await page.evaluate((owner) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.audio.library.v1') ?? '{}');
    return (all[owner]?.playlists ?? []).filter((list) => list.name === 'Harbour Picks').map((list) => list.items.map((item) => item.trackId));
  }, OWNER.id);
  assert.deepEqual(healed, [[`youtube:${id('earlyLgt', 1)}`, `youtube:${id('pierSong', 2)}`, `youtube:${id('slowSong', 1)}`]], `SAVE writes the fix in place, in order (${JSON.stringify(healed)})`);
  pass('R1205-22: CHECK SONGS asks only on the press (only the videos, signed in), says 1 GONE; FIND ANOTHER opens it with that song marked GONE and looked for again alone, the gone video never offered, the order kept; SAVE writes the fix in place');

  // A song the site never answers: the window gives up within its 30 s, says so, and offers MATCH AGAIN.
  await window.locator('[data-import-text]').fill('Lost Band - Stuck Song');
  await window.locator('[data-import-read]').click();
  await sectionOf(page, 'Stuck Song').waitFor({ timeout: 10000 });
  const asked = Date.now();
  await sectionOf(page, 'Stuck Song').locator('[data-import-failed]').waitFor({ timeout: 40000 });
  assert.ok(Date.now() - asked < STUCK_MS - 5000, 'given up on by the window, not by the cut');
  assert.match((await window.locator('[data-import-problem]').textContent()) ?? '', /THE SITE TOOK TOO LONG TO ANSWER/, 'it says the site took too long');
  assert.equal(await sectionOf(page, 'Stuck Song').locator('[data-import-failed] button').count(), 1, 'MATCH AGAIN offered');
  pass('a song the site never answers is given up on within 30 s: THE SITE TOOK TOO LONG TO ANSWER, and MATCH AGAIN');
  await context.close();

  // j. IMPORT 2's sources, in a fresh browser.
  const fresh = await open(browser);
  const p2 = fresh.page;
  await profile(p2);
  await p2.locator('[data-playlists-import]').click();
  const w2 = p2.locator('[data-dock-window="playlist-import"]');
  await w2.locator('[data-import-text]').fill('Hexham - Gridlock\nArchive Band - Old Tune');
  await w2.locator('[data-import-read]').click();
  await p2.waitForFunction(() => document.querySelectorAll('[data-import-section]').length === 2 && document.querySelectorAll('[data-import-section][data-import-state="waiting"]').length === 0, null, { timeout: 20000 });
  const grid = sectionOf(p2, 'Gridlock').locator('[data-import-match]').first();
  assert.equal(await grid.getAttribute('data-import-source'), 'debaser', "Gridlock is matched by the site's own song (the route found nothing)");
  assert.match((await grid.textContent()) ?? '', /DEBASER · Hexham · 3:07/, 'its line names the source, credit and length');
  const tune = sectionOf(p2, 'Old Tune');
  assert.match((await tune.locator('[data-import-match]').first().textContent()) ?? '', /YOUTUBE MUSIC · OFFICIAL AUDIO · Archive Band · Old Album · 3:00/, 'a YouTube Music line: source, artist, album, length');
  const ia = tune.locator('[data-import-match="ia:oldtunes:2"]');
  assert.match((await ia.textContent()) ?? '', /INTERNET ARCHIVE · Archive Band · Old Tunes 1931 · 3:02/, 'an Internet Archive line');
  await p2.screenshot({ path: join(SHOTS, 'sources-1440.png') });
  await ia.locator('[data-import-play]').click();
  await ia.locator('[data-import-play="playing"]').waitFor({ timeout: 10000 });
  await p2.waitForFunction(() => [...document.querySelectorAll('video')].some((v) => (v.currentSrc || v.src).endsWith('/api/web/audio/internet_archive/oldtunes/2')), null, { timeout: 10000 });
  assert.ok(fileAsks.includes('/api/web/audio/internet_archive/oldtunes/2'), "the Archive file plays from the site's own address for it");
  await ia.locator('[data-import-play="playing"]').click();
  await grid.locator('[data-import-play]').click();
  await p2.waitForFunction(() => [...document.querySelectorAll('video')].some((v) => (v.currentSrc || v.src).endsWith('/drive-audio/gridlock.wav')), null, { timeout: 10000 });
  await grid.locator('[data-import-play="playing"]').click();
  pass('IMPORT 2: the site\'s own song matches Gridlock (DEBASER), Old Tune shows a YOUTUBE MUSIC line with its album and an INTERNET ARCHIVE line; each file PLAYs in the floating player');
  await ia.locator('[data-import-pick]').click();
  await w2.locator('[data-import-name]').fill('Mixed Sources');
  await w2.locator('[data-import-name]').blur();
  await w2.locator('[data-import-save]').click();
  await w2.locator('[data-import-saved]').waitFor({ timeout: 10000 });
  const mixed = await p2.evaluate((owner) => {
    const all = JSON.parse(window.localStorage.getItem('debaser.audio.library.v1') ?? '{}');
    return (all[owner]?.playlists ?? []).find((list) => list.name === 'Mixed Sources')?.items.map((item) => [item.trackId, item.link?.kind ?? '', item.from?.title ?? '']) ?? [];
  }, OWNER.id);
  assert.deepEqual(mixed, [['hexham-gridlock', 'audio', 'Gridlock'], ['web:internet_archive:oldtunes:2', 'audio', 'Old Tune']], `saved by track id with a song link: ${JSON.stringify(mixed)}`);
  await p2.getByRole('button', { name: 'Close IMPORT A PLAYLIST', exact: true }).click();
  await p2.locator('[data-profile-playlists] [data-playlist="Mixed Sources"] [data-playlist-repick]').click();
  await w2.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.equal(await sectionOf(p2, 'Gridlock').locator('[data-import-match="site:hexham-gridlock"]').getAttribute('data-import-picked'), 'yes', "RE-PICK: the site's song picked");
  assert.equal(await sectionOf(p2, 'Old Tune').locator('[data-import-match="ia:oldtunes:2"]').getAttribute('data-import-picked'), 'yes', 'RE-PICK: the Archive file picked');
  pass('IMPORT 2: SAVE keeps the site song and the Archive file by their track ids with song links, and RE-PICK opens them picked');
  await fresh.context.close();

  // j2. R1206-06: a song imported before versions were kept has only its saved version; FIND OTHER VERSIONS finds the rest.
  const older = await open(browser);
  const oldId = id('pierSong', 4);
  await older.context.addInitScript(({ owner, videoId }) => {
    const item = { trackId: `youtube:${videoId}`, addedAt: '2026-12-01T00:00:00.000Z', link: { url: `https://www.youtube.com/watch?v=${videoId}`, kind: 'youtube', title: 'Pier Song (take 4)' }, from: { title: 'Pier Song', artist: 'Harbour Band' } };
    window.localStorage.setItem('debaser.audio.library.v1', JSON.stringify({ [owner.id]: { likes: [], playlists: [{ id: `${owner.id}:OLD-IMPORT`, ownerId: owner.id, name: 'Old Import', createdAt: '2026-12-01T00:00:00.000Z', items: [item] }] } }));
  }, { owner: OWNER, videoId: oldId });
  const p5 = older.page;
  await profile(p5);
  await p5.locator('[data-profile-playlists] [data-playlist="Old Import"] [data-playlist-repick]').click();
  const w5 = p5.locator('[data-dock-window="playlist-import"]');
  await w5.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  const oldPier = sectionOf(p5, 'Pier Song');
  assert.equal(await oldPier.locator('[data-import-match]').count(), 1, 'an old imported song starts with its saved version only');
  await oldPier.locator('[data-import-find-others]').click();
  await p5.waitForFunction(() => document.querySelectorAll('[data-import-section][data-import-state="waiting"]').length === 0, null, { timeout: 20000 });
  await oldPier.locator('[data-import-more]').click();
  assert.equal(await oldPier.locator('[data-import-match]').count(), 5, 'the others found join it (the saved one among them)');
  assert.equal(await oldPier.locator(`[data-import-match="${oldId}"]`).getAttribute('data-import-picked'), 'yes', 'the pick stays');
  assert.equal(await oldPier.locator('[data-import-find-others]').count(), 0, 'FIND OTHER VERSIONS goes once others are found');
  pass('R1206-06: a song imported before versions were kept starts with its saved version only; FIND OTHER VERSIONS finds the rest and the pick stays');
  await older.context.close();

  await versionsStep(browser);

  // k. build 6: a Spotify link read by the server; an Apple Music link that can't be read says the paste way.
  const linked = await open(browser);
  const p3 = linked.page;
  await profile(p3);
  await p3.locator('[data-playlists-import]').click();
  const w3 = p3.locator('[data-dock-window="playlist-import"]');
  await w3.locator('[data-import-from]').waitFor({ timeout: 20000 });
  assert.match((await w3.locator('[data-import-links-said]').textContent()) ?? '', /SPOTIFY, APPLE MUSIC, YOUTUBE.*CAN CHANGE WITHOUT WARNING.*PASTE THE SONGS/, 'FROM names the links read, the risk once, and the paste way');
  await w3.locator('[data-import-text]').fill('https://music.apple.com/us/playlist/gone-list/pl.gone00000000');
  await w3.locator('[data-import-read]').click();
  await w3.locator('[data-import-said]').waitFor({ timeout: 10000 });
  assert.equal(((await w3.locator('[data-import-said]').textContent()) ?? '').trim(), PAGE_GONE, 'a list that cannot be read says so, with the paste way');
  assert.equal(await w3.locator('[data-import-draft]').count(), 0, 'and stays at FROM');
  const asksBefore = matchAsks.length;
  await w3.locator('[data-import-text]').fill('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=0123456789abcdef');
  await w3.locator('[data-import-read]').click();
  await w3.locator('[data-import-draft]').waitFor({ timeout: 10000 });
  await p3.waitForFunction(() => document.querySelectorAll('[data-import-section]').length === 3 && document.querySelectorAll('[data-import-section][data-import-state="waiting"]').length === 0, null, { timeout: 20000 });
  assert.deepEqual(readAsks.map((ask) => [ask.who, ask.body.link]), [[OWNER.id, 'https://music.apple.com/us/playlist/pl.gone00000000'], [OWNER.id, 'spotify:playlist:37i9dQZF1DXcBWIGoYBM5M']], `the read route was asked with the reader's sign-in and only the link's parts (${JSON.stringify(readAsks)})`);
  assert.deepEqual(await sectionTitles(p3), ['Lantern Walk', 'Tide Clock', 'Salt Air'], 'one section a song from the page, in order');
  assert.equal(await w3.locator('[data-import-name]').inputValue(), 'Harbour Mix', "the list's name");
  assert.match((await w3.locator('[data-import-note]').textContent()) ?? '', /SPOTIFY'S PAGE SHOWS AT MOST 3 SONGS, SO A LONGER LIST STOPS HERE/, 'the note says the page may hold only part of the list');
  const sent = matchAsks.slice(asksBefore).flatMap((ask) => ask.body.songs ?? []);
  assert.deepEqual(sent.map((song) => [song.title, song.artists.join('|'), song.album ?? '']), [['Lantern Walk', 'Harbour Band', ''], ['Tide Clock', 'Quiet Room|Guest Singer', 'Shore Lines'], ['Salt Air', 'Pier Choir', '']], 'and each song is looked for with its artists and album');
  await p3.screenshot({ path: join(SHOTS, 'spotify-link-1440.png') });
  pass('build 6: a pasted Spotify link is read by the server (only its parts sent, the reader signed in): its name, songs in order, the partial note, matched as any list; an Apple Music list that cannot be read says so, with the paste way');
  await sleep(1200);
  await profile(p3);
  await p3.locator('[data-playlists-import]').click();
  await w3.locator('[data-import-draft]').waitFor({ timeout: 20000 });
  assert.match((await w3.locator('[data-import-note]').textContent()) ?? '', /AT MOST 3 SONGS/, 'the note after a reload');
  pass('the partial note is kept with the draft through a reload');
  await linked.context.close();

  // l. build 7: DOWNLOAD on a playlist: its file and text made in the page, a zip through the server (answered here).
  const dl = await open(browser);
  const p4 = dl.page;
  const zipAsks = [];
  const stops = [];
  const ZIP_JOB = 'zipjobzipjobzipjobzipjobzipjob01';
  const LEFT_JOB = 'zipjobzipjobzipjobzipjobzipjob02';
  let polls = 0;
  await dl.context.route('**/api/playlists/zip**', async (route) => {
    const request = route.request();
    if (request.method() === 'DELETE') {
      stops.push({ who: request.headers()['x-debaser-mock-user'] ?? null, job: new URL(request.url()).searchParams.get('job') });
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"stopped":true}' });
    }
    zipAsks.push({ who: request.headers()['x-debaser-mock-user'] ?? null, body: JSON.parse(request.postData() ?? '{}') });
    return route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job: zipAsks.length === 1 ? ZIP_JOB : LEFT_JOB }) });
  });
  await dl.context.route('**/api/web/download/jobs**', async (route) => {
    const job = new URL(route.request().url()).searchParams.get('job');
    if (job === ZIP_JOB) {
      polls += 1;
      if (polls < 3) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'working', words: 'ZIPPING SONG 1 OF 1', percent: 0 }) });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'ready', ticket: 'ticket-zip-1', name: 'LATE NIGHT.zip' }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ state: 'working', words: 'ZIPPING SONG 1 OF 1', percent: 0 }) });
  });
  await dl.context.route((url) => url.pathname === '/api/web/download' && url.searchParams.has('ticket'), (route) =>
    route.fulfill({ status: 200, headers: { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="LATE NIGHT.zip"' }, body: Buffer.from('PK\u0005\u0006' + '\u0000'.repeat(18), 'binary') }),
  );
  await profile(p4);
  const row = p4.locator('[data-profile-playlists]');
  await row.locator('[data-playlist-download]').first().click();
  await row.locator('[data-playlist-download-choices]').waitFor({ timeout: 10000 });
  assert.deepEqual(await row.locator('[data-playlist-zip]').evaluateAll((keys) => keys.map((key) => key.textContent)), ['[ ZIP OF THE SONGS ]'], 'one zip key for a list under 50 songs');
  const readSaved = async (press) => {
    const [download] = await Promise.all([p4.waitForEvent('download', { timeout: 15000 }), press()]);
    return { name: download.suggestedFilename(), text: require('node:fs').readFileSync(await download.path(), 'utf8') };
  };
  const m3u = await readSaved(() => row.locator('[data-playlist-file]').click());
  assert.equal(m3u.name, 'LATE NIGHT.m3u8', 'the playlist file is named for the list');
  assert.deepEqual(m3u.text.split('\n').filter(Boolean), ['#EXTM3U', '#PLAYLIST:LATE NIGHT', '#EXTINF:-1,Harbour Walk', `${BASE}/drive-audio/harbour-walk.mp3`], 'the .m3u8 names each song and its address');
  const txt = await readSaved(() => row.locator('[data-playlist-text]').click());
  assert.equal(txt.name, 'LATE NIGHT.txt', 'the text list is named for the list');
  assert.deepEqual(txt.text.split('\n').filter(Boolean), ['LATE NIGHT', '1. Harbour Walk', `   ${BASE}/drive-audio/harbour-walk.mp3`], 'the text list is numbered, each with its address');
  pass('build 7: [ DOWNLOAD ] on the owner\'s shelf saves the playlist file (.m3u8) and the text list, made in the page');
  const zipSaved = p4.waitForEvent('download', { timeout: 20000 });
  await row.locator('[data-playlist-zip]').click();
  await p4.waitForFunction(() => /ZIPPING SONG 1 OF 1/.test(document.querySelector('[data-playlist-download-said]')?.textContent ?? ''), null, { timeout: 10000 });
  const zipFile = await zipSaved;
  assert.equal(zipFile.suggestedFilename(), 'LATE NIGHT.zip', 'the zip is handed to the browser under the list\'s name');
  await p4.waitForFunction(() => /SENT TO YOUR BROWSER/.test(document.querySelector('[data-playlist-download-said]')?.textContent ?? ''), null, { timeout: 10000 });
  assert.deepEqual(
    zipAsks.map((ask) => [ask.who, ask.body]),
    [[OWNER.id, { name: 'LATE NIGHT', total: 1, songs: [{ title: 'Harbour Walk', source: { kind: 'site', url: `${BASE}/drive-audio/harbour-walk.mp3` }, n: 1 }], missing: [] }]],
    `the zip press carries the reader's sign-in and the list's songs, numbered (${JSON.stringify(zipAsks)})`,
  );
  pass('the zip: the press goes to /api/playlists/zip signed in; the row says ZIPPING SONG 1 OF 1, then the browser saves LATE NIGHT.zip and the row says SENT');
  await p4.keyboard.press('Control+j');
  const lines = p4.locator('[data-downloads-line]');
  await lines.first().waitFor({ timeout: 10000 });
  const said = await lines.evaluateAll((rows) => rows.map((each) => each.innerText.replace(/\s+/g, ' ')));
  assert.ok(said.length >= 3 && /LATE NIGHT · ZIP/.test(said[0]) && /SENT TO YOUR BROWSER/.test(said[0]) && said.slice(1, 3).every((line) => /LATE NIGHT · PLAYLIST FILE/.test(line)), `DOWNLOADS lists the zip and both files, newest first (${JSON.stringify(said)})`);
  await p4.screenshot({ path: join(SHOTS, 'playlist-download-1440.png') });
  pass('DOWNLOADS (Ctrl+J) lists the zip and both playlist files, newest first');
  // A zip still going when the page closes is stopped (keepalive DELETE), so SERVER doesn't fetch for nobody.
  await p4.keyboard.press('Control+j');
  await row.locator('[data-playlist-zip]').click();
  await p4.waitForFunction(() => /ZIPPING SONG 1 OF 1/.test(document.querySelector('[data-playlist-download-said]')?.textContent ?? ''), null, { timeout: 10000 });
  await sleep(500);
  // A `keepalive` request (a closing page's last word) is sent by the browser itself, where neither Playwright's routes
  // nor its request events see it, so the page's own fetch calls are recorded while its closing event is fired.
  await p4.evaluate(() => {
    const real = window.fetch.bind(window);
    window.__closingAsks = [];
    window.fetch = (input, init) => {
      if (init?.method === 'DELETE') window.__closingAsks.push({ url: String(input), keepalive: init.keepalive === true, who: init.headers?.['x-debaser-mock-user'] ?? null });
      return real(input, init);
    };
  });
  // Kept by the browser to come back to (the back/forward cache) is not leaving: nothing is sent.
  await p4.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await sleep(300);
  assert.deepEqual(await p4.evaluate(() => window.__closingAsks), [], 'a page put in the back/forward cache does not stop its zip');
  await p4.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })));
  await sleep(500);
  const closingAsks = await p4.evaluate(() => window.__closingAsks);
  assert.deepEqual(closingAsks, [{ url: `/api/playlists/zip?job=${LEFT_JOB}`, keepalive: true, who: OWNER.id }], `the page closing sends the STOP of the zip still going, kept alive past the page, signed in, and only that one (${JSON.stringify(closingAsks)}; the stand-in heard ${JSON.stringify(stops)})`);
  pass('the page closing while a zip is going sends its STOP (keepalive, signed in, that job only); a finished zip sends none');
  await dl.context.close();

  // i. phone width.
  const phone = await open(browser, { width: 390, height: 844 });
  await profile(phone.page);
  await phone.page.locator('[data-playlists-import]').click();
  await phone.page.locator('[data-import-from]').waitFor({ timeout: 20000 });
  const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await phone.page.screenshot({ path: join(SHOTS, 'from-390.png') });
  assert.ok(wide <= 1, `no sideways scroll at 390 wide (${wide}px over)`);
  pass('at 390 wide with the window open, nothing scrolls sideways');
  await phone.context.close();
}

(async () => {
  let server = null;
  let browser = null;
  try {
    if (SERVE) {
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 120 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/forum`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    if (opt('--only', '') === 'n') await versionsStep(browser);
    else await run(browser);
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
  for (const line of pageErrors.slice(0, 8)) console.log(`  page error: ${line}`);
  console.log(`\n${passed} passed, ${failed.length} failed (${offSite} requests off this computer cut). Screenshots in ${SHOTS}`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 && pageErrors.length === 0 ? 0 : 1;
})();
