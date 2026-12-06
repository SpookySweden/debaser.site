/*
 * check-export-job: DOWNLOAD MY THINGS, the SERVER job (SPEC-download-my-things.md push 2; app/lib/export/export-job.ts,
 * export-files.ts, zip-stream.ts, export-route.ts, export-boot.ts). Runs the job and its routes, never reads its words.
 *   npx tsc app/lib/export/export-route.ts app/lib/export/export-boot.ts app/lib/playlists/zip-file.ts --outDir Temp/out-export-job --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * A. only the member's own data (the coordinator's add 1): a second account with rows, uploads and private things beside
 *    A's; none of them reaches A's zip, by id and by bytes; a row of A's pointing into B's folder is left out, unfetched
 * B. upload addresses built from bucket + path only: a lookalike host, a userinfo, a query, an encoded `..`, a bucket off
 *    the list, a leading `/`, another's folder all land on the left-out list and are never fetched; no key is ever sent
 * C. zip names: `..`, `\`, `:`, a leading `/`, control characters and duplicates (case aside) refused, by the playlist
 *    zip's writeZip and the export's stream alike; a stream that breaks mid-entry is cut back and the zip still opens
 * D. once a day counted at the last byte (add 1, option A): a fetch broken part way deletes the file and the next press
 *    is allowed; read to its end, the next press says when; a 4th build in an hour refused
 * E. disk (add 4 and add 3): under 10 GB free refused, and a full 3.5 GB zip that would take it under 10 GB refused, with
 *    the fixed words; free space falling mid-build stops it with the same words; the folder cap counts export files
 *    (and the downloads' tmp folder beside them)
 * F. the start-up sweep removes a 31-minute export file with no job started, leaves a fresh one and anything not its own;
 *    register() (instrumentation.ts, which the site waits for) returns at once, no promise, the sweep after it; a boot
 *    module or sweep that throws is one log line, never an unhandled failure; nothing at all on the edge runtime
 * G. the token: a sentinel token appears in no log, poll body, job JSON or zip, and the desk holds none once built
 * H. deadlines: the transfer deadline frees the place and deletes the file (no day counted); a build nobody asks about
 *    for 90 s is stopped and its files go; the build deadline stops a slow build
 * I. tickets: no cookie, another ticket's cookie, a second fetch all refused; guests and visitors refused; every answer
 *    carries the three no-store headers
 * J. memory (add 3, the bound measured): a 300 MB upload streamed into the zip in a child process keeps its memory
 *    within 150 MB of where it started
 * Red first: scripts/red-export-job.cjs (the lane's planted bugs).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = process.env.EXPORT_JOB_OUT || path.join(ROOT, 'Temp', 'out-export-job');
const lib = (file) => require(path.join(OUT, file));
const contents = lib('lib/export/contents.js');
const mock = lib('lib/export/mock-export.js');
const files = lib('lib/export/export-files.js');
const job = lib('lib/export/export-job.js');
const zipStream = lib('lib/export/zip-stream.js');
const route = lib('lib/export/export-route.js');
const boot = lib('lib/export/export-boot.js');
const zipFile = lib('lib/playlists/zip-file.js');

process.exitCode = 1;
let passed = 0;
async function step(what, run) {
  await run();
  passed += 1;
  console.log(`  ok   ${what}`);
}

const A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const B = mock.MOCK_EXPORT_OTHER;
const STORE = 'https://store.test';
const PUBLIC = `${STORE}/storage/v1/object/public/`;
const GB = 1024 ** 3;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const folderOf = (id) => files.ownFolder(id);

/** A's tables (with B beside), on the check's storage host, plus B's private things and odd rows of A's. */
function tables(me) {
  const t = mock.mockExportTables(me);
  const swap = (value) => (typeof value === 'string' ? value.replace(mock.MOCK_STORAGE, STORE) : value);
  for (const rows of Object.values(t)) for (const row of rows) for (const key of Object.keys(row)) row[key] = swap(row[key]);
  t.user_history.push({ person: B, kind: 'song', ref: 'b-secret', title: 'B-HISTORY-SECRET', action: 'played', first_at: 'x', last_at: 'x' });
  t.beatbox_songs.push({ id: 'b-beat', owner: B, title: 'B-BEAT-SECRET', song: '{}', created_at: 'x', updated_at: 'x' });
  t.book_highlights = [{ id: 'b-highlight', person: B, book_ref: 'b', quote: 'B-HIGHLIGHT-SECRET', created_at: 'x' }];
  t.profile_avatar_versions.push(
    { id: 'odd-lookalike', user_id: me, version: 2, src: `https://store.test.evil/storage/v1/object/public/avatars/${folderOf(me)}/x.png` },
    { id: 'odd-userinfo', user_id: me, version: 3, src: `https://evil.com@store.test/storage/v1/object/public/avatars/${folderOf(me)}/x.png` },
    { id: 'odd-query', user_id: me, version: 4, src: `${PUBLIC}avatars/${folderOf(me)}/x.png?token=1` },
    { id: 'odd-encoded', user_id: me, version: 5, src: `${PUBLIC}avatars/${folderOf(me)}/..%2f${folderOf(B)}/avatar-v1-20261201120000.png` },
    { id: 'odd-bucket', user_id: me, version: 6, src: `${PUBLIC}seen/${folderOf(me)}/x.png` },
    { id: 'odd-dots', user_id: me, version: 7, src: `${PUBLIC}avatars/${folderOf(me)}/%2e%2e/x.png` },
  );
  t.profile_characters.push({ person: me, character_id: 'odd-strip', mood: 'x', strip: `/${folderOf(me)}/x.png`, sheet: {}, baked_at: 'x' });
  return t;
}
const gatherFrom = (make) => (member) => contents.gatherMyThings(mock.createMockExportReader(make(member.id)), member);

