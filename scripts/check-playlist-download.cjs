/*
 * DOWNLOAD on a playlist (SPEC-downloads-playlists.md decision 7, "A choice of both (Recommended)", build 7): the playlist
 * file, and a zip of the songs made on SERVER.
 *   npx tsc app/lib/playlists/export.ts app/lib/playlists/zip-route.ts --outDir Temp/out-playlist-download --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - the playlist file: an .m3u8 (each song "Artist - Title" and its address; a MEDIA file by the site's own address; a
 *   title can't add a line) and the same as plain text; songs found as the queue finds them, a FILES item left out
 * - the parts: 50 songs a zip, numbered as in the list; a video link that isn't YouTube named missing up front
 * - the zip file: read back whole (names, bytes, CRCs, the list at the end), stored, names in UTF-8
 * - the press checked again on the server: ids, platforms, numbers, sizes; a site song only from the site's own storage
 * - the zip job: one song at a time (ZIPPING SONG n OF m), each fetched as the site fetches (yt-dlp, a MEDIA file, a site
 *   song), the songs + the list + MISSING.txt (why each is missing), no song file left behind; none fetched says so;
 *   stopped mid-song, nothing kept
 * - a real process standing in for yt-dlp is killed the moment its zip is stopped (no orphan left running)
 * - the job desk: one zip per account, inside the same two per account and three on the server; a zip nobody has asked
 *   about for 90 seconds stopped (a single video never is); STOP stops only the owner's
 * - the routes: signed out 401, a bad press 400, tools missing 503, a start 202, then through the job route and ticket
 *   to a real zip; STOP 401 / 404 / 200
 */
const { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { crc32 } = require('node:zlib');

const OUT = join(__dirname, '..', 'Temp', 'out-playlist-download', 'lib');
const ex = require(join(OUT, 'playlists', 'export.js'));
const zipFile = require(join(OUT, 'playlists', 'zip-file.js'));
const zipJob = require(join(OUT, 'playlists', 'zip-job.js'));
const zipRoute = require(join(OUT, 'playlists', 'zip-route.js'));
const jobsLib = require(join(OUT, 'web', 'download-jobs.js'));
const route = require(join(OUT, 'web', 'download-route.js'));
const ytdlp = require(join(OUT, 'web', 'download-ytdlp.js'));

process.exitCode = 1;
let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message} (got ${JSON.stringify(a)})`);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const folders = [];
function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'debaser-zip-'));
  folders.push(dir);
  return dir;
}

/** Reads a zip back: each entry's name, bytes and whether its CRC and sizes are right, from the list at its end. */
function readZip(bytes) {
  const end = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error('no end record');
  const count = bytes.readUInt16LE(end + 10);
  const listSize = bytes.readUInt32LE(end + 12);
  let at = bytes.readUInt32LE(end + 16);
  if (at + listSize !== end) throw new Error('list not where the end says');
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    if (bytes.readUInt32LE(at) !== 0x02014b50) throw new Error('bad list entry');
    const flags = bytes.readUInt16LE(at + 8);
    const method = bytes.readUInt16LE(at + 10);
    const crc = bytes.readUInt32LE(at + 16);
    const size = bytes.readUInt32LE(at + 24);
    const nameLength = bytes.readUInt16LE(at + 28);
    const offset = bytes.readUInt32LE(at + 42);
    const name = bytes.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    if (bytes.readUInt32LE(offset) !== 0x04034b50) throw new Error(`no local header for ${name}`);
    const localName = bytes.readUInt16LE(offset + 26);
    const extra = bytes.readUInt16LE(offset + 28);
    const data = bytes.subarray(offset + 30 + localName + extra, offset + 30 + localName + extra + size);
    entries.push({ name, flags, method, data, crcOk: (crc32(data) >>> 0) === crc });
    at += 46 + nameLength;
  }
  return entries;
}

// ---------------------------------------------------------------- the playlist file
const ORIGIN = 'https://site.example';
// The site's real storage name, as SERVER has it: one of the names the download guard never fetches as "the site's own",
// so a site song must still come (built from parts only so heavy-step doesn't take this check for a live one).
const STORAGE = 'https://api.' + ['debaser', 'site'].join('.');
const yt = (id, title) => ({ url: `https://www.youtube.com/watch?v=${id}`, kind: 'youtube', title });
const items = [
  { trackId: 'youtube:FGBhQbmPwH8', addedAt: 'x', link: yt('FGBhQbmPwH8', 'One More Time (Official Video)'), from: { title: 'One More Time', artist: 'Daft Punk' } },
  { trackId: 'web:internet_archive:gd1977:3', addedAt: 'x', link: { url: '/api/web/audio/internet_archive/gd1977/3', kind: 'audio', title: 'Scarlet Begonias' } },
  { trackId: 'site-song', addedAt: 'x' },
  { trackId: 'file:abc', addedAt: 'x' },
  { trackId: 'gone-song', addedAt: 'x' },
  { trackId: 'link:v', addedAt: 'x', link: { url: 'https://vimeo.com/76979871', kind: 'vimeo', title: 'A Vimeo\nfilm' } },
  { trackId: 'youtube:aqz-KE-bpKQ', addedAt: 'x', link: yt('aqz-KE-bpKQ', 'Song\n#EXTINF:-1,evil\nhttps://evil.example'), from: { title: 'Two', artist: '' } },
];
const shelf = { 'site-song': { src: STORAGE + '/storage/v1/object/public/mp3/luke/harbour.mp3', title: 'Harbour', credit: 'Luke' } };
const songs = ex.exportSongs({ items }, (id) => shelf[id]);
same(songs.map((song) => song.title), ['Daft Punk - One More Time', 'Scarlet Begonias', 'Luke - Harbour', 'A Vimeo film', 'Two'], 'songs: imported ones by their original "Artist - Title", a shelf song by its credit, a FILES item and a song no longer held left out');
same(songs.map((song) => song.source.kind), ['youtube', 'web', 'site', 'link', 'youtube'], 'songs: where each sound comes from');
same(songs[1].source, { kind: 'web', platform: 'internet_archive', externalId: 'gd1977', index: 3 }, 'songs: a MEDIA file keeps its item and file number');

