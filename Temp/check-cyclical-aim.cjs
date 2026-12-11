/**
 * CYCLICAL OMEGA's aim line (app/lib/backdrops/cyclical/aim-ahead.ts, push 4), held on worlds this check builds itself:
 *   1. with no collision in the window the path equals the real flight (the same stepper on the real sandbox, velocity set,
 *      grab null) point for point: exactly in a Float64Array (asserted to 1e-12), to the float32 rounding in a Float32Array;
 *      with ownStep and with a second stepper (the passed one is the one that runs); `every` and `h` honoured;
 *   2. the sandbox (frozen, held body grabbed) is bit-for-bit unchanged after a call;
 *   3. no allocation per call after warm-up (heap compared with a control loop);
 *   4. a path into a sun stops at it and reports its index (first sun on the way; a GONE system is no sun);
 *   5. seconds 0 gives 0 points; a NaN v gives 0 points; junk never throws;
 *   6. no Math.random and no clock read in the source.
 * The modules are transpiled in memory (no files written). AIM_SRC names another source (the mutate script's plants).
 * AIM_MEASURE=1 or --measure also prints ms per call at 1000 bodies (asserts nothing).
 * Run: node Temp/check-cyclical-aim.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.AIM_SRC || path.join(DIR, 'aim-ahead.ts');

const deps = new Map();
/** Loads a module with its imports; `cache` holds the copies (a new Map gives a fresh copy of the whole lot). */
function load(file, cache = deps) {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  // A relative import resolves from the real cyclical folder when the source is a plant copy in the temp folder.
  const base = file === SRC ? DIR : path.dirname(file);
  const req = (spec) => load(path.resolve(base, spec) + '.ts', cache);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  cache.set(file, mod.exports);
  return mod.exports;
}
const A = load(SRC);
const P = load(path.join(DIR, '..', 'starfieldplus', 'powers.ts'));
const src = fs.readFileSync(SRC, 'utf8');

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

function system(x, y, z, mass) {
  return { name: 's', x, y, z, mass, radius: 0.55 + mass * 0.42, heat: 0.5, planets: [], reach: 5 };
}

/** A busy world: pushed systems, gone and dwarf ones, grown suns, free suns, a hole, planets, a well; one planet held. */
const P0 = P;
function world(seed, opts = {}, P = P0) {
  const r = rng(seed);
  const systems = [];
  for (let k = 0; k < 50; k += 1) systems.push(system((r() - 0.5) * 200, (r() - 0.5) * 40, (r() - 0.5) * 200, 1.5 + r() * 3.5));
  const sb = P.newSandbox();
  for (let k = 0; k < 50; k += 1) {
    if (k % 11 === 0) sb.how[k] = P.GONE;
    else if (k % 7 === 0) sb.how[k] = P.DWARF;
    sb.grown[k] = 1 + (k % 5) * 0.3;
  }
  for (let j = 0; j < 6; j += 1) {
    const k = 1 + j * 8;
    sb.off[k * 3] = (r() - 0.5) * 6;
    sb.off[k * 3 + 1] = (r() - 0.5) * 6;
    sb.off[k * 3 + 2] = (r() - 0.5) * 6;
    sb.vel[k * 3] = (r() - 0.5) * 3;
    sb.vel[k * 3 + 2] = (r() - 0.5) * 3;
    sb.moving.push(k);
  }
  const at = (x, y, z) => ({ x, y, z });
  const planets = opts.planetsOnly ? 24 : 3;
  for (let j = 0; j < planets; j += 1) P.addFree(sb, P.PLANET, at((r() - 0.5) * 160, (r() - 0.5) * 30, (r() - 0.5) * 160), at((r() - 0.5) * 8, 0, (r() - 0.5) * 8), 0.01, 0.2, r(), 0.3);
  if (!opts.planetsOnly) {
    P.addFree(sb, P.SUN, at((r() - 0.5) * 100, 0, (r() - 0.5) * 100), at(1, 0, 0), 8, 1.5, 0.5, 0.5);
    P.addFree(sb, P.HOLE, at((r() - 0.5) * 100, 0, (r() - 0.5) * 100), at(0, 0, 1), 20, 0.6, 0, 0);
    if (r() < 0.6) sb.well = at((r() - 0.5) * 80, 0, (r() - 0.5) * 80);
  }
  const body = P.addFree(sb, P.PLANET, at((r() - 0.5) * 120, (r() - 0.5) * 20, (r() - 0.5) * 120), at(0, 0, 0), 0.01, 0.2, 0.5, 0.3);
  sb.touched = true;
  return { sb, systems, body, count: 50 };
}

