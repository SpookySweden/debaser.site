/**
 * CYCLICAL OMEGA's scale pieces that need no browser (CYCLICAL-API-SCALE), held on bodies and frame times this check builds:
 *   A. live-step.ts's grid (`outerGrid`) against today's loop (`outerAll`, `grid: false`):
 *      1. bit-identical positions, speeds, light directions and system pushes over 2,000 calls, 400 bodies, 320 systems, a free
 *         sun, a hole and the well (with systems going GONE and the well moving part way);
 *      2. the same with a body that has no place (NaN), through a no-op pull so only the systems part is compared;
 *      3. no typed array is built per call once warm (counted), and the grid still gives way to the plain loop for a
 *         universe spread over too many cells;
 *   C. live-cap.ts (makeLiveCap):
 *      4. climbs to the count a made-up cost curve allows and stays there (no climb past it; the flapping at the line backs off);
 *      5. drops one step at once on a slow run of frames (not on one lone spike), never two steps for one slow window;
 *      6. never under `least`, never over `most`; starts at `least`; odd frame times (NaN, negative, Infinity) are harmless;
 *      7. waits the quiet (10 s of frame time) after a step down before climbing; a failed climb doubles it, up to 160 s;
 *      8. no clock, no random, no typed array per call.
 * Modules are transpiled in memory (no files written); relative imports resolve against the real source folder.
 * LIVESTEP_SRC / LIVECAP_SRC name another source to test (Temp/cyclical/mutate-scale.cjs's plants).
 * (Piece B, the card, is Temp/gravity/check-card-forces.cjs: it needs a browser.) Run: node Temp/check-cyclical-scale.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const LIVESTEP = process.env.LIVESTEP_SRC || path.join(REAL_DIR, 'live-step.ts');
const LIVECAP = process.env.LIVECAP_SRC || path.join(REAL_DIR, 'live-cap.ts');

const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const target = path.resolve(dir, id) + '.ts';
    return load(target, path.dirname(target));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
for (const file of [LIVESTEP, LIVECAP]) assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(file)), `${path.basename(file)} reads no clock and draws no random`);

const LS = load(LIVESTEP, REAL_DIR);
const CAP = load(LIVECAP, REAL_DIR);
const PW = load(path.join(REAL_DIR, '..', 'starfieldplus', 'powers.ts'), path.join(REAL_DIR, '..', 'starfieldplus'));
const { PLANET, SUN, HOLE, GONE, newSandbox, addFree } = PW;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Counts every typed array built while `on` (a call that allocates per call shows here, whatever the garbage collector does).
const TYPED = ['Float64Array', 'Float32Array', 'Int32Array', 'Uint8Array', 'Uint32Array', 'Int16Array'];
const originals = Object.fromEntries(TYPED.map((n) => [n, globalThis[n]]));
let built = 0;
for (const n of TYPED) {
  globalThis[n] = new Proxy(originals[n], {
    construct(target, args, newTarget) {
      built += 1;
      return Reflect.construct(target, args, newTarget === globalThis[n] ? target : newTarget);
    },
  });
}
const counting = (fn) => {
  const before = built;
  fn();
  return built - before;
};

// ---------------------------------------------------------------------------------------------------------------------
// A. The grid against the plain loop.

const H = 1 / 120;
const SYSTEMS = 320;
function universe(seed) {
  const rand = rng(seed);
  const systems = [];
  for (let k = 0; k < SYSTEMS; k += 1) {
    systems.push(Object.freeze({ name: `s${k}`, x: (rand() - 0.5) * 380, y: (rand() - 0.5) * 110, z: (rand() - 0.5) * 380, mass: 0.4 + rand() * 3.6, radius: 0.5, heat: rand(), planets: Object.freeze([]), reach: 8 }));
  }
  return Object.freeze(systems);
}

function scene(seed, bodies) {
  const rand = rng(seed);
  const sb = newSandbox();
  sb.mostFree = bodies + 8;
  const put = (kind, x, y, z, m, r) => addFree(sb, kind, { x, y, z }, { x: (rand() - 0.5) * 3, y: (rand() - 0.5) * 0.5, z: (rand() - 0.5) * 3 }, m, r, rand(), rand());
  for (let i = 0; i < bodies - 12; i += 1) put(PLANET, (rand() - 0.5) * 420, (rand() - 0.5) * 80, (rand() - 0.5) * 420, 0.01 + rand() * 0.2, 0.2);
  // On the cell lines (multiples of REACH), exactly, and well outside the cloud.
  for (let i = 0; i < 6; i += 1) put(PLANET, 90 * (i - 2), (rand() - 0.5) * 20, 90 * (2 - i), 0.05, 0.2);
  put(PLANET, 600, 0, 600, 0.05, 0.2);
  put(PLANET, -700, 5, 20, 0.05, 0.2);
  put(SUN, 12, 0, -9, 25, 1.5);
  put(HOLE, -40, 3, 30, 60, 0.5);
  put(PLANET, 0, 0, 0, 0.1, 0.2);
  return sb;
}

const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'lx', 'ly', 'lz'];
function compare(a, b, tag) {
  assert.equal(a.free.length, b.free.length, `${tag}: same bodies`);
  for (let i = 0; i < a.free.length; i += 1) {
    for (const f of FIELDS) assert.ok(Object.is(a.free[i][f], b.free[i][f]), `${tag}: body ${i} ${f} differs (${a.free[i][f]} vs ${b.free[i][f]})`);
  }
  for (let k = 0; k < a.off.length; k += 1) assert.ok(Object.is(a.off[k], b.off[k]) && Object.is(a.vel[k], b.vel[k]), `${tag}: system push ${k} differs`);
  assert.deepEqual(a.moving, b.moving, `${tag}: the same systems are moving`);
}

// 1. Bit-identical over 2,000 calls.
{
  const systems = universe(11);
  const withGrid = scene(5, 400);
  const plain = scene(5, 400);
  for (const sb of [withGrid, plain]) sb.well = { x: 20, y: 0, z: -30 };
  const stepGrid = LS.makeLiveStepper();
  const stepPlain = LS.makeLiveStepper({ grid: false });
  for (let call = 0; call < 2000; call += 1) {
    if (call === 600) for (const sb of [withGrid, plain]) for (const k of [3, 77, 200]) sb.how[k] = GONE;
    if (call === 1200) for (const sb of [withGrid, plain]) sb.well = { x: -90, y: 4, z: 90 };
    if (call === 1600) for (const sb of [withGrid, plain]) sb.well = null;
    stepGrid(withGrid, systems, SYSTEMS, H, 1.5);
    stepPlain(plain, systems, SYSTEMS, H, 1.5);
    if (call % 50 === 0 || call > 1990 || call === 601 || call === 1201) compare(withGrid, plain, `call ${call}`);
  }
  compare(withGrid, plain, 'after 2,000 calls');
  let moved = 0;
  for (let k = 0; k < SYSTEMS * 3; k += 1) if (withGrid.off[k] !== 0) moved += 1;
  assert.ok(moved > 0, `the systems really were pushed (${moved} offsets)`);
  let inside = 0;
  for (const b of withGrid.free) if (Math.hypot(b.x, b.z) < 300) inside += 1;
  assert.ok(inside > 100, `most bodies stayed among the systems (${inside}), so the pull was exercised`);
}

// 2. A body with no place: outerAll gives it NaN pulls; the grid gives it the same (through a no-op pull between the bodies).
{
  const none = (w) => {
    w.ax.fill(0, 0, w.n);
    w.ay.fill(0, 0, w.n);
    w.az.fill(0, 0, w.n);
  };
  const systems = universe(12);
  const a = scene(6, 40);
  const b = scene(6, 40);
  a.free[5].x = Number.NaN;
  b.free[5].x = Number.NaN;
  const stepGrid = LS.makeLiveStepper({ forces: none });
  const stepPlain = LS.makeLiveStepper({ forces: none, grid: false });
  for (let call = 0; call < 30; call += 1) {
    stepGrid(a, systems, SYSTEMS, H, 1);
    stepPlain(b, systems, SYSTEMS, H, 1);
  }
  compare(a, b, 'a body with no place');
  assert.ok(Number.isNaN(a.free[5].vx), 'the placeless body is NaN in both (the plain loop has it so)');
}

// 3. No typed array per call once warm; and a universe too wide for the grid falls back to the plain loop, same numbers.
{
  const systems = universe(13);
  const sb = scene(7, 400);
  const step = LS.makeLiveStepper();
  for (let call = 0; call < 40; call += 1) step(sb, systems, SYSTEMS, H, 1);
  const n = counting(() => {
    for (let call = 0; call < 300; call += 1) step(sb, systems, SYSTEMS, H, 1);
  });
  assert.equal(n, 0, `no typed array built in 300 warm calls (${n} built)`);

  const wide = Object.freeze(systems.map((s, k) => (k === 7 ? Object.freeze({ ...s, x: 1e9, z: -1e9 }) : s)));
  const a = scene(8, 60);
  const b = scene(8, 60);
  const sg = LS.makeLiveStepper();
  const sp = LS.makeLiveStepper({ grid: false });
  for (let call = 0; call < 60; call += 1) {
    sg(a, wide, SYSTEMS, H, 1);
    sp(b, wide, SYSTEMS, H, 1);
  }
  compare(a, b, 'a universe too wide for the grid');
}

// 3b. The grid is really what runs: with the bodies' own pull switched off, so only the systems part is timed, it is
//     clearly quicker (1.4x at least) than the plain loop at 400 bodies x 320 systems (a block of nine cells holds about a third of them).
{
  const none = (w) => {
    w.ax.fill(0, 0, w.n);
    w.ay.fill(0, 0, w.n);
    w.az.fill(0, 0, w.n);
  };
  const systems = universe(14);
  const timeIt = (opts) => {
    const sb = scene(9, 400);
    const step = LS.makeLiveStepper({ forces: none, ...opts });
    for (let call = 0; call < 20; call += 1) step(sb, systems, SYSTEMS, H, 1);
    const t0 = process.hrtime.bigint();
    for (let call = 0; call < 150; call += 1) step(sb, systems, SYSTEMS, H, 1);
    return Number(process.hrtime.bigint() - t0) / 1e6;
  };
  // The best of each, turn about, until it shows (12 turns at most): other work on the machine slows either one by chance.
  let plain = Infinity;
  let grid = Infinity;
  for (let turn = 0; turn < 12 && (turn < 3 || plain < 1.4 * grid); turn += 1) {
    plain = Math.min(plain, timeIt({ grid: false }));
    grid = Math.min(grid, timeIt({}));
  }
  assert.ok(inTime(plain >= 1.4 * grid), `the grid is at least 1.4x as quick as the plain loop (plain ${plain.toFixed(0)} ms, grid ${grid.toFixed(0)} ms for 150 calls)`);
}

// ---------------------------------------------------------------------------------------------------------------------
// C. The live cap.

const cost = (cap, rand) => (2 + 0.0104 * cap) * (0.98 + 0.04 * rand());
/** Feeds `ms` of frame time (each frame costing `cost(cap)`), returns the changes [{ t, from, to }]. */
function run(cap, state, ms, costOf, rand) {
  const changes = [];
  const end = state.t + ms;
  while (state.t < end) {
    const f = costOf(state.cap, rand);
    state.t += f;
    const was = state.cap;
    state.cap = cap(f);
    if (state.cap !== was) changes.push({ t: state.t, from: was, to: state.cap });
  }
  return changes;
}