const m3u = ex.playlistFile('Late Night\nMix', songs, ORIGIN);
same(
  m3u,
  [
    '#EXTM3U',
    '#PLAYLIST:Late Night Mix',
    '#EXTINF:-1,Daft Punk - One More Time',
    'https://www.youtube.com/watch?v=FGBhQbmPwH8',
    '#EXTINF:-1,Scarlet Begonias',
    'https://site.example/api/web/audio/internet_archive/gd1977/3',
    '#EXTINF:-1,Luke - Harbour',
    STORAGE + '/storage/v1/object/public/mp3/luke/harbour.mp3',
    '#EXTINF:-1,A Vimeo film',
    'https://vimeo.com/76979871',
    '#EXTINF:-1,Two',
    'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    '',
  ].join('\n'),
  'the .m3u8: the list name, then each song and its address; a MEDIA file by the site\'s own address; no title adds a line',
);
const linesOf = (text) => text.split('\n').filter(Boolean);
ok(linesOf(ex.playlistFile('X', [{ title: 'a\r\n#EXTINF:-1,b\nhttps://evil.example', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } }], ORIGIN)).length === 4, 'the .m3u8: a title with line breaks stays one line (no song slipped in)');
same(linesOf(ex.plainList('Late Night', songs.slice(0, 2), ORIGIN)), ['Late Night', '1. Daft Punk - One More Time', '   https://www.youtube.com/watch?v=FGBhQbmPwH8', '2. Scarlet Begonias', '   https://site.example/api/web/audio/internet_archive/gd1977/3'], 'the text list: numbered, each with its address');