function holdIt(w) {
  w.sb.grab = { what: 'free', index: w.sb.free.indexOf(w.body), body: w.body, depth: 50, vx: 0, vy: 0, vz: 0, handX: 1, handY: 2, moved: 3, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
}

/** The real flight: a copy of the real sandbox, velocity set, grab null, the same stepper, `every` substeps between points. */
function realFlight(w, stepper, v, seconds, h, every, strength) {
  const c = P.newSandbox();
  c.off.set(w.sb.off);
  c.vel.set(w.sb.vel);
  c.how.set(w.sb.how);
  c.grown.set(w.sb.grown);
  c.moving = [...w.sb.moving];
  c.free = w.sb.free.map((b) => ({ ...b }));
  c.well = w.sb.well === null ? null : { ...w.sb.well };
  c.grab = null;
  const me = c.free[w.sb.free.indexOf(w.body)];
  me.vx = v[0];
  me.vy = v[1];
  me.vz = v[2];
  const steps = Math.floor(seconds / h + 1e-6);
  const pts = [];
  for (let s = 1; s <= steps; s += 1) {
    stepper(c, w.systems, w.count, h, strength);
    if (s % every === 0) pts.push([me.x, me.y, me.z]);
  }
  return pts;
}

// A second stepper: ownStep, then a steady pull toward the origin on every free body (so a hard-wired ownStep would differ).
const pullHome = (sb, systems, count, h, strength) => {
  P.ownStep(sb, systems, count, h, strength);
  for (const b of sb.free) {
    if (!b.alive || (sb.grab !== null && sb.grab.body === b)) continue;
    b.vx -= b.x * 0.002 * h;
    b.vy -= b.y * 0.002 * h;
    b.vz -= b.z * 0.002 * h;
    b.x += -b.x * 0.002 * h * h;
  }
};

// 1. Equals the real flight.
{
  const steppers = [
    ['ownStep', P.ownStep],
    ['pullHome', pullHome],
  ];
  const settings = [
    { seconds: 6, h: 1 / 60, every: 6 },
    { seconds: 4, h: 1 / 30, every: 1 },
    { seconds: 5, h: 0.013, every: 7 },
  ];
  let accepted = 0;
  let bent = 0;
  for (let seed = 1; seed <= 90 && accepted < 36; seed += 1) {
    const [sname, stepper] = steppers[seed % 2];
    const set = settings[seed % 3];
    const w = world(seed);
    if (seed % 3 === 0) holdIt(w);
    const r = rng(seed * 31);
    const speed = 4 + r() * 26;
    const th = r() * 6.283;
    const v = [Math.cos(th) * speed, (r() - 0.5) * 4, Math.sin(th) * speed];
    const strength = P.pullOf(40 + (seed % 3) * 30);
    const aim = A.newAim(600);
    const out64 = new Float64Array(3 * 600);
    const got = A.aimAhead(aim, w.sb, w.systems, w.count, strength, stepper, w.body, v, set.seconds, set.h, out64, set.every);
    if (got.hit !== -1) continue;
    const real = realFlight(w, stepper, v, set.seconds, set.h, set.every, strength);
    const tag = `1 [${sname} seed ${seed} every ${set.every} h ${set.h}]`;
    if (real.length > 0 && Math.abs(real[real.length - 1][0]) > 1500) continue;
    assert.equal(got.points, real.length, `${tag}: ${got.points} points, the real flight has ${real.length}`);
    let worst = 0;
    for (let i = 0; i < real.length; i += 1) for (let a = 0; a < 3; a += 1) worst = Math.max(worst, Math.abs(out64[i * 3 + a] - real[i][a]));
    assert.ok(worst <= 1e-12, `${tag}: the path is ${worst} from the real flight`);
    // Float32 out: the same points rounded.
    const out32 = new Float32Array(3 * 600);
    const got32 = A.aimAhead(A.newAim(600), w.sb, w.systems, w.count, strength, stepper, w.body, v, set.seconds, set.h, out32, set.every);
    assert.equal(got32.points, real.length, `${tag}: float32 points`);
    for (let i = 0; i < real.length; i += 1) for (let a = 0; a < 3; a += 1) assert.equal(out32[i * 3 + a], Math.fround(real[i][a]), `${tag}: float32 point ${i}`);
    // The line is bent by gravity (so equality is not just a straight line): some spread from the straight flight.
    const last = real[real.length - 1];
    const sx = w.body.x + v[0] * set.seconds;
    const sz = w.body.z + v[2] * set.seconds;
    if (Math.hypot(last[0] - sx, last[2] - sz) > 0.01) bent += 1;
    accepted += 1;
  }
  assert.ok(accepted >= 30, `1: only ${accepted} worlds had a flight with no sun in the way`);
  assert.ok(bent >= 20, `1: only ${bent} flights were bent by gravity: the worlds pull too little to test anything`);
  // Points on a shared scratch store across calls: a second world through the same Aim is not tainted by the first.
  const aim = A.newAim(600);
  const out = new Float64Array(3 * 600);
  for (const seed of [5, 6, 5]) {
    const w = world(seed);
    const v = [10, 0, 7];
    const strength = P.pullOf(50);
    const got = A.aimAhead(aim, w.sb, w.systems, w.count, strength, P.ownStep, w.body, v, 3, 1 / 60, out, 6);
    if (got.hit !== -1) continue;
    const real = realFlight(w, P.ownStep, v, 3, 1 / 60, 6, strength);
    for (let i = 0; i < real.length; i += 1) assert.ok(Math.abs(out[i * 3] - real[i][0]) <= 1e-12 && Math.abs(out[i * 3 + 2] - real[i][2]) <= 1e-12, `1: a reused Aim drifted at point ${i}`);
  }
}

// 1b. A pushed system close to the path moves on in the copy as it does in the real flight (sb.moving, sb.vel, sb.off are copied).
{
  const systems = [system(18, 0, 0, 5), system(-40, 0, 25, 3)];
  const w = (() => {
    const sb = P.newSandbox();
    sb.off[2] = 2;
    sb.vel[0] = 0;
    sb.vel[2] = 6;
    sb.moving.push(0);
    const body = P.addFree(sb, P.PLANET, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.01, 0.2, 0, 0);
    return { sb, systems, body, count: 2 };
  })();
  const v = [0, 0, -3];
  const out = new Float64Array(1800);
  const got = A.aimAhead(A.newAim(), w.sb, systems, 2, 1, P.ownStep, w.body, v, 4, 1 / 60, out, 6);
  assert.equal(got.hit, -1);
  const real = realFlight(w, P.ownStep, v, 4, 1 / 60, 6, 1);
  assert.equal(got.points, real.length, '1b: points');
  let worst = 0;
  for (let i = 0; i < real.length; i += 1) for (let a = 0; a < 3; a += 1) worst = Math.max(worst, Math.abs(out[i * 3 + a] - real[i][a]));
  assert.ok(worst <= 1e-12, `1b: the path is ${worst} from the real flight with a pushed system`);
  // And the pushed system really did matter (the same flight with it held still is elsewhere).
  const still = { ...w, sb: P.newSandbox() };
  still.sb.free = w.sb.free.map((b) => ({ ...b }));
  still.body = still.sb.free[0];
  const flat = realFlight(still, P.ownStep, v, 4, 1 / 60, 6, 1);
  assert.ok(Math.hypot(flat[flat.length - 1][0] - real[real.length - 1][0], flat[flat.length - 1][2] - real[real.length - 1][2]) > 0.05, '1b: the pushed system moves the path');
}

// 2. The sandbox is bit-for-bit unchanged (frozen objects, the held body grabbed).
{
  const snap = (w) => ({
    off: Buffer.from(w.sb.off.buffer.slice(0)),
    vel: Buffer.from(w.sb.vel.buffer.slice(0)),
    how: Buffer.from(w.sb.how.buffer.slice(0)),
    grown: Buffer.from(w.sb.grown.buffer.slice(0)),
    sparks: Buffer.from(w.sb.sparks.buffer.slice(0)),
    moving: [...w.sb.moving],
    free: w.sb.free.map((b) => ({ ...b })),
    well: w.sb.well === null ? null : { ...w.sb.well },
    grab: w.sb.grab === null ? null : { ...w.sb.grab, body: w.sb.free.indexOf(w.sb.grab.body) },
    flat: [w.sb.sparkNext, w.sb.touched, w.sb.mostFree, w.sb.stepper, w.sb.flashes.length],
    systems: w.systems.map((s) => ({ ...s })),
  });
  for (const seed of [1, 2, 3, 4]) {
    const w = world(seed);
    holdIt(w);
    const before = snap(w);
    const v = Object.freeze([9, 1, -6]);
    Object.freeze(w.sb.free);
    for (const b of w.sb.free) Object.freeze(b);
    Object.freeze(w.sb.moving);
    if (w.sb.well) Object.freeze(w.sb.well);
    Object.freeze(w.sb.grab);
    Object.freeze(w.systems);
    for (const s of w.systems) Object.freeze(s);
    Object.freeze(w.sb);
    const aim = A.newAim(600);
    const got = A.aimAhead(aim, w.sb, w.systems, w.count, P.pullOf(50), P.ownStep, w.body, v, 6, 1 / 60, new Float64Array(1800), 6);
    assert.ok(got.points > 0, `2 [seed ${seed}]: the call did nothing (${got.points} points)`);
    assert.deepStrictEqual(snap(w), before, `2 [seed ${seed}]: the sandbox changed`);
    assert.ok(w.sb.grab !== null && w.sb.grab.body === w.body, '2: the grab is kept');
  }
  // A body that is not in sb.free is flown as an extra copy, and still changes nothing.
  const w = world(9);
  const stray = { ...w.body, x: 10, y: 0, z: 10 };
  const before = snap(w);
  const got = A.aimAhead(A.newAim(), w.sb, w.systems, w.count, P.pullOf(50), P.ownStep, stray, [5, 0, 5], 2, 1 / 60, new Float64Array(1800), 6);
  assert.ok(got.points === 20 || got.hit >= 0, `2: a stray body flew (${got.points})`);
  assert.deepStrictEqual(snap(w), before);
  assert.equal(stray.x, 10);
}

// 4. A path into a sun stops at it and says which.
{
  const systems = [system(100, 0, 0, 3), system(60, 0, 0, 3), system(30, 0, 0, 3), system(0, 0, 80, 3)];
  const mk = () => {
    const sb = P.newSandbox();
    sb.how[2] = P.GONE; // a gone system on the line is no sun
    const body = P.addFree(sb, P.PLANET, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.01, 0.2, 0, 0);
    return { sb, body };
  };
  const strength = P.pullOf(50);
  const run = (v, every, most = 600) => {
    const { sb, body } = mk();
    const out = new Float64Array(3 * 600);
    const got = { ...A.aimAhead(A.newAim(most), sb, systems, 4, strength, P.ownStep, body, v, 10, 1 / 60, out, every) };
    return { got, out };
  };
  const { got, out } = run([30, 0, 0], 1);
  assert.equal(got.hit, 1, '4: it hits system 1 (60 along), the first sun on the way, not 0 (100 along) and not the gone 2');
  const radius = systems[1].radius;
  const dist = (i, k) => Math.hypot(out[i * 3] - systems[k].x, out[i * 3 + 1] - systems[k].y, out[i * 3 + 2] - systems[k].z);
  assert.ok(got.points >= 10 && got.points < 200, `4: stopped at the sun (${got.points} points)`);
  assert.ok(dist(got.points - 1, 1) <= radius, `4: the last point is inside the sun (${dist(got.points - 1, 1)} vs ${radius})`);
  for (let i = 0; i < got.points - 1; i += 1) for (const k of [0, 1, 3]) assert.ok(dist(i, k) > systems[k].radius, `4: point ${i} is already inside sun ${k}`);
  // Coarser points: the hit still reports, the hit position is written as the last point.
  const coarse = run([30, 0, 0], 40);
  assert.equal(coarse.got.hit, 1, '4: hit with every 40');
  assert.ok(coarse.got.points >= 1 && Math.hypot(coarse.out[coarse.got.points * 3 - 3] - 60, coarse.out[coarse.got.points * 3 - 2], coarse.out[coarse.got.points * 3 - 1]) <= radius + 1e-9, '4: the last point is the hit, even between points');
  assert.equal(run([0, 0, 20], 1).got.hit, 3, '4: another direction, another sun');
  const miss = run([-30, 0, 0], 6);
  assert.deepEqual(miss.got, { points: 100, hit: -1 }, '4: a miss runs the whole window (10 s = 600 substeps, every 6)');
  assert.equal(run([30, 0, 0], 1, 7).got.points, 7, '4: aim.most caps the points');
  const gone = run([0, 1000, 0], 1);
  assert.equal(gone.got.hit, -1);
  assert.ok(gone.got.points < 100 && Math.abs(gone.out[gone.got.points * 3 - 2]) > 1500, '4: a body lost out of the universe ends the path');
  // A galaxy eight times wider (R1207-02, `edge`) keeps it eight times farther, resumed from the aim's own copy too.
  const fly = (edge, from) => {
    const { sb, body } = mk();
    sb.edge = edge;
    const aim = A.newAim(100);
    const o = new Float64Array(300);
    body.y = from;
    let got = A.aimAhead(aim, sb, systems, 4, 1, P.ownStep, body, [0, 1000, 0], 0.5, 1 / 60, o, 6);
    const mine = aim.sb.free[sb.free.indexOf(body)];
    got = { ...A.aimAhead(aim, aim.sb, systems, 4, 1, P.ownStep, mine, [0, 1000, 0], 1, 1 / 60, o, 6) };
    return { got, y: o[got.points * 3 - 2] };
  };
  assert.equal(P.EDGE, 1500);
  const near = fly(undefined, 600);
  const far = fly(P.EDGE * 8, 600);
  assert.ok(near.got.points < 10 && near.y > 1500 && near.y < 1650, `4: with no span the resumed line stops at 1500 (${near.y.toFixed(0)})`);
  assert.ok(far.got.points === 10 && far.y > 2000, `4: in a galaxy of span 8 it flies on past it (${far.y.toFixed(0)})`);
  const out8 = fly(P.EDGE * 8, 11400);
  assert.ok(out8.got.points < 10 && out8.y > 12000 && out8.y < 12150, `4: and stops where that galaxy's own step would lose it (${out8.y.toFixed(0)})`);
  // The first sun on the way even when the sun is pushed toward the path in the copy only.
  const { sb, body } = mk();
  sb.off[3 * 3] = 0;
  sb.off[3 * 3 + 2] = -80; // system 3 now sits on the origin... the body starts inside it
  const o2 = new Float64Array(30);
  const r2 = A.aimAhead(A.newAim(), sb, systems, 4, strength, P.ownStep, body, [10, 0, 0], 2, 1 / 60, o2, 1);
  assert.equal(r2.hit, 3, '4: the suns are tested where the copy has them (off)');
  assert.equal(r2.points, 1);
}

// 5. Junk.
{
  const w = world(3);
  const aim = A.newAim();
  const out = new Float64Array(1800).fill(7);
  const call = (v, seconds, h, o = out, stepper = P.ownStep, count = w.count, strength = 1) => A.aimAhead(aim, w.sb, w.systems, count, strength, stepper, w.body, v, seconds, h, o, 6);
  const none = (r, why) => assert.deepEqual({ ...r }, { points: 0, hit: -1 }, `5: ${why}`);
  none(call([5, 0, 5], 0, 1 / 60), 'seconds 0');
  none(call([5, 0, 5], -3, 1 / 60), 'negative seconds');
  none(call([5, 0, 5], Number.NaN, 1 / 60), 'NaN seconds');
  none(call([5, 0, 5], Infinity, 1 / 60), 'infinite seconds');
  none(call([5, 0, 5], 5, 0), 'h 0');
  none(call([5, 0, 5], 5, -1 / 60), 'negative h');
  none(call([5, 0, 5], 5, Number.NaN), 'NaN h');
  none(call([Number.NaN, 0, 5], 5, 1 / 60), 'NaN v');
  none(call([5, Infinity, 5], 5, 1 / 60), 'infinite v');
  none(call([5, 0], 5, 1 / 60), 'short v');
  none(call(null, 5, 1 / 60), 'null v');
  none(call([5, 0, 5], 5, 1 / 60, new Float64Array(2)), 'no room in out');
  none(call([5, 0, 5], 0.001, 1 / 60), 'less than one substep');
  none(call([5, 0, 5], 5, 1 / 60, out, () => { throw new Error('x'); }), 'a stepper that throws (and it does not throw)');
  assert.ok(out.every((x) => x === 7), '5: junk wrote nothing');
  assert.doesNotThrow(() => call([5, 0, 5], 5, 1 / 60, out, null), '5: no stepper');
  assert.doesNotThrow(() => call([5, 0, 5], 5, 1 / 60, out, P.ownStep, Number.NaN), '5: NaN count');
  assert.doesNotThrow(() => call([5, 0, 5], 5, 1 / 60, out, P.ownStep, 1e9), '5: huge count');
  assert.doesNotThrow(() => A.aimAhead(aim, w.sb, w.systems, 50, 1, P.ownStep, null, [1, 1, 1], 5, 1 / 60, out), '5: no body');
  assert.doesNotThrow(() => A.aimAhead(aim, w.sb, w.systems, 50, Number.NaN, P.ownStep, w.body, [1, 1, 1], 5, 1 / 60, out), '5: NaN strength');
  assert.doesNotThrow(() => A.newAim(Number.NaN));
  assert.doesNotThrow(() => A.newAim(-5));
  const g = call([5, 0, 5], 2, 1 / 60, out, P.ownStep, w.count, 1);
  assert.equal(g.points, 20, '5: a good call after the junk is fine (2 s, every 6 default)');
}

// 6. No randomness and no clock.
{
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const bad of [/Math\.random/, /\bDate\b/, /performance\s*\./, /\bsetTimeout\b/, /crypto/])
    assert.ok(!bad.test(code), `6: the source uses ${bad}`);
}