/** The storage stand-in: records every address asked for; serves the mock's file bytes for its own host only. */
function storage({ slowMs = 0, failWith = null, freeHook = null } = {}) {
  const asked = [];
  const inits = [];
  return {
    asked,
    inits,
    base: STORE,
    async fetch(url, signal) {
      asked.push(url);
      inits.push(signal);
      if (freeHook) freeHook(asked.length);
      if (slowMs > 0) await new Promise((resolve, reject) => { const timer = setTimeout(resolve, slowMs); signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('aborted')); }); });
      if (failWith) throw new Error(failWith);
      if (!url.startsWith(PUBLIC)) return new Response('no', { status: 404 });
      return new Response(mock.mockFileBytes(decodeURIComponent(url.slice(PUBLIC.length))), { status: 200 });
    },
  };
}

/** Reads a stored zip: its names and bytes, each checked against its CRC. */
function readZip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  assert.ok(end >= 0, 'the zip has its end record');
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const out = new Map();
  for (let i = 0; i < count; i += 1) {
    assert.equal(buffer.readUInt32LE(at), 0x02014b50, 'a central entry');
    const crc = buffer.readUInt32LE(at + 16);
    const size = buffer.readUInt32LE(at + 24);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    assert.equal(buffer.readUInt32LE(local), 0x04034b50, `a local header for ${name}`);
    assert.equal(buffer.readUInt32LE(local + 14), crc, `${name}: the local header's checksum was filled in`);
    const localName = buffer.readUInt16LE(local + 26);
    const data = buffer.subarray(local + 30 + localName, local + 30 + localName + size);
    assert.equal(zlib.crc32(data) >>> 0, crc >>> 0, `${name}: its bytes match its checksum`);
    out.set(name, data);
    at += 46 + nameLength;
  }
  return out;
}

const NEVER = ['cache-control', 'cdn-cache-control', 'x-content-type-options'];
const answers = [];
function kept(response) {
  answers.push(response);
  return response;
}
async function body(response) {
  return JSON.parse(await kept(response).text());
}

const tokens = new Map();
const verifier = async (token) => tokens.get(token) ?? null;
const ENV = { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: STORE, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public', NODE_ENV: 'production' };
let ip = 0;
function ask(method, query, token, extra = {}) {
  ip += 1;
  const headers = { 'cf-connecting-ip': `10.0.0.${ip % 250}`, ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra };
  return new Request(`http://localhost/api/account/export${query}`, { method, headers, ...(method === 'POST' ? { body: '{}' } : {}) });
}
function member(id, token = `token-${id}`) {
  tokens.set(token, { id, anonymous: false });
  return token;
}

async function untilReady(desk, token, id, clock) {
  for (let i = 0; i < 400; i += 1) {
    const view = await body(await route.exportStatus(ask('GET', `?job=${id}`, token), { verifier, env: ENV, desk }));
    if (view.state !== 'working') return view;
    if (clock) clock.at += 10;
    await pause(5);
  }
  throw new Error('the job never finished');
}

async function fetchAll(answer) {
  return Buffer.from(await kept(answer).arrayBuffer());
}

function cookieFrom(response) {
  const set = response.headers.get('set-cookie') ?? '';
  return set.split(';')[0];
}

function makeDesk(over = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'export-job-'));
  const clock = { at: 1_000_000 };
  const lines = [];
  const store = over.store ?? storage();
  const desk = job.makeExportDesk({
    dir,
    gather: over.gather ?? gatherFrom(tables),
    storage: store,
    now: () => clock.at,
    log: (line) => lines.push(line),
    freeBytes: over.freeBytes ?? (() => 100 * GB),
    noTimer: over.noTimer ?? true,
    ...over.options,
  });
  return { desk, dir, clock, lines, store };
}

async function runToZip(d, token) {
  const started = await body(await route.startExport(ask('POST', '', token), { verifier, env: ENV, desk: d.desk }));
  assert.ok(started.job, `started: ${JSON.stringify(started)}`);
  const ready = await untilReady(d.desk, token, started.job, d.clock);
  assert.equal(ready.state, 'ready', `ready: ${JSON.stringify(ready)}`);
  return ready;
}