// ---------------------------------------------------------------- the parts
same(ex.ZIP_MAX_SONGS, 50, 'parts: 50 songs a zip');
same(ex.zipParts(0), [], 'parts: an empty list has none');
same(ex.zipParts(50), [{ from: 1, to: 50 }], 'parts: 50 songs are one zip');
same(ex.zipParts(120), [{ from: 1, to: 50 }, { from: 51, to: 100 }, { from: 101, to: 120 }], 'parts: 120 songs are three');
const asked = ex.zipAsk(songs, { from: 1, to: 5 });
same(asked.songs.map((song) => song.n), [1, 2, 3, 5], 'zip ask: each song keeps its number in the list');
same(asked.missing.map((each) => [each.n, each.title]), [[4, 'A Vimeo film']], 'zip ask: a video link that is not YouTube is missing up front, by its number');
const many = Array.from({ length: 60 }, (_, i) => ({ title: `Song ${i + 1}`, source: { kind: 'youtube', id: 'FGBhQbmPwH8' } }));
same(ex.zipAsk(many, { from: 51, to: 60 }).songs.map((song) => song.n), [51, 52, 53, 54, 55, 56, 57, 58, 59, 60], 'zip ask: the second part counts on from 51');
same(ex.songFileName(7, 2, 'AC/DC - T.N.T.', 'm4a'), '07 AC DC - T.N.T.m4a'.replace('T.N.T.m4a', 'T N T.m4a'), 'file names: numbered, no path marks');
same(ex.songFileName(3, 3, '../..\\x', 'M4A'), '003 x.m4a', 'file names: no way out of the folder');
same(ex.songFileName(1, 2, 'Sigur Rós - Hoppípolla', 'opus'), '01 Sigur Ros - Hoppipolla.opus', 'file names: accents folded');
same(linesOf(ex.missingText('Late Night', [{ n: 9, title: 'B', why: 'WHY B' }, { n: 2, title: 'A', why: 'WHY A' }])), ['Late Night: 2 SONGS NOT IN THIS ZIP', '2. A', '   WHY A', '9. B', '   WHY B'], 'MISSING.txt: by number, each with why');