// 3. No allocation per call (a FRESH copy of the module, world of planets only: ownStep itself allocates a puller per sun or hole).
{
  const fresh = new Map();
  const Af = load(SRC, fresh);
  const Pf = load(path.join(DIR, '..', 'starfieldplus', 'powers.ts'), fresh);
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const w = world(11, { planetsOnly: true }, Pf);
  holdIt(w);
  const aim = Af.newAim(600);
  const out = new Float32Array(1800);
  const v = [8, 0, 3];
  const strength = Pf.pullOf(50);
  const grow = (body) => {
    gc();
    let prev = process.memoryUsage().heapUsed;
    let up = 0;
    for (let i = 0; i < 40000; i += 1) {
      body(i);
      if (i % 100 === 99) {
        const now = process.memoryUsage().heapUsed;
        if (now > prev) up += now - prev;
        prev = now;
      }
    }
    return up;
  };
  let sink = 0;
  const run = (call) =>
    grow((i) => {
      v[0] = 8 + Math.sin(i / 50) * 3;
      v[2] = 3 + Math.cos(i / 70) * 3;
      if (call) sink += Af.aimAhead(aim, w.sb, w.systems, w.count, strength, Pf.ownStep, w.body, v, 1, 1 / 60, out, 6).points;
    });
  run(true); // warm up (the pool grows here)
  const control = run(false);
  const used = run(true);
  assert.ok(sink > 0);
  const slack = 1_000_000;
  assert.ok(used <= control + slack, `3: aimAhead grew the heap by ${used} bytes over 40000 calls (control ${control})`);
}