// 4. Climbs to what the curve allows (cost 7.72 at 550, 8.24 at 600) and stays around it.
{
  const cap = CAP.makeLiveCap();
  const state = { t: 0, cap: cap(1) };
  assert.equal(state.cap, 100, 'starts at least (100)');
  const rand = rng(21);
  const first = run(cap, state, 5 * 60_000, cost, rand);
  assert.ok(first.length > 0 && first[0].to === 150, 'the first step is one step up (150)');
  for (const c of first) assert.equal(Math.abs(c.to - c.from), 50, 'every change is one step');
  const reached = first.find((c) => c.to === 550);
  assert.ok(reached, 'climbs to 550, what the curve allows');
  assert.ok(reached.t < 60_000, `...within a minute of frame time (${(reached.t / 1000).toFixed(1)} s)`);
  assert.ok(first.every((c) => c.to <= 600), 'never past 600 (the first count the curve refuses)');
  const later = run(cap, state, 10 * 60_000, cost, rand);
  assert.ok(later.length <= 8, `at the line it settles: at most 8 changes in 10 minutes (${later.length})`);
  assert.ok(later.every((c) => c.to === 550 || c.to === 600), 'only 550 and 600 after that');
  assert.ok(state.cap === 550 || state.cap === 600, `ends at the line (${state.cap})`);

  // A cheap enough machine fills to `most` and stays.
  const rich = CAP.makeLiveCap({ least: 100, most: 2000, step: 50 });
  const s2 = { t: 0, cap: rich(1) };
  const ups = run(rich, s2, 10 * 60_000, () => 3, rng(22));
  assert.equal(s2.cap, 2000, 'a 3 ms frame fills to most (2000)');
  assert.ok(ups.every((c) => c.to > c.from), 'and never steps down');
  assert.ok(ups.length === 38, `in 38 steps (${ups.length})`);
}

