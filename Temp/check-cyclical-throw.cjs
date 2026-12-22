/**
 * CYCLICAL OMEGA's thrown galaxy (app/lib/backdrops/cyclical/throw.ts, "PORTABLE: THROW"), held on real nbody worlds
 * (transpiled in memory; nothing written):
 *   1. discOf: the same seed gives the same disc (bytes), another seed another; total mass as asked; the core first; all
 *      within the radius and flat; no Math.random (it is made to throw while discOf runs);
 *   2. throwGalaxy's momentum is the stars' mass times the velocity (to 1e-10), even when the stars drift on their own; their
 *      centre of mass lands on `from`; ids come back in the stars' order; the stars passed in are never changed (frozen);
 *   3. spin: the disc's angular momentum about its own centre is `spin` times the given (0.5, 1, 2, 0, -1), and a spinning
 *      disc is still the same stars;
 *   4. alone, the disc stays bound in its own frame for 20 rotations: internal energy negative, nearly every star still
 *      within three radii of the centre of mass (at least 90%), which has moved exactly at `velocity`;
 *   5. 1,000 stars are added in well under THROW_BUDGET_MS (printed, with the machine's name).
 * THROW_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-throw.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const REAL = path.join(DIR, 'throw.ts');
const T = loadTs(process.env.THROW_SRC || REAL, REAL);
const N = loadTs(path.join(DIR, 'nbody.ts'));
const world = (options = {}) => N.newWorld({ ...options, limits: { budgetMs: 0, ...options.limits } });
const THROW_BUDGET_MS = 20;

const frozenStars = (stars) => Object.freeze(stars.map((s) => Object.freeze({ ...s })));
const noRandom = (fn) => {
  const real = Math.random;
  Math.random = () => {
    throw new Error('Math.random used');
  };
  try {
    return fn();
  } finally {
    Math.random = real;
  }
};
const bodiesOf = (w, ids) =>
  ids.map((id) => {
    const i = N.indexOf(w, id);
    return { kind: w.kind[i], x: w.x[i], y: w.y[i], z: w.z[i], vx: w.vx[i], vy: w.vy[i], vz: w.vz[i], m: w.m[i], r: w.r[i], tag: w.tag[i] };
  });
const com = (bs) => {
  const m = bs.reduce((t, b) => t + b.m, 0);
  return [bs.reduce((t, b) => t + b.m * b.x, 0) / m, bs.reduce((t, b) => t + b.m * b.y, 0) / m, bs.reduce((t, b) => t + b.m * b.z, 0) / m];
};

// 1. discOf.
{
  const a = noRandom(() => T.discOf(7, 200, 100, 20));
  const b = noRandom(() => T.discOf(7, 200, 100, 20));
  assert.equal(JSON.stringify(a), JSON.stringify(b), 'the same seed, the same disc');
  assert.notEqual(JSON.stringify(a), JSON.stringify(T.discOf(8, 200, 100, 20)), 'another seed, another disc');
  assert.equal(a.length, 200);
  const M = a.reduce((t, s) => t + s.m, 0);
  assert.ok(Math.abs(M - 100) < 1e-12 * 100, `total mass as asked (${M})`);
  assert.ok(Math.abs(a[0].m - 100 * T.CORE_SHARE) < 1e-12, 'the core comes first, with its share');
  assert.deepEqual([a[0].x, a[0].y, a[0].z], [0, 0, 0]);
  for (const s of a.slice(1)) {
    assert.ok(Math.hypot(s.x, s.y) <= 20 * (1 + 1e-12), 'within the radius');
    assert.ok(Math.abs(s.z) <= 0.05 * 20, 'flat (under a twentieth of the radius thick)');
    assert.ok(Math.hypot(s.x, s.y) >= T.INNER * 20 * (1 - 1e-12), 'not inside the inner edge');
    assert.ok(s.x * s.vy - s.y * s.vx > 0, 'turning counter-clockwise seen from +z');
  }
  assert.equal(T.discOf(1, 1, 5, 3).length, 1, 'a disc of one is its core');
  assert.equal(T.discOf(1, 1, 5, 3)[0].m, 5);
  // Different counts keep the whole mass.
  for (const n of [2, 10, 1000]) assert.ok(Math.abs(T.discOf(3, n, 50, 10).reduce((t, s) => t + s.m, 0) - 50) < 1e-11, `mass kept for ${n}`);
}

// 2. momentum, centre, ids, inputs.
{
  const base = T.discOf(7, 200, 100, 20);
  for (const [name, drift] of [['no drift', [0, 0, 0]], ['a drift of its own', [0.7, -0.3, 0.2]]]) {
    const stars = frozenStars(base.map((s) => ({ ...s, vx: s.vx + drift[0], vy: s.vy + drift[1], vz: s.vz + drift[2], x: s.x + 5, y: s.y - 2 })));
    const w = world();
    N.addBody(w, { kind: 0, x: 500, y: 0, z: 0, m: 1, r: 0.5 }); // something else already there
    const p0 = N.momentum(w);
    const from = Object.freeze([100, -40, 12]);
    const v = Object.freeze([3, -1, 0.5]);
    const ids = T.throwGalaxy(w, stars, from, v);
    assert.equal(ids.length, stars.length, `${name}: one id each`);
    assert.equal(new Set(ids).size, ids.length, `${name}: ids are distinct`);
    assert.equal(w.n, stars.length + 1);
    ids.forEach((id, k) => assert.equal(w.m[N.indexOf(w, id)], stars[k].m, `${name}: id ${k} is star ${k}`));
    const M = stars.reduce((t, s) => t + s.m, 0);
    const p1 = N.momentum(w);
    const dp = Math.hypot(p1[0] - p0[0] - M * v[0], p1[1] - p0[1] - M * v[1], p1[2] - p0[2] - M * v[2]);
    assert.ok(dp < 1e-10 * M * Math.hypot(...v), `${name}: momentum is mass x velocity (off by ${dp})`);
    const c = com(bodiesOf(w, ids));
    assert.ok(Math.hypot(c[0] - from[0], c[1] - from[1], c[2] - from[2]) < 1e-9, `${name}: the centre of mass is at from (${c})`);
    // Seen from the disc's own centre, nothing drifts.
    const own = bodiesOf(w, ids);
    const ux = own.reduce((t, b) => t + b.m * b.vx, 0) / M - v[0];
    assert.ok(Math.abs(ux) < 1e-10, `${name}: no drift of its own`);
    assert.equal(stars[0].x, base[0].x + 5, `${name}: the stars passed in are as they were`);
  }
  assert.deepEqual(T.throwGalaxy(world(), [], [0, 0, 0], [1, 1, 1]), [], 'no stars, no ids');
}

// 3. spin.
{
  const base = T.discOf(5, 120, 80, 15);
  const Lz = (spin) => {
    const w = world();
    const ids = T.throwGalaxy(w, base, [0, 0, 0], [1, 2, 3], spin);
    return T.spinOf(bodiesOf(w, ids));
  };
  const L1 = Lz(1);
  assert.ok(L1[2] > 0, 'a disc turning counter-clockwise has positive Lz');
  const wAs = world();
  const idsAs = T.throwGalaxy(wAs, base, [0, 0, 0], [0, 0, 0]);
  const given = T.spinOf(base);
  const kept = T.spinOf(bodiesOf(wAs, idsAs));
  assert.ok(Math.abs(kept[2] - given[2]) < 1e-9 * Math.abs(given[2]), 'by default the spin is as given');
  for (const spin of [0.5, 2, -1]) {
    const L = Lz(spin);
    assert.ok(Math.abs(L[2] / L1[2] - spin) < 0.02, `spin ${spin}: Lz is ${spin} x the given (${L[2] / L1[2]})`);
  }
  const L0 = Lz(0);
  assert.ok(Math.abs(L0[2]) < 0.02 * L1[2], `spin 0: no turning (${L0[2] / L1[2]})`);
  // Positions do not depend on the spin.
  const wA = world();
  const wB = world();
  const a = bodiesOf(wA, T.throwGalaxy(wA, base, [1, 1, 1], [0, 0, 0], 1));
  const b = bodiesOf(wB, T.throwGalaxy(wB, base, [1, 1, 1], [0, 0, 0], 2));
  assert.deepEqual(a.map((s) => [s.x, s.y, s.z, s.m]), b.map((s) => [s.x, s.y, s.z, s.m]), 'spin changes only the velocities');
}

// 4. bound in its own frame for 20 rotations when alone.
{
  const radius = 20;
  const soft = T.softFor(radius);
  assert.equal(soft, T.SOFT_PER_RADIUS * radius);
  const stars = T.discOf(3, 150, 100, radius, { soft });
  const w = world({ soft });
  const from = [10, -5, 2];
  const V = [2, 0.5, -0.25];
  const ids = T.throwGalaxy(w, stars, from, V);
  const M = N.totalMass(w);
  // One rotation: at half the radius, the circular speed of the mass inside.
  const half = radius / 2;
  const inside = stars.reduce((t, s) => (Math.hypot(s.x, s.y) < half ? t + s.m : t), 0);
  const turn = (2 * Math.PI * half) / Math.sqrt((w.g * inside) / half);
  const steps = Math.ceil((20 * turn) / w.limits.h);
  for (let k = 0; k < steps; k += 1) N.substep(w, w.limits.h);
  const t = w.time;
  const c = com(bodiesOf(w, ids.filter((id) => N.indexOf(w, id) >= 0)));
  const want = [from[0] + V[0] * t, from[1] + V[1] * t, from[2] + V[2] * t];
  assert.ok(Math.hypot(c[0] - want[0], c[1] - want[1], c[2] - want[2]) < 1e-6 * Math.max(1, t), `the centre of mass flew at velocity (${c} vs ${want})`);
  // Bound: each body's own energy (its motion in the centre-of-mass frame plus its potential from every other body) is negative.
  const e2 = w.soft * w.soft;
  let bound = 0;
  let near = 0;
  for (let i = 0; i < w.n; i += 1) {
    let phi = 0;
    for (let j = 0; j < w.n; j += 1) if (j !== i) phi -= (w.g * w.m[j]) / Math.sqrt((w.x[i] - w.x[j]) ** 2 + (w.y[i] - w.y[j]) ** 2 + (w.z[i] - w.z[j]) ** 2 + e2);
    const kin = 0.5 * ((w.vx[i] - V[0]) ** 2 + (w.vy[i] - V[1]) ** 2 + (w.vz[i] - V[2]) ** 2);
    if (kin + phi < 0) bound += 1;
    if (Math.hypot(w.x[i] - c[0], w.y[i] - c[1], w.z[i] - c[2]) < 3 * radius) near += 1;
  }
  const internal = bound;
  assert.ok(bound >= 0.9 * w.n, `bound in its own frame: ${bound} of ${w.n} bodies have negative energy after ${steps} steps`);
  assert.ok(near >= 0.9 * w.n, `after ${steps} steps (${(steps * w.limits.h).toFixed(0)} s, 20 turns) ${near} of ${w.n} bodies still within 3 radii`);
  console.log(`disc of 150 after 20 turns: ${near} of ${w.n} bodies within 3 radii, ${bound} bound (of ${w.n})`);
}

// 5. 1,000 stars in well under a stated time (a timing printed, not a speed claim about the site).
{
  const stars = T.discOf(1, 1000, 500, 40);
  const times = [];
  for (let k = 0; k < 7; k += 1) {
    const w = world();
    const t0 = process.hrtime.bigint();
    const ids = T.throwGalaxy(w, stars, [0, 0, 0], [1, 0, 0]);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    assert.equal(ids.length, 1000);
    assert.equal(w.n, 1000);
  }
  times.sort((a, b) => a - b);
  const med = times[3];
  console.log(`throwGalaxy of 1000 stars: median ${med.toFixed(2)} ms on ${os.hostname()} (${os.cpus()[0].model.trim()}); limit ${THROW_BUDGET_MS} ms`);
  assert.ok(inTime(med < THROW_BUDGET_MS), `1,000 stars added in under ${THROW_BUDGET_MS} ms (${med} ms)`);
  const t0 = process.hrtime.bigint();
  T.discOf(1, 1000, 500, 40);
  console.log(`discOf of 1000 stars: ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(2)} ms`);
}

console.log('check-cyclical-throw: ok (disc by seed, momentum, spin, bound 20 turns, 1000 stars fast)');
