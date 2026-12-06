/**
 * Push 4 of the GRAVITY lane (SPEC-starfield-3, "THE SERVER HELPS"): the bakers, the bake cache, the portable client and
 * the route /api/omega/bake/[kind]/[key], run in node against a compile of app/ (GRAVITY_BAKE_OUT, else
 * Temp/gravity/bake-out; `node Temp/gravity/prove.cjs bake` compiles it, plants its bugs and runs this).
 * Every assertion runs; each failure is printed as "AssertionError: <name>: <detail>" and the exit is 1.
 * Writes only under Temp/gravity/bake-disk-<pid>/ (removed at the end).
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.GRAVITY_BAKE_OUT || path.join(ROOT, 'Temp', 'gravity', 'bake-out');
const DISK = path.join(__dirname, `bake-disk-${process.pid}`);
fs.rmSync(DISK, { recursive: true, force: true });
process.env.OMEGA_BAKE_DIR = path.join(DISK, 'route');

const B = require(path.join(OUT, 'lib', 'backdrops', 'shared', 'bakers.js'));
const C = require(path.join(OUT, 'lib', 'backdrops', 'shared', 'bake-cache.js'));
const K = require(path.join(OUT, 'lib', 'backdrops', 'shared', 'bake-client.js'));
const R = require(path.join(OUT, 'api', 'omega', 'bake', '[kind]', '[key]', 'route.js'));

const lines = [];
const fails = [];
const ok = (cond, name, detail) => (cond ? lines : fails).push(`${name}: ${detail}`);
const same = (a, b) => a && b && a.length === b.length && Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const filesSize = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.bin')).reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0) : 0);
const KIND = 'standin';
const key = (rest) => B.keyFor(KIND, rest);

async function main() {
  // The bakers: pure.
  {
    const a = B.bakeHere(KIND, key('5.64'));
    const b = B.bakeHere(KIND, key('5.64'));
    const c = B.bakeHere(KIND, key('6.64'));
    ok(same(a, b) && !same(a, c) && a.length === 64 * 64 * 4, 'bakes are pure', `${a.length} bytes, the same twice (${B.sumOf(a)}), another seed differs (${B.sumOf(c)})`);
  }

  // Keys: unknown kinds, old versions, bad rests, odd names.
  {
    const bad = [
      ['nothing', 'v1-5.64'],
      ['__proto__', 'v1-5.64'],
      ['constructor', 'v1-5.64'],
      [KIND, 'v0-5.64'],
      [KIND, 'v2-5.64'],
      [KIND, 'v1-5.63'],
      [KIND, 'v1-0.64'],
      [KIND, 'v1-5.64.1'],
      [KIND, '5.64'],
      [KIND, 'v1-..'],
    ];
    const cache = C.createBakeCache({ dir: path.join(DISK, 'keys'), cpu: () => 1 });
    const answers = [];
    for (const [kind, k] of bad) answers.push((await cache.get(kind, k)).status);
    const good = await cache.get(KIND, 'v1-5.64');
    const wrong = bad.filter((_, i) => answers[i] !== 'bad');
    ok(wrong.length === 0 && good.status === 'ok', 'keys are checked', wrong.length === 0 ? `${bad.length} bad keys refused, v1-5.64 served` : `served: ${wrong.map((w) => w.join('/')).join(', ')}`);
    // One spelling a bake: another spelling of the same key would be a second cache entry, file and year-long URL.
    const spellings = ['v01-5.64', 'v0001-5.64', 'v1-05.64', 'v1-5.064', 'v1-0005.064'];
    const taken = [];
    for (const k of spellings) if ((await cache.get(KIND, k)).status !== 'bad' || B.restOf(KIND, k) !== null) taken.push(k);
    ok(taken.length === 0, 'one spelling a key', taken.length === 0 ? `${spellings.length} other spellings of v1-5.64 refused` : `taken: ${taken.join(', ')}`);
    await cache.idle();
  }

  // The cache: the very bytes, then from memory; the same key asked at once is baked once.
  {
    const cache = C.createBakeCache({ dir: path.join(DISK, 'bytes'), cpu: () => 1 });
    const first = await cache.get(KIND, key('7.128'));
    const again = await cache.get(KIND, key('7.128'));
    const here = B.bakeHere(KIND, key('7.128'));
    ok(first.status === 'ok' && same(first.body, here) && again.from === 'memory' && same(again.body, here), 'the cache hands over the very bytes', `baked ${first.from}, then ${again.from}; ${B.sumOf(first.body)} vs here ${B.sumOf(here)}`);
    const before = cache.stats().bakes;
    const five = await Promise.all([1, 2, 3, 4, 5].map(() => cache.get(KIND, key('8.128'))));
    const bakes = cache.stats().bakes - before;
    ok(bakes === 1 && five.every((a) => a.status === 'ok' && same(a.body, five[0].body)), 'the same key asked at once is baked once', `${bakes} bake(s) for 5 asks at once`);
    await cache.idle();
  }

  // Bounds: memory 1 MB, disk 512 KB, 40 bakes of 64 KB.
  {
    const dir = path.join(DISK, 'bounds');
    const cache = C.createBakeCache({ dir, memoryBytes: 1024 * 1024, diskBytes: 512 * 1024, cpu: () => 1 });
    let most = 0;
    for (let s = 100; s < 140; s += 1) {
      await cache.get(KIND, key(`${s}.128`));
      most = Math.max(most, cache.stats().memoryBytes);
    }
    await cache.idle();
    const st = cache.stats();
    const onDisk = filesSize(dir);
    ok(most <= 1024 * 1024 && st.memoryBytes > 0, 'memory stays within its bound', `at most ${most} bytes held (bound 1048576)`);
    ok(onDisk <= 512 * 1024 && onDisk > 0 && st.diskBytes === onDisk, 'the disk stays within its bound', `${onDisk} bytes in files, ${st.diskBytes} counted (bound 524288)`);

    // A restart (a new cache on the same folder) serves the last bake from disk, baking nothing.
    const reborn = C.createBakeCache({ dir, cpu: () => 1 });
    const back = await reborn.get(KIND, key('139.128'));
    ok(back.status === 'ok' && back.from === 'disk' && reborn.stats().bakes === 0 && same(back.body, B.bakeHere(KIND, key('139.128'))), 'a restart keeps the disk', `after a restart: from ${back.from}, ${reborn.stats().bakes} bakes`);
    await reborn.idle();
  }

  // A folder shared with other files (OMEGA_BAKE_DIR set to one): only the cache's own files are counted or trimmed.
  {
    const dir = path.join(DISK, 'shared');
    fs.mkdirSync(dir, { recursive: true });
    const theirs = ['photo.bin', 'notes.tmp', 'standin--v1-5.64.bin.old'];
    for (const f of theirs) fs.writeFileSync(path.join(dir, f), Buffer.alloc(200 * 1024));
    const old = new Date(Date.now() - 86_400_000);
    for (const f of theirs) fs.utimesSync(path.join(dir, f), old, old);
    const cache = C.createBakeCache({ dir, diskBytes: 128 * 1024, cpu: () => 1 });
    for (let s = 400; s < 404; s += 1) await cache.get(KIND, key(`${s}.128`));
    await cache.idle();
    const gone = theirs.filter((f) => !fs.existsSync(path.join(dir, f)));
    const st = cache.stats();
    ok(gone.length === 0 && st.diskBytes <= 128 * 1024 && st.diskBytes > 0, 'other files in the folder are left alone', gone.length === 0 ? `${theirs.length} of theirs kept; the cache counts ${st.diskBytes} bytes (bound 131072)` : `deleted: ${gone.join(', ')}`);
  }

  // A folder that cannot be made at first (a file in its place): the disk is tried again later, not given up on.
  {
    const dir = path.join(DISK, 'later');
    fs.mkdirSync(DISK, { recursive: true });
    fs.writeFileSync(dir, 'in the way');
    const cache = C.createBakeCache({ dir, cpu: () => 1 });
    const first = await cache.get(KIND, key('500.64'));
    await cache.idle();
    fs.rmSync(dir, { force: true });
    await cache.get(KIND, key('501.64'));
    await cache.idle();
    const reborn = C.createBakeCache({ dir, cpu: () => 1 });
    const back = await reborn.get(KIND, key('501.64'));
    ok(first.status === 'ok' && back.from === 'disk', 'a failed folder is tried again', `served ${first.status} without a folder; after it was freed the next bake reached the disk: a restart serves it from ${back.from}`);
    await reborn.idle();
  }

  // The queue: 8 waiting at most; a ninth is told to come back.
  {
    const cache = C.createBakeCache({ dir: path.join(DISK, 'queue'), cpu: () => 1 });
    const asks = await Promise.all(Array.from({ length: 14 }, (_, i) => cache.get(KIND, key(`${200 + i}.256`))));
    const busy = asks.filter((a) => a.status === 'busy').length;
    const right = asks.every((a, i) => a.status === 'busy' || same(a.body, B.bakeHere(KIND, key(`${200 + i}.256`))));
    ok(busy > 0 && busy < 14 && right, 'busy past the waiting cap', `${14 - busy} served, ${busy} told to come back (cap 8 waiting)`);
    await cache.idle();
  }

  // Pre-baking: under 80% busy, the next seed is baked too; never over it (SERVER runs Luke's games: the coordinator,
  // 2026-12-06). Asked either side of the line, 79% and 81%, so a gate anywhere else is caught.
  {
    const cache = C.createBakeCache({ dir: path.join(DISK, 'quiet'), cpu: () => 0.79 });
    await cache.get(KIND, key('300.64'));
    await cache.idle();
    const next = await cache.get(KIND, key('301.64'));
    ok(cache.stats().prebakes >= 1 && next.from === 'memory', 'pre-bakes when quiet', `${cache.stats().prebakes} pre-baked at 79% busy; the next seed came from ${next.from}`);
    await cache.idle();

    const hot = C.createBakeCache({ dir: path.join(DISK, 'hot'), cpu: () => 0.81 });
    await hot.get(KIND, key('300.64'));
    await hot.idle();
    const st = hot.stats();
    ok(st.prebakes === 0 && st.prebakeSkips >= 1, 'no pre-bake while the processor is busy', `${st.prebakes} pre-baked, ${st.prebakeSkips} skipped at 81% busy`);
  }

  // The client: from the server when it answers right, here otherwise, the same bytes either way.
  {
    const want = B.bakeHere(KIND, key('9.64'));
    const serve = (body, sum, status = 200) => async (url) => {
      serve.url = url;
      return { ok: status === 200, status, headers: { get: (n) => (n.toLowerCase() === 'x-bake-sum' ? sum : null) }, arrayBuffer: async () => body.slice().buffer };
    };
    const good = await K.fetchOrCompute(KIND, '9.64', { fetch: serve(want, B.sumOf(want)) });
    ok(good.from === 'server' && same(good.body, want) && serve.url === '/api/omega/bake/standin/v1-9.64', 'the client takes the server\'s bytes', `from ${good.from}, asked ${serve.url}`);
    const cut = want.slice(0, want.length - 1);
    const short = await K.fetchOrCompute(KIND, '9.64', { fetch: serve(cut, B.sumOf(want)) });
    ok(short.from === 'here' && same(short.body, want), 'a cut-short download is refused', `from ${short.from}: ${short.why}`);
    const down = await K.fetchOrCompute(KIND, '9.64', { fetch: async () => { throw new Error('connection refused'); } }).catch((e) => ({ from: 'threw', why: String(e), body: null }));
    ok(down.from === 'here' && same(down.body, want), 'the server down: baked here', `from ${down.from}: ${down.why}`);
    const busy = await K.fetchOrCompute(KIND, '9.64', { fetch: serve(want, B.sumOf(want), 503) });
    ok(busy.from === 'here' && same(busy.body, want), 'the server busy: baked here', `from ${busy.from}: ${busy.why}`);
  }

  // The route, called as Next calls it.
  {
    const ask = (kind, k, headers = {}) => R.GET(new Request(`http://local.test/api/omega/bake/${kind}/${k}`, { headers: { 'x-real-ip': '10.0.0.1', ...headers } }), { params: Promise.resolve({ kind, key: k }) });
    const res = await ask(KIND, key('11.128'));
    const body = new Uint8Array(await res.arrayBuffer());
    const want = B.bakeHere(KIND, key('11.128'));
    ok(res.status === 200 && same(body, want) && res.headers.get('x-bake-sum') === B.sumOf(want), 'the route serves the very bytes', `${res.status}, ${body.length} bytes, sum ${res.headers.get('x-bake-sum')} vs here ${B.sumOf(want)}`);
    ok(res.headers.get('cache-control') === 'public, max-age=31536000, immutable', 'the route says keep it a year', `Cache-Control: ${res.headers.get('cache-control')}`);
    const unknown = await ask('nothing', 'v1-5.64');
    const old = await ask(KIND, 'v0-11.128');
    ok(unknown.status === 400 && old.status === 400 && unknown.headers.get('cache-control') === 'no-store', 'the route refuses bad keys', `unknown kind ${unknown.status}, old version ${old.status}, ${unknown.headers.get('cache-control')}`);
    const other = await ask(KIND, key('11.128'), { 'sec-fetch-site': 'cross-site' });
    ok(other.status === 403, 'the route is for this site\'s pages', `another site's page: ${other.status}`);
    const statuses = [];
    for (let i = 0; i < 61; i += 1) statuses.push((await ask('nothing', 'v1-5.64', { 'x-real-ip': '10.0.0.61' })).status);
    const elsewhere = await ask('nothing', 'v1-5.64', { 'x-real-ip': '10.0.0.62' });
    ok(statuses.slice(0, 60).every((s) => s === 400) && statuses[60] === 429 && elsewhere.status === 400, 'the route limits each address', `asks 1-60: ${[...new Set(statuses.slice(0, 60))].join('/')}, ask 61: ${statuses[60]}, another address: ${elsewhere.status}`);
    await C.bakeCache().idle();
  }
}

main()
  .catch((e) => fails.push(`the check threw: ${e && e.stack ? e.stack : e}`))
  .finally(() => {
    fs.rmSync(DISK, { recursive: true, force: true });
    for (const line of lines) console.log(`ok   ${line}`);
    for (const line of fails) console.error(`AssertionError: ${line}`);
    console.log(fails.length === 0 ? `bake: all ${lines.length} passed` : `bake: ${fails.length} failed`);
    process.exitCode = fails.length === 0 ? 0 : 1;
  });