// 5. A slow run of frames drops one step at once; a lone spike does nothing.
{
  const cap = CAP.makeLiveCap({ least: 100, most: 2000, step: 50 });
  const state = { t: 0, cap: cap(1) };
  run(cap, state, 4 * 60_000, () => 3, rng(31));
  assert.equal(state.cap, 2000);
  // One 400 ms stall among good frames.
  let moved = false;
  for (let i = 0; i < 200; i += 1) {
    const before = state.cap;
    state.cap = cap(i === 100 ? 400 : 3);
    if (state.cap !== before) moved = true;
  }
  assert.ok(!moved, 'a single 400 ms frame changes nothing');
  // A run of 40 ms frames: one step down within 40 frames (the 95th of a 3 s window turns over once about 5% of it is slow), then one step per 20 or so more.
  const seen = [];
  for (let i = 0; i < 60; i += 1) {
    const before = state.cap;
    state.cap = cap(40);
    if (state.cap !== before) seen.push({ i, from: before, to: state.cap });
  }
  assert.ok(seen.length >= 1 && seen[0].i < 40, `drops at once on slow frames (after ${seen[0] && seen[0].i + 1} frames)`);
  for (const c of seen) assert.equal(c.from - c.to, 50, 'one step, never two');
  assert.ok(seen.length <= 3, `one step per slow stretch, not one per frame (${seen.length} in 60 frames)`);
  // A lone spike right after a step, when the window holds only a few frames (under 20), changes nothing either.
  {
    const capX = CAP.makeLiveCap();
    let now = capX(1);
    const start = now;
    while (now === start) now = capX(3);
    for (let i = 0; i < 12; i += 1) assert.equal(capX(i === 1 ? 400 : 3), now, 'a spike among the first frames at a new cap changes nothing');
  }
  // A p95 that is over (one frame in ten at 30 ms, the median fine) also drops it.
  const cap2 = CAP.makeLiveCap();
  const s2 = { t: 0, cap: cap2(1) };
  run(cap2, s2, 60_000, () => 3, rng(32));
  const top = s2.cap;
  let dropped = false;
  for (let i = 0; i < 80 && !dropped; i += 1) {
    s2.cap = cap2(i % 10 === 0 ? 30 : 3);
    dropped = s2.cap < top;
  }
  assert.ok(dropped, 'a window whose 95th is over 12 ms drops it, though the median is fine');
}