if (process.env.AIM_MEASURE || process.argv.includes('--measure')) {
  const w = world(21, { planetsOnly: true });
  while (w.sb.free.length < 1000) P.addFree(w.sb, P.PLANET, { x: (Math.random() - 0.5) * 300, y: 0, z: (Math.random() - 0.5) * 300 }, { x: 0, y: 0, z: 0 }, 0.01, 0.2, 0, 0);
  const systems = [];
  for (let k = 0; k < 320; k += 1) systems.push(system(((k * 37) % 300) - 150, ((k * 11) % 40) - 20, ((k * 53) % 300) - 150, 2));
  const aim = A.newAim(600);
  const out = new Float32Array(1800);
  const times = [];
  for (let i = 0; i < 4; i += 1) {
    const t0 = process.hrtime.bigint();
    const r = A.aimAhead(aim, w.sb, systems, 320, 1, P.ownStep, w.body, [6, 0, 4], 10, 1 / 60, out, 6);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    if (i === 0) console.log(`measure: ${r.points} points, hit ${r.hit}`);
  }
  console.log(`measure [${os.hostname()}, ${os.cpus()[0].model.trim()}, node ${process.version}]: 1000 bodies, 320 systems, 10 s, h 1/60, ownStep: ms per call ${times.map((t) => t.toFixed(1)).join(', ')}`);
}

console.log('check-cyclical-aim: OK');