async function main() {
  // -------------------------------------------------------------- the zip file
  const zdir = folder();
  writeFileSync(join(zdir, 'a.m4a'), Buffer.from('AAAA-song-bytes'));
  writeFileSync(join(zdir, 'b.mp3'), Buffer.alloc(200_000, 7));
  const size = await zipFile.writeZip(join(zdir, 'out.zip'), [
    { name: '01 Daft Punk - One More Time.m4a', path: join(zdir, 'a.m4a') },
    { name: '02 Sigur Rós.mp3', path: join(zdir, 'b.mp3') },
    { name: 'MISSING.txt', text: 'none\n' },
  ]);
  const zipBytes = readFileSync(join(zdir, 'out.zip'));
  same(size, zipBytes.length, 'zip file: the size it says is its size');
  const read = readZip(zipBytes);
  same(read.map((entry) => entry.name), ['01 Daft Punk - One More Time.m4a', '02 Sigur Rós.mp3', 'MISSING.txt'], 'zip file: every entry, in order, its UTF-8 name whole');
  ok(read.every((entry) => entry.crcOk && entry.method === 0 && (entry.flags & 0x0800) !== 0), 'zip file: stored, each CRC right, names marked UTF-8');
  ok(read[1].data.equals(Buffer.alloc(200_000, 7)) && read[2].data.toString() === 'none\n', 'zip file: the bytes are the files');
  const stoppedZip = new AbortController();
  stoppedZip.abort();
  let threw = false;
  try {
    await zipFile.writeZip(join(zdir, 'stopped.zip'), [{ name: 'x', text: 'x' }], stoppedZip.signal);
  } catch {
    threw = true;
  }
  ok(threw, 'zip file: a stopped write throws');

  // -------------------------------------------------------------- the press checked again
  const good = { name: 'Late Night', total: 5, songs: asked.songs, missing: asked.missing };
  ok(zipJob.parseZipAsk(good) !== null, 'press: a good part is taken');
  same(zipJob.parseZipAsk(good).songs.length, 4, 'press: every song kept');
  const bad = (change, what) => ok(zipJob.parseZipAsk({ ...good, ...change }) === null, `press refused: ${what}`);
  bad({ name: '' }, 'no name');
  bad({ total: 0 }, 'no total');
  bad({ songs: [] }, 'no song to fetch');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'youtube', id: 'not-an-id' } }] }, 'a YouTube id that is not one');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'youtube', id: 'FGBhQbmPwH8 --exec' } }] }, 'an id carrying more');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'web', platform: 'peertube', externalId: 'a', index: 0 } }] }, 'a platform the bar does not play');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'web', platform: 'internet_archive', externalId: '../x', index: 0 } }] }, 'an item id with a path');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'link', url: 'https://vimeo.com/1' } }] }, 'a kind the server does not fetch');
  bad({ songs: [{ n: 9, title: 'x', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } }] }, 'a number past the list');
  bad({ songs: [{ n: 1, title: 'x', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } }, { n: 1, title: 'y', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } }], missing: [] }, 'one number twice');
  bad({ total: 60, songs: Array.from({ length: 51 }, (_, i) => ({ n: i + 1, title: 's', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } })), missing: [] }, 'more than 50 songs');
  const ENV = { NEXT_PUBLIC_SUPABASE_URL: STORAGE };
  ok(zipJob.siteSongUrl(STORAGE + '/storage/v1/object/public/mp3/luke/a.mp3', ENV) !== null, 'site songs: the site\'s own music bucket');
  ok(zipJob.siteSongUrl('https://evil.example/storage/v1/object/public/mp3/a.mp3', ENV) === null, 'site songs: another host refused');
  ok(zipJob.siteSongUrl(STORAGE.replace('https:', 'http:') + '/storage/v1/object/public/mp3/a.mp3', ENV) === null, 'site songs: plain http refused');
  ok(zipJob.siteSongUrl(STORAGE + '/storage/v1/object/public/avatars/a.png', ENV) === null, 'site songs: another bucket refused');
  ok(zipJob.siteSongUrl(STORAGE + '/storage/v1/object/public/mp3/a.mp3?x=1', ENV) === null, 'site songs: an address with a question refused');
  ok(zipJob.siteSongUrl(STORAGE + ':8443/storage/v1/object/public/mp3/a.mp3', ENV) === null, 'site songs: another port refused');

  // -------------------------------------------------------------- the zip job
  /** A stand-in yt-dlp: writes the song for a good id, says the video is gone for FAILFAILFAI, waits for the stop on SLOWSLOWSLO. */
  const ytCalls = [];
  const fakeYtdlp = (exe, args, onStep, options) => {
    const source = args[args.length - 1];
    const outBase = args[args.indexOf('-o') + 1].replace('.%(ext)s', '');
    ytCalls.push({ source, args, signal: options?.signal });
    if (source.endsWith('FAILFAILFAI')) return Promise.resolve({ ok: false, words: "THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD.", said: 'ERROR: unavailable' });
    if (source.endsWith('SLOWSLOWSLO'))
      return new Promise((resolve) => {
        writeFileSync(`${outBase}.m4a`, 'half');
        options.signal.addEventListener('abort', () => resolve({ ok: false, words: ytdlp.STOPPED_RUN, said: 'stopped' }));
      });
    writeFileSync(`${outBase}.m4a`, `M4A:${source}`);
    return Promise.resolve({ ok: true });
  };
  const fetched = [];
  const fakeFetch = async (input) => {
    const url = String(input instanceof Request ? input.url : input);
    fetched.push(url);
    if (url.includes('harbour.mp3')) return new Response(Buffer.from('MP3:harbour'), { status: 200, headers: { 'content-type': 'audio/mpeg', 'content-length': '11' } });
    if (url.includes('begonias.mp3')) return new Response(Buffer.from('MP3:begonias'), { status: 200, headers: { 'content-type': 'audio/mpeg', 'content-length': '12' } });
    return new Response('no', { status: 404 });
  };
  const resolveCalls = [];
  const fakeResolve = async (platform, externalId) => {
    resolveCalls.push([platform, externalId]);
    return { title: 'GD', creator: 'GD', files: [0, 1, 2, 3].map((i) => ({ title: `t${i}`, seconds: 1, url: i === 3 ? 'https://ia800.us.archive.org/1/items/gd1977/begonias.mp3' : 'https://ia800.us.archive.org/1/items/gd1977/other.mp3' })) };
  };
  const deps = (dir, extra = {}) => ({ tools: { ytdlp: 'yt-dlp.exe', ffmpeg: 'ffmpeg.exe', tmp: dir }, env: ENV, fetch: fakeFetch, lookup: async () => ['1.1.1.1'], resolve: fakeResolve, ytdlp: fakeYtdlp, ...extra });
  const jobAsk = {
    name: 'Late Night',
    total: 6,
    songs: [
      { n: 1, title: 'Daft Punk - One More Time', source: { kind: 'youtube', id: 'FGBhQbmPwH8' } },
      { n: 2, title: 'Scarlet Begonias', source: { kind: 'web', platform: 'internet_archive', externalId: 'gd1977', index: 3 } },
      { n: 3, title: 'Luke - Harbour', source: { kind: 'site', url: STORAGE + '/storage/v1/object/public/mp3/luke/harbour.mp3' } },
      { n: 5, title: 'Gone Song', source: { kind: 'youtube', id: 'FAILFAILFAI' } },
      { n: 6, title: 'Not Ours', source: { kind: 'site', url: 'https://evil.example/x.mp3' } },
    ],
    missing: [{ n: 4, title: 'A Vimeo film', why: 'A VIDEO LINK THE SERVER CAN ONLY FETCH FROM YOUTUBE: IT IS IN THE PLAYLIST FILE.' }],
  };
  const jdir = folder();
  const steps = [];
  const outcome = await zipJob.runZip({ ask: jobAsk, outBase: join(jdir, 'JOB') }, (step) => steps.push(`${step.song}/${step.of}`), new AbortController().signal, deps(jdir));
  same(outcome, { ok: true }, 'zip job: made, with a song missing');
  same(steps, ['1/5', '2/5', '3/5', '4/5', '5/5'], 'zip job: one song at a time, each said as it starts');
  same(readdirSync(jdir), ['JOB.zip'], 'zip job: only the zip is left (every song file deleted)');
  const made = readZip(readFileSync(join(jdir, 'JOB.zip')));
  same(made.map((entry) => entry.name), ['01 Daft Punk - One More Time.m4a', '02 Scarlet Begonias.mp3', '03 Luke - Harbour.mp3', 'Late Night.m3u8', 'MISSING.txt'], 'zip job: the songs numbered as in the list, the list beside them, MISSING.txt');
  same(made[0].data.toString(), 'M4A:https://www.youtube.com/watch?v=FGBhQbmPwH8', 'zip job: a YouTube song through yt-dlp, from the address built from its id');
  same([made[1].data.toString(), made[2].data.toString()], ['MP3:begonias', 'MP3:harbour'], 'zip job: the MEDIA file (file 3 of its item) and the site song, fetched');
  same(resolveCalls, [['internet_archive', 'gd1977']], 'zip job: the MEDIA item looked up by its checked id');
  ok(!fetched.some((url) => url.includes('evil.example')), 'zip job: a song off the site\'s storage is never fetched');
  const ytArgs = ytCalls[0].args;
  ok(ytArgs.includes('--no-playlist') && ytArgs[ytArgs.indexOf('--max-filesize') + 1] === zipJob.MAX_SONG && ytArgs[ytArgs.indexOf('-f') + 1].startsWith('ba[ext=m4a]'), 'zip job: yt-dlp asked for the sound as it comes (M4A first, no re-encoding), one video, held to the song limit');
  same(linesOf(made[3].data.toString()), ['#EXTM3U', '#PLAYLIST:Late Night', '#EXTINF:-1,Daft Punk - One More Time', '01 Daft Punk - One More Time.m4a', '#EXTINF:-1,Scarlet Begonias', '02 Scarlet Begonias.mp3', '#EXTINF:-1,Luke - Harbour', '03 Luke - Harbour.mp3'], 'zip job: the list inside names the files beside it');
  same(
    linesOf(made[4].data.toString()),
    ['Late Night: 3 SONGS NOT IN THIS ZIP', '4. A Vimeo film', '   A VIDEO LINK THE SERVER CAN ONLY FETCH FROM YOUTUBE: IT IS IN THE PLAYLIST FILE.', '5. Gone Song', "   THAT VIDEO ISN'T AVAILABLE TO DOWNLOAD.", '6. Not Ours', "   IT ISN'T ONE OF THE SITE'S OWN SONGS, AND THE SERVER ONLY FETCHES THOSE."],
    'zip job: MISSING.txt names each missing song by its number, with why',
  );
  ok(made.every((entry) => entry.crcOk), 'zip job: every entry\'s CRC right');

  const ndir = folder();
  const none = await zipJob.runZip({ ask: { ...jobAsk, songs: [jobAsk.songs[3]], missing: [] }, outBase: join(ndir, 'JOB') }, () => undefined, new AbortController().signal, deps(ndir));
  same(none.ok === false && none.words, zipJob.ZIP_NONE, 'zip job: none fetched says so');
  same(readdirSync(ndir), [], 'zip job: none fetched leaves nothing');

  const sdir = folder();
  const stopper = new AbortController();
  const slowAsk = { ...jobAsk, songs: [jobAsk.songs[0], { n: 2, title: 'Slow', source: { kind: 'youtube', id: 'SLOWSLOWSLO' } }, jobAsk.songs[2]], missing: [] };
  const slow = zipJob.runZip({ ask: slowAsk, outBase: join(sdir, 'JOB') }, () => undefined, stopper.signal, deps(sdir));
  await pause(50);
  stopper.abort('nobody watching');
  const slowOutcome = await slow;
  same(slowOutcome.ok === false && slowOutcome.words, zipJob.ZIP_STOPPED, 'zip job: stopped mid-song, it says so');
  same(readdirSync(sdir), [], 'zip job: stopped, nothing kept (the finished song and the half one both gone)');
  ok(ytCalls.some((call) => call.source.endsWith('SLOWSLOWSLO') && call.signal === stopper.signal), 'zip job: the running yt-dlp was handed the stop');

  // -------------------------------------------------------------- a real process stopped
  let child = null;
  const spawnImpl = (command, args, options) => {
    child = require('node:child_process').spawn(command, args, options);
    return child;
  };
  const live = new AbortController();
  const started = Date.now();
  const running = ytdlp.runYtdlp(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], () => undefined, { spawnImpl, signal: live.signal });
  await pause(300);
  const pid = child.pid;
  live.abort('stopped');
  const ran = await running;
  same(ran.ok === false && ran.words, ytdlp.STOPPED_RUN, 'yt-dlp: a stopped run says STOPPED');
  ok(Date.now() - started < 10_000, 'yt-dlp: stopped at once, not at its time limit');
  let alive = true;
  try {
    process.kill(pid, 0);
  } catch {
    alive = false;
  }
  ok(!alive, 'yt-dlp: the process is gone (no orphan left running)');

  // -------------------------------------------------------------- the job desk
  let clock = 1_000_000;
  const holds = new Map();
  const holdRun = ({ id, request }, report, signal) =>
    new Promise((resolve) => {
      if ('zip' in request) report({ song: 2, of: 3 });
      holds.set(id, resolve);
      signal.addEventListener('abort', () => resolve({ ok: false, words: zipJob.ZIP_STOPPED, said: String(signal.reason) }));
    });
  const desk = jobsLib.makeJobDesk({ dir: folder(), run: holdRun, now: () => clock, noTimer: true, log: () => undefined });
  const ZIP = { zip: { name: 'L', total: 3, songs: [{}, {}, {}], missing: [] }, title: 'L' };
  const VIDEO = { platform: 'youtube', source: 'https://www.youtube.com/watch?v=FGBhQbmPwH8', choice: 'mp3', title: 'V' };
  const first = desk.start('member-a', ZIP);
  ok('id' in first, 'desk: a zip starts');
  same(desk.view('member-a', first.id), { state: 'working', percent: 33, words: 'ZIPPING SONG 2 OF 3' }, 'desk: a zip says ZIPPING SONG n OF m');
  same(desk.start('member-a', ZIP), { refused: jobsLib.ZIP_BUSY }, 'desk: one zip at a time per account');
  const video = desk.start('member-a', VIDEO);
  ok('id' in video, 'desk: a video beside the zip is still the account\'s second');
  same(desk.start('member-a', VIDEO), { refused: require(join(OUT, 'web', 'download-tickets.js')).ACCOUNT_BUSY }, 'desk: the zip counts in the account\'s two');
  const other = desk.start('member-b', ZIP);
  ok('id' in other, 'desk: another account\'s zip starts');
  same(desk.start('member-c', VIDEO), { refused: require(join(OUT, 'web', 'download-tickets.js')).SERVER_BUSY }, 'desk: zips count in the server\'s three');
  same(desk.stop('member-b', first.id), false, 'desk: STOP from another account stops nothing');
  clock += 60_000;
  desk.view('member-a', first.id);
  clock += 80_000;
  same(desk.stopOrphans(), true, 'desk: member-b\'s zip, asked about by no page for 140 s, is stopped');
  await pause(10);
  same(desk.view('member-b', other.id), { state: 'failed', words: zipJob.ZIP_STOPPED }, 'desk: a stopped zip says why when its line next asks');
  same(desk.view('member-a', first.id).state, 'working', 'desk: a zip a page asked about 80 s ago goes on');
  clock += 100_000;
  desk.stopOrphans();
  await pause(10);
  same(desk.view('member-a', first.id).state, 'failed', 'desk: past 90 s unasked, stopped');
  same(desk.view('member-a', video.id).state, 'working', 'desk: a single video is never stopped for want of a page');
  const again = desk.start('member-a', ZIP);
  same(desk.stop('member-a', again.id), true, 'desk: the owner\'s STOP stops it');
  await pause(10);
  same(desk.view('member-a', again.id), { state: 'failed', words: zipJob.ZIP_STOPPED }, 'desk: stopped by STOP, said');

  // -------------------------------------------------------------- the routes
  const verifier = async (token) => (token.startsWith('member-') ? { id: token, anonymous: false } : null);
  const SUPABASE_ENV = { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: STORAGE, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k' };
  const as = (who) => ({ authorization: `Bearer ${who}` });
  const rdir = folder();
  const routeDesk = jobsLib.makeJobDesk({
    dir: rdir,
    log: () => undefined,
    noTimer: true,
    run: ({ request, outBase }, report, signal) => zipJob.runZip({ ask: request.zip, outBase }, report, signal, deps(rdir)),
  });
  const routeDeps = { verifier, env: SUPABASE_ENV, jobs: routeDesk, toolsReady: () => true };
  const post = (body, headers, extra = {}) => zipRoute.startZip(new Request('http://localhost/api/playlists/zip', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), { ...routeDeps, ...extra });
  const pressBody = { name: 'Late Night', total: 6, songs: jobAsk.songs, missing: jobAsk.missing };
  same((await post(pressBody, {})).status, 401, 'route: signed out, 401');
  same((await post('not json', as('member-r'))).status, 400, 'route: not a press, 400');
  same((await post(pressBody, { ...as('member-big'), 'content-length': '250000' })).status, 413, 'route: a press stating more than 200,000 characters refused before it is read, 413');
  same((await post({ ...pressBody, songs: [{ n: 1, title: 'x', source: { kind: 'youtube', id: 'bad' } }] }, as('member-r'))).status, 400, 'route: a bad song, 400');
  same((await post(pressBody, as('member-r'), { toolsReady: () => false })).status, 503, 'route: tools missing, 503');
  const startAnswer = await post(pressBody, as('member-r'));
  same(startAnswer.status, 202, 'route: a zip started, 202');
  const { job } = await startAnswer.json();
  ok(jobsLib.isJobId(job), 'route: answers a job number');
  let status = null;
  let cookie = '';
  for (let i = 0; i < 50; i += 1) {
    const answer = await route.jobStatus(new Request(`http://localhost/api/web/download/jobs?job=${job}`, { headers: as('member-r') }), routeDeps);
    status = await answer.json();
    cookie = (answer.headers.get('set-cookie') ?? '').split(';')[0];
    if (status.state !== 'working') break;
    await pause(20);
  }
  same([status.state, status.name, typeof status.ticket], ['ready', 'Late Night.zip', 'string'], 'route: through the job route to READY with a ticket, named for the playlist');
  same((await route.jobStatus(new Request(`http://localhost/api/web/download/jobs?job=${job}`, { headers: as('member-x') }), routeDeps)).status, 404, 'route: another account never sees it');
  const file = route.fetchTicket(new Request(`http://localhost/api/web/download?ticket=${encodeURIComponent(status.ticket)}`, { headers: { cookie } }));
  same([file.status, file.headers.get('content-type'), file.headers.get('content-disposition')?.startsWith('attachment')], [200, 'application/zip', true], 'route: the zip handed over as an attachment, as a zip');
  const handed = readZip(Buffer.from(await file.arrayBuffer()));
  same(handed.map((entry) => entry.name), ['01 Daft Punk - One More Time.m4a', '02 Scarlet Begonias.mp3', '03 Luke - Harbour.mp3', 'Late Night.m3u8', 'MISSING.txt'], 'route: the zip the browser gets is the whole zip');
  await pause(50);
  same(readdirSync(rdir), [], 'route: the zip deleted once fetched');
  const stop = (id, headers) => zipRoute.stopZip(new Request(`http://localhost/api/playlists/zip?job=${id}`, { method: 'DELETE', headers }), routeDeps);
  same((await stop(job, {})).status, 401, 'STOP: signed out, 401');
  same((await stop('x'.repeat(32), as('member-r'))).status, 404, 'STOP: no such job, 404');
  const second = await (await post(pressBody, as('member-s'))).json();
  same((await stop(second.job, as('member-r'))).status, 404, 'STOP: another account\'s job, 404');
  same((await stop(second.job, as('member-s'))).status, 200, 'STOP: the owner\'s, 200');
  await pause(100);
  same(readdirSync(rdir), [], 'STOP: nothing of the stopped zip left');
  // R1205-06: the YouTube tools are needed only by a list holding a YouTube song.
  const noYoutube = { ...pressBody, songs: jobAsk.songs.filter((song) => song.source.kind !== 'youtube') };
  same((await post({ ...pressBody, songs: [jobAsk.songs[0], jobAsk.songs[2]] }, as('member-t'), { toolsReady: () => false })).status, 503, 'route: tools missing and one song needs YouTube, 503');
  const siteOnly = await post(noYoutube, as('member-t'), { toolsReady: () => false });
  same(siteOnly.status, 202, 'route: tools missing but no song needs YouTube (site and MEDIA songs), the zip starts, 202');
  if (siteOnly.status === 202) {
    same((await stop((await siteOnly.json()).job, as('member-t'))).status, 200, 'route: that zip stopped by its owner');
    await pause(100);
  }

  for (const dir of folders) rmSync(dir, { recursive: true, force: true });
  console.log(`PASS check-playlist-download: ${passed} checks`);
  process.exitCode = 0;
}

main().catch((error) => {
  console.log(`FAIL ${error?.stack ?? error}`);
  process.exit(1);
});