// 6. Never under least, never over most, odd frame times.
{
  const cap = CAP.makeLiveCap({ least: 100, most: 2000, step: 50 });
  let c = cap(1);
  for (let i = 0; i < 3000; i += 1) {
    c = cap(120);
    assert.equal(c, 100, 'never under least, whatever the frames');
  }
  const odd = CAP.makeLiveCap({ least: 300, most: 400, step: 70 });
  assert.equal(odd(5), 300, 'starts at its own least');
  const seenCaps = new Set();
  for (let i = 0; i < 20_000; i += 1) seenCaps.add(odd(i % 5 === 0 ? 1 : 2));
  assert.ok([...seenCaps].every((v) => v >= 300 && v <= 400), `stays in 300..400 (${[...seenCaps]})`);
  assert.equal(Math.max(...seenCaps), 400, 'and reaches most, clipped (300 + 70 + 70 would be 440)');
  const weird = CAP.makeLiveCap();
  for (const v of [Number.NaN, -5, Number.POSITIVE_INFINITY, 0, 1e12, Number.NEGATIVE_INFINITY, undefined, '7']) {
    const r = weird(v);
    assert.ok(Number.isFinite(r) && r >= 100 && r <= 2000, `frame time ${String(v)} is harmless (${r})`);
  }
  // ...and a stray bad frame leaves it able to climb afterwards (a NaN in the running sums would block every climb).
  {
    const bad = CAP.makeLiveCap();
    bad(1);
    for (const v of [Number.NaN, Number.NaN, undefined, Number.POSITIVE_INFINITY, -3]) bad(v);
    let r = 100;
    for (let i = 0; i < 4000; i += 1) r = bad(3);
    assert.ok(r > 100, `after stray bad frame times it still climbs (${r})`);
  }
}