(async () => {
  console.log('check-export-job');

  await step('A. only the member\'s own data: B\'s rows, uploads and private things never reach A\'s zip, by id or by bytes', async () => {
    const d = makeDesk();
    const token = member(A);
    const ready = await runToZip(d, token);
    const response = route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: cookieFrom(answers[answers.length - 1]) }));
    const zip = await fetchAll(response);
    const entries = readZip(zip);
    const data = entries.get('data/my-things.json').toString('utf8');
    for (const secret of ['mock-reply-theirs', 'THEIR REPLY UNDER YOURS.', 'mock-line-theirs', 'THEIR LINE.', 'THEIR WORDS.', 'mock-picture-theirs', 'mock-song-theirs', 'mock-upload-theirs', 'THEIR DRAWING', 'B-HISTORY-SECRET', 'B-BEAT-SECRET', 'B-HIGHLIGHT-SECRET', 'NOT IN YOUR FILE.']) {
      assert.ok(!data.includes(secret), `B's ${secret} is not in A's data`);
    }
    for (const bPath of [`avatars/${folderOf(B)}/avatar-v1-20261201120000.png`, `mp3/${folderOf(B)}/their-song-20261202120000.mp3`, `images/${folderOf(B)}/image-theirs-20261203120000.png`, `images/${folderOf(B)}/image-their-drawing-20261203120000.png`]) {
      assert.ok(!zip.includes(Buffer.from(mock.mockFileBytes(bPath))), `the bytes of B's ${bPath} are not in A's zip`);
    }
    for (const aPath of [`avatars/${folderOf(A)}/avatar-v1-20261201120000.png`, `mp3/${folderOf(A)}/your-song-20261202120000.mp3`, `images/${folderOf(A)}/image-your-drawing-20261203120000.png`, `profile-characters/${folderOf(A)}/mock-strip.png`]) {
      assert.ok(zip.includes(Buffer.from(mock.mockFileBytes(aPath))), `A's ${aPath} is in A's zip`);
    }
    const names = [...entries.keys()];
    assert.ok(names.some((name) => /^pictures\/0001-PICTURE v1\.png$/.test(name)), `a picture entry (${names.join(', ')})`);
    assert.ok(names.includes('README.txt'));
    assert.ok(d.store.asked.every((url) => url.startsWith(`${PUBLIC}`) && url.slice(PUBLIC.length).split('/')[1] === folderOf(A)), 'every fetch was into A\'s own folder');
    assert.ok(!d.store.asked.some((url) => url.includes(folderOf(B))), 'nothing of B\'s was even asked for');
    const parsed = JSON.parse(data);
    const left = parsed.leftOutFiles.map((each) => `${each.id}|${each.why}`);
    assert.ok(left.includes(`mock-upload-in-their-folder|${files.NOT_YOURS}`), 'A\'s row pointing into B\'s folder is left out, with why');
    assert.ok(left.includes(`mock-upload-not-stored|${files.NOT_STORAGE}`), 'a file not in storage is left out');
  });

  await step('B. odd addresses land on the left-out list and are never fetched; no key or token goes with a fetch', async () => {
    const gathered = await gatherFrom(tables)({ id: A, anonymous: false });
    const { files: list, leftOut } = files.exportFiles(gathered, STORE);
    const leftIds = new Set(leftOut.map((each) => each.id));
    for (const id of ['odd-lookalike', 'odd-userinfo', 'odd-query', 'odd-encoded', 'odd-bucket', 'odd-dots', 'odd-strip:x']) assert.ok(leftIds.has(id), `${id} is left out`);
    assert.ok(list.every((file) => !file.id.startsWith('odd')), 'no odd row is fetched');
    for (const file of list) assert.equal(file.url, files.objectAddress(STORE, file.bucket, file.path), 'every address is built from bucket + path');
    assert.equal(files.storageObject(`${PUBLIC}avatars/${folderOf(A)}/x.png#y`, STORE), null, 'a fragment refused');
    assert.equal(files.objectProblem('avatars', `${folderOf(A)}/a%2fb.png`, A), files.ODD_ADDRESS, 'a % refused');
    const code = fs.readFileSync(path.join(ROOT, 'app/lib/export/repository.ts'), 'utf8');
    const storageFn = code.slice(code.indexOf('export function exportStorage'), code.indexOf('export function gatherFor'));
    assert.ok(!/headers|authorization|SERVICE|apikey/i.test(storageFn.replace(/\/\*[\s\S]*?\*\//g, '')), 'the storage fetch sends no header at all');
    assert.ok(/redirect: 'error'/.test(storageFn), 'and follows no redirect');
  });

  await step('C. zip names refused by writeZip and the stream; a broken entry is cut back and the zip still opens', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'export-zip-'));
    for (const bad of ['../x.txt', 'a/../../x', 'a\\b.txt', 'C:x.txt', '/x.txt', 'a\u0001.txt', 'a//b']) {
      await assert.rejects(zipFile.writeZip(path.join(dir, 'w.zip'), [{ name: bad, text: 'x' }]), /zip: a name/, `writeZip refuses ${JSON.stringify(bad)}`);
      const stream = await zipStream.openZipStream(path.join(dir, 's.zip'), 1e9);
      await assert.rejects(stream.addText(bad, 'x'), /zip: a name/, `the stream refuses ${JSON.stringify(bad)}`);
      await stream.abandon();
    }
    await assert.rejects(zipFile.writeZip(path.join(dir, 'w.zip'), [{ name: 'A.txt', text: 'x' }, { name: 'a.TXT', text: 'y' }]), /the same name twice/, 'duplicates refused (case aside)');
    const stream = await zipStream.openZipStream(path.join(dir, 'cut.zip'), 1e9);
    await stream.addText('one.txt', 'first');
    async function* breaks() { yield new Uint8Array(Buffer.from('half of a file')); throw new Error('the line dropped'); }
    await assert.rejects(stream.addStream('broken.bin', breaks(), 1e6), /the line dropped/);
    async function* big() { for (let i = 0; i < 10; i += 1) yield new Uint8Array(1000); }
    await assert.rejects(stream.addStream('big.bin', big(), 5000), zipStream.ZipEntryTooBig);
    await stream.addStream('broken.bin', (async function* () { yield new Uint8Array(Buffer.from('again, whole')); })(), 1e6);
    await stream.addText('two.txt', 'second');
    await stream.close();
    const entries = readZip(fs.readFileSync(path.join(dir, 'cut.zip')));
    assert.deepEqual([...entries.keys()], ['one.txt', 'broken.bin', 'two.txt'], 'the cut entries are gone, the name free again');
    assert.equal(entries.get('broken.bin').toString(), 'again, whole');
    const same = await zipStream.openZipStream(path.join(dir, 'twice.zip'), 1e9);
    await same.addText('x.txt', 'a');
    await assert.rejects(same.addText('X.txt', 'b'), /the same name twice/);
    await same.abandon();
  });

  await step('D. once a day at the last byte: a broken fetch keeps the door open; a whole one closes it; a 4th build in an hour refused', async () => {
    const d = makeDesk();
    const id = 'dddddddd-0000-4000-8000-00000000000d';
    const token = member(id);
    let ready = await runToZip(d, token);
    let answer = route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: cookieFrom(answers[answers.length - 1]) }));
    const reader = kept(answer).body.getReader();
    await reader.read();
    await reader.cancel('the browser went');
    await pause(20);
    assert.equal(fs.readdirSync(d.dir).length, 0, 'the broken fetch deleted the file');
    assert.equal(d.desk.counts().delivered, 0, 'and counted no day');
    ready = await runToZip(d, token);
    answer = route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: cookieFrom(answers[answers.length - 1]) }));
    await fetchAll(answer);
    await pause(20);
    assert.equal(d.desk.counts().delivered, 1, 'read to its end: the day is counted');
    const again = await body(await route.startExport(ask('POST', '', token), { verifier, env: ENV, desk: d.desk }));
    assert.match(again.error, /^ONCE A DAY: YOU CAN MAKE YOUR FILE AGAIN IN ABOUT 24 HOURS\.$/);
    d.clock.at += job.EXPORT_DAY_MS + 1;
    // A new account for the hour's limit: three stopped builds, then the fourth refused.
    const e = makeDesk({ store: storage({ slowMs: 5000 }) });
    const hourly = member('eeeeeeee-0000-4000-8000-00000000000e');
    for (let i = 0; i < 3; i += 1) {
      const started = await body(await route.startExport(ask('POST', '', hourly), { verifier, env: ENV, desk: e.desk }));
      assert.ok(started.job, `build ${i + 1} starts`);
      e.desk.stop('eeeeeeee-0000-4000-8000-00000000000e', started.job);
      await pause(30);
    }
    const fourth = await body(await route.startExport(ask('POST', '', hourly), { verifier, env: ENV, desk: e.desk }));
    assert.equal(fourth.error, job.EXPORT_HOURLY);
    e.clock.at += 3_600_001;
    const later = await body(await route.startExport(ask('POST', '', hourly), { verifier, env: ENV, desk: e.desk }));
    assert.ok(later.job, 'an hour on, it may start again');
    e.desk.stop('eeeeeeee-0000-4000-8000-00000000000e', later.job);
    await pause(30);
  });

  await step('E. disk: under 10 GB, or a full zip taking it under, refused with the fixed words; mid-build too; the folder cap counts export files', async () => {
    let free = 9 * GB;
    const d = makeDesk({ freeBytes: () => free });
    const id = 'ffffffff-0000-4000-8000-00000000000f';
    const token = member(id);
    const start = async () => body(await route.startExport(ask('POST', '', token), { verifier, env: ENV, desk: d.desk }));
    assert.equal((await start()).error, 'THE SERVER IS SHORT OF ROOM: TRY LATER');
    free = 13 * GB; // 13 - 3.5 = 9.5 GB once built
    assert.equal((await start()).error, job.SHORT_OF_ROOM);
    free = 13.6 * GB;
    const started = await start();
    assert.ok(started.job, 'room enough for a full zip');
    const ready = await untilReady(d.desk, token, started.job, d.clock);
    assert.equal(ready.state, 'ready');
    // Mid-build: free space falls under 10 GB after the first upload.
    const g = makeDesk({ store: storage({ freeHook: (n) => { if (n >= 1) gFree = 5 * GB; } }), freeBytes: () => gFree });
    let gFree = 50 * GB;
    const gToken = member('gggggggg-0000-4000-8000-00000000000a');
    const gStarted = await body(await route.startExport(ask('POST', '', gToken), { verifier, env: ENV, desk: g.desk }));
    const gView = await untilReady(g.desk, gToken, gStarted.job, g.clock);
    assert.deepEqual(gView, { state: 'failed', words: job.SHORT_OF_ROOM }, 'stopped mid-build with the same words');
    assert.equal(fs.readdirSync(g.dir).length, 0, 'and its half zip gone');
    // ...and when 12 GB is still free mid-build but what the zip may still grow by would take it under 10 GB (add 3).
    let kFree = 13.6 * GB;
    const k = makeDesk({ store: storage({ freeHook: (n) => { if (n >= 1) kFree = 12 * GB; } }), freeBytes: () => kFree });
    const kToken = member('kkkkkkkk-0000-4000-8000-00000000000a');
    const kStarted = await body(await route.startExport(ask('POST', '', kToken), { verifier, env: ENV, desk: k.desk }));
    assert.ok(kStarted.job, 'room enough at the start');
    const kView = await untilReady(k.desk, kToken, kStarted.job, k.clock);
    assert.deepEqual(kView, { state: 'failed', words: job.SHORT_OF_ROOM }, 'stopped: a full zip would leave under 10 GB');
    // The folder cap: an export file and a downloads file count.
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'export-tmp-'));
    const h = makeDesk({ options: { capBytes: 3000, alsoCount: [tmp] } });
    const hToken = member('hhhhhhhh-0000-4000-8000-00000000000a');
    fs.writeFileSync(path.join(h.dir, `${'x'.repeat(32)}.zip`), Buffer.alloc(2000));
    fs.writeFileSync(path.join(tmp, 'download.mp4'), Buffer.alloc(1500));
    assert.equal((await body(await route.startExport(ask('POST', '', hToken), { verifier, env: ENV, desk: h.desk }))).error, job.EXPORT_FULL, 'the folders together pass the cap');
    fs.rmSync(path.join(tmp, 'download.mp4'));
    const hStarted = await body(await route.startExport(ask('POST', '', hToken), { verifier, env: ENV, desk: h.desk }));
    assert.ok(hStarted.job, 'under the cap it starts');
    await untilReady(h.desk, hToken, hStarted.job, h.clock);
    assert.equal(typeof job.driveFreeBytes(os.tmpdir()), 'number');
    assert.ok(job.driveFreeBytes(os.tmpdir()) > 0, 'the real free-space reading (statfs) answers');
  });

  await step('F. the start-up sweep removes a 31-minute export file, leaves a fresh one and files not its own; register() returns at once and never throws', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'export-boot-'));
    const old = path.join(dir, `${'o'.repeat(32)}.zip`);
    const fresh = path.join(dir, `${'f'.repeat(32)}.part`);
    const stranger = path.join(dir, 'notes.txt');
    for (const file of [old, fresh, stranger]) fs.writeFileSync(file, 'x');
    const then = new Date(Date.now() - 31 * 60_000);
    fs.utimesSync(old, then, then);
    fs.utimesSync(stranger, then, then);
    assert.equal(job.sweepExportFolder(dir), 1);
    assert.ok(!fs.existsSync(old) && fs.existsSync(fresh) && fs.existsSync(stranger));
    // The desk's own sweep leaves a ready file it still holds, however old the file looks on disk (its job ends it).
    const r = makeDesk({});
    r.clock.at = Date.now();
    const rId = 'rrrrrrrr-0000-4000-8000-00000000000a';
    const rStarted = await body(await route.startExport(ask('POST', '', member(rId)), { verifier, env: ENV, desk: r.desk }));
    let rView = null;
    for (let i = 0; i < 400 && (rView === null || rView.state === 'working'); i += 1) {
      rView = r.desk.view(rId, rStarted.job);
      if (rView.state === 'working') await pause(5);
    }
    assert.equal(rView.state, 'ready');
    const rFile = path.join(r.dir, `${rStarted.job}.zip`);
    const looksOld = new Date(r.clock.at - 31 * 60_000);
    fs.utimesSync(rFile, looksOld, looksOld);
    r.desk.sweep();
    assert.ok(fs.existsSync(rFile), 'a ready file the desk holds is not swept by its age on disk');
    assert.equal(r.desk.view(rId, rStarted.job).state, 'ready');
    const where = boot.exportFolder({ DEBASER_TOOLS: 'D:\\TOOLS' });
    assert.equal(where.dir, path.join('D:\\TOOLS', 'export'));
    assert.equal(where.tmp, path.join('D:\\TOOLS', 'tmp'));
    // The real sweep with its folder missing, or a file where the folder should be: no throw.
    const toolsBefore = process.env.DEBASER_TOOLS;
    const notAFolder = path.join(dir, 'tools-is-a-file');
    fs.writeFileSync(notAFolder, 'x');
    for (const tools of [path.join(dir, 'no-such-tools'), notAFolder]) {
      process.env.DEBASER_TOOLS = tools;
      assert.doesNotThrow(() => boot.sweepExportsAtStart(), `the start-up sweep with ${path.basename(tools)}`);
    }
    // register(): the site waits for it before it answers anyone (coordinator-1206), so it returns at once, never a promise,
    // and a boot module that throws, or a sweep that throws, is one log line and never an unhandled failure.
    const ts = require('typescript');
    const source = fs.readFileSync(process.env.EXPORT_INSTRUMENTATION || path.join(ROOT, 'instrumentation.ts'), 'utf8');
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    const runtimeBefore = process.env.NEXT_RUNTIME;
    const errorBefore = console.error;
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    async function startUp(runtime, bootModule) {
      const asked = { boot: 0, swept: 0 };
      const said = [];
      const mod = { exports: {} };
      const fakeRequire = (name) => {
        if (name !== './app/lib/export/export-boot') return require(name);
        asked.boot += 1;
        return bootModule(asked);
      };
      new Function('exports', 'require', 'module', js)(mod.exports, fakeRequire, mod);
      process.env.NEXT_RUNTIME = runtime;
      console.error = (line) => said.push(String(line));
      let returned;
      const started = Date.now();
      try {
        returned = mod.exports.register();
      } finally {
        console.error = errorBefore;
      }
      const took = Date.now() - started;
      const sweptAtReturn = asked.swept;
      console.error = (line) => said.push(String(line));
      await pause(50);
      console.error = errorBefore;
      return { returned, took, sweptAtReturn, asked, said };
    }
    try {
      const fine = await startUp('nodejs', (asked) => ({ sweepExportsAtStart: () => { asked.swept += 1; } }));
      assert.equal(fine.returned, undefined, 'register() returns nothing for the site to wait on (no promise)');
      assert.ok(fine.took < 50, `register() returned at once (${fine.took} ms)`);
      assert.equal(fine.sweptAtReturn, 0, 'the sweep runs after register() has returned');
      assert.equal(fine.asked.swept, 1, 'and then it does run');
      const edge = await startUp('edge', (asked) => ({ sweepExportsAtStart: () => { asked.swept += 1; } }));
      assert.equal(edge.asked.boot + edge.asked.swept, 0, 'on the edge runtime nothing is loaded or swept');
      const badBoot = await startUp('nodejs', () => { throw new Error('the boot module would not load'); });
      assert.equal(badBoot.returned, undefined);
      assert.equal(badBoot.said.length, 1, 'a boot module that throws: one log line');
      const badSweep = await startUp('nodejs', () => ({ sweepExportsAtStart: () => { throw new Error('the sweep broke'); } }));
      assert.equal(badSweep.said.length, 1, 'a sweep that throws: one log line');
      const realBoot = await startUp('nodejs', () => boot);
      assert.equal(realBoot.returned, undefined, 'the real boot module, its folder unreadable: register() still returns at once');
      assert.equal(unhandled.length, 0, 'never an unhandled failure');
    } finally {
      process.off('unhandledRejection', onUnhandled);
      console.error = errorBefore;
      if (runtimeBefore === undefined) delete process.env.NEXT_RUNTIME;
      else process.env.NEXT_RUNTIME = runtimeBefore;
      if (toolsBefore === undefined) delete process.env.DEBASER_TOOLS;
      else process.env.DEBASER_TOOLS = toolsBefore;
    }
  });

  await step('G. a sentinel token is in no log, poll body, job JSON or zip; the desk holds none once built', async () => {
    const SENTINEL = 'SENTINEL-TOKEN-7f3a9c';
    const seen = [];
    const d = makeDesk({
      gather: async (who, token) => { seen.push(token); return gatherFrom(tables)(who); },
      store: storage({ failWith: `failed https://x/?token=${SENTINEL}` }),
    });
    tokens.set(SENTINEL, { id: 'iiiiiiii-0000-4000-8000-00000000000a', anonymous: false });
    const started = await body(await route.startExport(ask('POST', '', SENTINEL), { verifier, env: ENV, desk: d.desk }));
    const polls = [];
    for (let i = 0; i < 200; i += 1) {
      const response = await route.exportStatus(ask('GET', `?job=${started.job}`, SENTINEL), { verifier, env: ENV, desk: d.desk });
      const text = await kept(response).text();
      polls.push(text, response.headers.get('set-cookie') ?? '');
      if (!text.includes('"working"')) break;
      await pause(5);
    }
    assert.deepEqual(seen, [SENTINEL], 'the gather (row reads) got the member\'s own token');
    const ready = JSON.parse(polls[polls.length - 2]);
    const zip = await fetchAll(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: polls[polls.length - 1].split(';')[0] })));
    const everything = [d.lines.join('\n'), polls.join('\n'), d.desk.snapshot(), zip.toString('latin1')].join('\n');
    assert.ok(!everything.includes(SENTINEL), 'the sentinel is nowhere');
    assert.ok(!everything.includes('https://x/'), 'nor the failing address');
    assert.equal(d.desk.counts().tokens, 0, 'no token held once built');
  });

  await step('H. deadlines: the transfer deadline frees the place (no day counted); an orphan build stopped at 90 s; the build deadline', async () => {
    const d = makeDesk();
    const id = 'jjjjjjjj-0000-4000-8000-00000000000a';
    const token = member(id);
    const ready = await runToZip(d, token);
    const before = route.exportTicketCounts().running;
    const reader = kept(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: cookieFrom(answers[answers.length - 1]) }))).body.getReader();
    await reader.read();
    assert.equal(d.desk.endTransfers(), 1, 'the deadline stops the one transfer');
    await assert.rejects(reader.read());
    await pause(20);
    assert.equal(route.exportTicketCounts().running, before - 1, 'its place is free again');
    assert.equal(fs.readdirSync(d.dir).length, 0, 'its file gone');
    assert.equal(d.desk.counts().delivered, 0, 'no day counted');
    // The orphan stop.
    const o = makeDesk({ store: storage({ slowMs: 5000 }) });
    const oToken = member('kkkkkkkk-0000-4000-8000-00000000000a');
    const oStarted = await body(await route.startExport(ask('POST', '', oToken), { verifier, env: ENV, desk: o.desk }));
    await pause(20);
    o.clock.at += 89_000;
    assert.equal(o.desk.stopOrphans(), false, 'not yet at 89 s');
    o.clock.at += 2_000;
    assert.equal(o.desk.stopOrphans(), true, 'stopped past 90 s');
    await pause(30);
    assert.deepEqual(o.desk.view('kkkkkkkk-0000-4000-8000-00000000000a', oStarted.job), { state: 'failed', words: job.EXPORT_STOPPED });
    assert.equal(fs.readdirSync(o.dir).length, 0, 'its files gone');
    // The build deadline (timers on, 40 ms).
    const t = makeDesk({ store: storage({ slowMs: 5000 }), noTimer: false, options: { buildMs: 40 } });
    const tToken = member('llllllll-0000-4000-8000-00000000000a');
    const tStarted = await body(await route.startExport(ask('POST', '', tToken), { verifier, env: ENV, desk: t.desk }));
    await pause(150);
    assert.deepEqual(t.desk.view('llllllll-0000-4000-8000-00000000000a', tStarted.job), { state: 'failed', words: job.EXPORT_TOO_LONG });
    // One build at a time on the server: a second member waits while one builds.
    const s = makeDesk({ store: storage({ slowMs: 5000 }) });
    const one = member('mmmmmmmm-0000-4000-8000-00000000000a');
    const two = member('nnnnnnnn-0000-4000-8000-00000000000a');
    const first = await body(await route.startExport(ask('POST', '', one), { verifier, env: ENV, desk: s.desk }));
    assert.equal((await body(await route.startExport(ask('POST', '', two), { verifier, env: ENV, desk: s.desk }))).error, job.EXPORT_BUSY);
    assert.equal((await body(await route.startExport(ask('POST', '', one), { verifier, env: ENV, desk: s.desk }))).error, job.EXPORT_YOURS_BUSY);
    s.desk.stop('mmmmmmmm-0000-4000-8000-00000000000a', first.job);
    await pause(30);
  });

  await step('I. tickets: no cookie, another\'s cookie, a second fetch refused; guests and visitors refused; three no-store headers on every answer', async () => {
    const d = makeDesk();
    // A start whose body comes without its length is read a piece at a time and given up past 200 KB.
    const big = new ReadableStream({ start(c) { for (let i = 0; i < 5; i += 1) c.enqueue(new Uint8Array(100_000)); c.close(); } });
    const tooMuch = new Request('http://localhost/api/account/export', { method: 'POST', headers: { 'cf-connecting-ip': '10.0.1.1', authorization: `Bearer ${member('tttttttt-0000-4000-8000-00000000000a')}` }, body: big, duplex: 'half' });
    assert.equal(tooMuch.headers.get('content-length'), null, 'sent without its length');
    assert.equal(kept(await route.startExport(tooMuch, { verifier, env: ENV, desk: makeDesk().desk })).status, 413, 'past 200 KB without its length: refused');
    const id = 'pppppppp-0000-4000-8000-00000000000a';
    const token = member(id);
    const ready = await runToZip(d, token);
    const right = cookieFrom(answers[answers.length - 1]);
    assert.match(answers[answers.length - 1].headers.get('set-cookie'), /Path=\/api\/account\/export; Max-Age=120; HttpOnly; Secure; SameSite=Strict/);
    assert.equal(kept(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null))).status, 410, 'no cookie');
    const other = makeDesk();
    await runToZip(other, member('qqqqqqqq-0000-4000-8000-00000000000a'));
    const wrong = `${right.split('=')[0]}=${cookieFrom(answers[answers.length - 1]).split('=')[1]}`;
    assert.equal(kept(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: wrong }))).status, 410, 'another ticket\'s claim');
    const good = kept(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: right })));
    assert.equal(good.status, 200);
    assert.equal(good.headers.get('content-type'), 'application/zip');
    assert.match(good.headers.get('content-disposition'), /^attachment; filename="debaser-export-\d{4}-\d{2}-\d{2}\.zip"/);
    await fetchAll(good);
    assert.equal(kept(route.fetchExport(ask('GET', `?ticket=${ready.ticket}`, null, { cookie: right }))).status, 410, 'a second fetch');
    tokens.set('guest-token', { id: 'guest', anonymous: true });
    assert.equal(kept(await route.startExport(ask('POST', '', null), { verifier, env: ENV, desk: d.desk })).status, 401, 'a visitor');
    assert.equal(kept(await route.startExport(ask('POST', '', 'guest-token'), { verifier, env: ENV, desk: d.desk })).status, 401, 'a guest (an anonymous sign-in)');
    assert.equal(kept(await route.startExport(ask('POST', '', null, { 'x-debaser-mock-user': 'someone' }), { env: { NODE_ENV: 'production' }, desk: d.desk })).status, 401, 'the mock header in production');
    assert.equal(kept(await route.exportStatus(ask('GET', '?job=nope', token), { verifier, env: ENV, desk: d.desk })).status, 404);
    assert.equal(kept(await route.stopExport(ask('DELETE', '?job=nope', token), { verifier, env: ENV, desk: d.desk })).status, 404);
    const statuses = new Set();
    for (const response of answers) {
      statuses.add(response.status);
      for (const name of NEVER) assert.ok(response.headers.get(name), `${response.status} answer carries ${name}`);
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
    }
    for (const status of [200, 202, 401, 404, 410, 429]) assert.ok(statuses.has(status), `a ${status} answer was among those checked`);
  });

  await step('J. memory: a 300 MB upload streamed into the zip stays within 150 MB of where it started', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'export-mem-'));
    const script = path.join(dir, 'mem.cjs');
    fs.writeFileSync(script, [
      `const z = require(${JSON.stringify(path.join(OUT, 'lib/export/zip-stream.js'))});`,
      'const { Readable } = require("node:stream");',
      '(async () => {',
      '  global.gc?.();',
      '  const start = process.memoryUsage().rss;',
      '  let peak = start;',
      '  const piece = Buffer.alloc(64 * 1024, 7);',
      '  let sent = 0;',
      '  const total = 300 * 1024 * 1024;',
      '  const web = new ReadableStream({ pull(c) { if (sent >= total) return c.close(); sent += piece.length; c.enqueue(new Uint8Array(piece)); if ((sent / piece.length) % 64 === 0) peak = Math.max(peak, process.memoryUsage().rss); } });',
      `  const zip = await z.openZipStream(${JSON.stringify(path.join(dir, 'big.zip'))}, 3.5 * 1024 ** 3);`,
      '  await zip.addStream("uploads/0001-big.bin", Readable.fromWeb(web), 400 * 1024 * 1024);',
      '  const size = await zip.close();',
      '  console.log(JSON.stringify({ start, peak, size }));',
      '})();',
    ].join('\n'));
    const run = spawnSync(process.execPath, ['--expose-gc', script], { encoding: 'utf8', timeout: 300_000 });
    const measured = JSON.parse(run.stdout.trim().split('\n').pop());
    fs.rmSync(dir, { recursive: true, force: true });
    const grew = (measured.peak - measured.start) / 1024 / 1024;
    console.log(`       (memory grew ${grew.toFixed(1)} MB while 300 MB went in; zip ${(measured.size / 1024 / 1024).toFixed(0)} MB)`);
    assert.ok(measured.size > 300 * 1024 * 1024, 'the whole upload went in');
    assert.ok(grew < 150, `memory grew ${grew.toFixed(1)} MB`);
  });

  console.log(`check-export-job: ${passed} steps passed`);
  process.exitCode = 0;
  process.exit(0);
})().catch((failure) => {
  console.log(`FAIL ${failure && failure.stack ? failure.stack : failure}`);
  process.exit(1);
});