// 7. The quiet, and the back-off.
{
  const cap = CAP.makeLiveCap({ least: 100, most: 800, step: 50 });
  const state = { t: 0, cap: cap(1) };
  const rand = rng(41);
  run(cap, state, 90_000, () => 3, rand); // fills to 800 and sits there calm for a while
  const high = state.cap;
  assert.equal(high, 800, `up at its most (${high})`);
  // A slow stretch drops it once...
  let dropAt = -1;
  const drop = () => {
    while (dropAt < 0) {
      state.t += 40;
      const before = state.cap;
      state.cap = cap(40);
      if (state.cap < before) dropAt = state.t;
    }
  };
  drop();
  // ...then perfect frames: no climb for the quiet (10 s of frame time), then a climb once a window has closed.
  let climbAt = -1;
  while (climbAt < 0 && state.t < dropAt + 60_000) {
    state.t += 3;
    const before = state.cap;
    state.cap = cap(3);
    if (state.cap > before) climbAt = state.t;
  }
  assert.ok(climbAt > 0, 'climbs again');
  assert.ok(climbAt - dropAt >= 10_000, `no climb in the quiet (waited ${((climbAt - dropAt) / 1000).toFixed(1)} s)`);
  assert.ok(climbAt - dropAt <= 10_000 + 3_000 + 200, `climbs soon after the quiet and a whole window (${((climbAt - dropAt) / 1000).toFixed(1)} s)`);

  // A failed climb at the line doubles the quiet: 550 fine, 600 over, so every try at 600 fails. The wait between each drop
  // and the next climb goes 10 s, 20 s, 40 s, 80 s, 160 s, then stays at 160 s.
  const c2 = CAP.makeLiveCap();
  const s2 = { t: 0, cap: c2(1) };
  const changes = run(c2, s2, 20 * 60_000, cost, rng(42));
  const waits = [];
  for (let i = 0; i + 1 < changes.length; i += 1) if (changes[i].to < changes[i].from && changes[i + 1].to > changes[i + 1].from) waits.push(changes[i + 1].t - changes[i].t);
  assert.ok(waits.length >= 6, `enough failed climbs to see the back-off (${waits.length})`);
  for (let i = 0; i < 5; i += 1) assert.ok(waits[i] >= 10_000 * 2 ** i - 100, `wait ${i + 1} is at least ${10 * 2 ** i} s (${(waits[i] / 1000).toFixed(1)} s)`);
  assert.ok(waits.slice(0, 5).every((w, i) => w <= 10_000 * 2 ** i + 3_500), 'and not much longer than the quiet plus a window');
  assert.ok(Math.max(...waits) <= 160_000 + 3_500, `the quiet stops doubling at 160 s (longest ${(Math.max(...waits) / 1000).toFixed(1)} s)`);
}

// 8. No typed array per call; frame times are all that goes in (a second cap fed the same frames agrees).
{
  const cap = CAP.makeLiveCap();
  const twin = CAP.makeLiveCap();
  const rand = rng(51);
  const frames = [];
  for (let i = 0; i < 30_000; i += 1) frames.push(2 + rand() * 12);
  for (let i = 0; i < 500; i += 1) {
    cap(frames[i]);
    twin(frames[i]);
  }
  let same = true;
  const n = counting(() => {
    for (let i = 500; i < frames.length; i += 1) if (cap(frames[i]) !== twin(frames[i])) same = false;
  });
  assert.equal(n, 0, `no typed array built over 29,500 warm calls (${n} built)`);
  assert.ok(same, 'two caps fed the same frames agree (pure)');
}

// 9. The rooms (CROWD.md, C8): the bodies' dial and the crowd's on one judge.
{
  const near = (room) => ({ bodies: room, dots: 0, light: 0 });

  // No crowd: push 6's dial, frame for frame, near its room and not.
  const alone = CAP.makeLiveCap();
  const rooms = CAP.makeLiveRooms();
  const rand = rng(61);
  let was = alone(1);
  let now = rooms(1, near(100));
  let moves = 0;
  for (let i = 0; i < 60_000; i += 1) {
    const f = Math.floor(i / 6000) % 2 === 0 ? 2 + rand() * 4 : 6 + rand() * 6;
    const far = i % 7 === 3; // far from its room: neither is fed
    if (!far) {
      const next = alone(f);
      if (next !== was) moves += 1;
      was = next;
    }
    now = rooms(f, far ? near(now.bodies - 80) : near(now.bodies));
    assert.equal(now.bodies, was, `with no crowd the bodies' room is push 6's (frame ${i})`);
  }
  assert.ok(moves > 20, `and it moved (${moves} times)`);
  assert.deepEqual([now.dots, now.light], [150, 200], "the crowd's rooms stay at their floors with no crowd");
  // One made with push 6's own numbers keeps them.
  assert.equal(CAP.makeLiveRooms({ bodies: { least: 300, most: 400, step: 70 } })(1, near(0)).bodies, 300);
}

/** A machine: what is wanted, held to the rooms, and what a frame of it costs. */
function machine(rooms, wants, ms, costOf, state) {
  const log = [];
  const end = state.t + ms;
  while (state.t < end) {
    const used = { bodies: Math.min(wants.bodies, state.rooms.bodies), dots: Math.min(wants.dots, state.rooms.dots), light: Math.min(wants.light, state.rooms.light) };
    const f = costOf(used);
    state.t += f;
    const before = { ...state.rooms };
    state.rooms = { ...rooms(f, used) };
    if (before.bodies !== state.rooms.bodies || before.dots !== state.rooms.dots) log.push({ t: state.t, before, after: { ...state.rooms } });
  }
  return log;
}
const fresh = () => ({ t: 0, rooms: { bodies: 100, dots: 150, light: 200 } });

{
  // A quick machine fills its crowd and stops a step past what there is to show; the bodies' room is left alone.
  const rooms = CAP.makeLiveRooms();
  const state = fresh();
  const log = machine(rooms, { bodies: 5, dots: 900, light: 0 }, 5 * 60_000, () => 3, state);
  assert.ok(state.rooms.dots >= 900 && state.rooms.dots <= 1050, `the crowd's room grows to hold what there is to show, no more than a step past it (${state.rooms.dots})`);
  assert.equal(state.rooms.bodies, 100, "and the bodies' room stays");
  assert.ok(log.every((l) => l.after.dots - l.before.dots === 150 && l.after.light - l.before.light === 200), 'dots and LIGHT go up together, a step each');
  machine(rooms, { bodies: 5, dots: 9000, light: 9000 }, 5 * 60_000, () => 3, state);
  assert.deepEqual(state.rooms, { bodies: 100, dots: 3000, light: 4000 }, 'and at the most 3,000 and 4,000');
}

{
  // The visitor fills the sky with bodies: the crowd gives way first, all the way to its floor, before one body's room goes.
  const rooms = CAP.makeLiveRooms();
  const state = fresh();
  const cost = (u) => 2 + 0.0104 * u.bodies + 0.002 * u.dots;
  machine(rooms, { bodies: 5, dots: 900, light: 0 }, 2 * 60_000, cost, state);
  assert.ok(state.rooms.dots >= 900, 'the crowd full first');
  const log = machine(rooms, { bodies: 2000, dots: 900, light: 0 }, 10 * 60_000, cost, state);
  const drops = log.filter((l) => l.after.bodies < l.before.bodies);
  assert.ok(drops.length > 0 && drops.every((l) => l.before.dots <= 150), "the bodies' room comes down only with the crowd at its floor");
  assert.ok(log.some((l) => l.after.dots < l.before.dots), 'the crowd gave way');
  // 2 + 0.3 (150 dots) + 0.0104 x 500 = 7.5, 550 = 8.02: 500 fits.
  assert.ok(state.rooms.bodies >= 500 && state.rooms.bodies <= 550, `and the bodies reach what the machine carries (${state.rooms.bodies})`);
  assert.ok(log.filter((l) => l.t > state.t - 5 * 60_000).length <= 20, 'and it settles to a try now and then (each tries again after its own quiet)');
}

{
  // A room far over what is shown comes down from what is shown: one step is felt at once.
  const rooms = CAP.makeLiveRooms();
  const state = fresh();
  machine(rooms, { bodies: 5, dots: 1500, light: 0 }, 5 * 60_000, () => 3, state);
  assert.ok(state.rooms.dots >= 1500);
  const log = machine(rooms, { bodies: 5, dots: 400, light: 0 }, 3000, () => 10, state);
  assert.equal(log[0].after.dots, 300, `400 shown: the room goes to 300 at once (${log[0].after.dots})`);
  assert.equal(log[0].after.light, 400, 'and LIGHT with it');
  assert.equal(state.rooms.dots, 150, 'then to the floor, and no lower');
  assert.equal(state.rooms.bodies, 100);

  // LIGHT alone can be what is too much.
  const lit = CAP.makeLiveRooms();
  const s2 = fresh();
  machine(lit, { bodies: 5, dots: 100, light: 1000 }, 5 * 60_000, () => 3, s2);
  assert.ok(s2.rooms.light >= 1000 && s2.rooms.light <= 1200, `LIGHT's room grows for LIGHT (${s2.rooms.light})`);
  const l2 = machine(lit, { bodies: 5, dots: 100, light: 1000 }, 3000, () => 10, s2);
  assert.ok(l2.length > 0 && l2[0].after.light === 800, `and comes down for it (${l2[0]?.after.light})`);
}

{
  // A crowd at its floor is not to blame: the bodies' room goes, at once, and the crowd's stays.
  const rooms = CAP.makeLiveRooms();
  const state = fresh();
  machine(rooms, { bodies: 300, dots: 100, light: 0 }, 3 * 60_000, () => 3, state);
  const top = state.rooms.bodies;
  assert.ok(top >= 300);
  const kept = state.rooms.dots;
  const log = machine(rooms, { bodies: 2000, dots: 100, light: 0 }, 2500, () => 10, state);
  assert.equal(log[0].after.bodies, top - 50, 'a step of bodies at once');
  assert.equal(state.rooms.dots, kept, 'and none of the crowd');
}

{
  // Nothing built per call, and the answer is the same object every time.
  const rooms = CAP.makeLiveRooms();
  const used = { bodies: 100, dots: 900, light: 300 };
  const first = rooms(3, used);
  let same = true;
  const n = counting(() => {
    for (let i = 0; i < 20_000; i += 1) if (rooms(i % 5000 < 2500 ? 3 : 10, used) !== first) same = false;
  });
  assert.ok(n === 0 && same, `nothing built per call (${n} arrays)`);
}

for (const n of TYPED) globalThis[n] = originals[n];
console.log('check-cyclical-scale: OK');
