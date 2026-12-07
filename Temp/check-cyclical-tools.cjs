/**
 * CYCLICAL OMEGA's SANDBOX body tools (app/lib/backdrops/cyclical/sandbox-tools.ts, "PORTABLE: TOOLS"), held on real nbody
 * worlds (the module is transpiled in memory with the nbody it imports; nothing is written):
 *   1. a PLANET placed by the tool (no drag) goes round the strongest pull: its speed is the circular speed, across the
 *      line to the sun; it stays bound for 100 orbits, with the sun at rest and moving;
 *   2. NOVA keeps the mass and (to 1e-9 of the burst's own scale) the momentum, adds 8 fragments that fly away, leaves a
 *      lighter remnant, does nothing to a black hole or an empty world, and picks the body nearest the press;
 *   3. MOVE sets the nearest body's velocity to drag x THROW_SCALE, and only that one's; no drag, no change;
 *   4. aimPath is the flight: the predicted points equal the real flight's, step for step, for 10 s (1e-9);
 *   5. HOLE swallows a body inside its mouth, WELL (same mass scale, almost no radius) does not: the planet keeps orbiting;
 *   6. the bodies' numbers (STAR, PLANET, HOLE, WELL, a drag throws at drag x THROW_SCALE);
 *   7. inputs are never changed: frozen `at` and `drag` pass; toolBody and aimPath leave the world exactly as it was.
 * TOOLS_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-tools.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const REAL = path.join(DIR, 'sandbox-tools.ts');
const T = loadTs(process.env.TOOLS_SRC || REAL, REAL);
const N = loadTs(path.join(DIR, 'nbody.ts'));
const { HOLE, PLANET, SUN } = N;

const world = (options = {}) => N.newWorld({ ...options, limits: { budgetMs: 0, ...options.limits } });
const frozen = (a) => Object.freeze([...a]);
const idx = (w, id) => N.indexOf(w, id);
const dist = (w, i, j) => Math.hypot(w.x[i] - w.x[j], w.y[i] - w.y[j], w.z[i] - w.z[j]);
const sunWorld = (v = [0, 0, 0]) => {
  const w = world();
  N.addBody(w, { kind: SUN, x: 0, y: 0, z: 0, vx: v[0], vy: v[1], vz: v[2], m: 1.6, r: 0.8 });
  return w;
};
const state = (w) => JSON.stringify([w.n, w.time, w.carry, w.nextId, w.accValid, [...w.id.subarray(0, w.n)], ...['x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r', 'tag'].map((k) => [...w[k].subarray(0, w.n)]), w.events.length]);

assert.equal(typeof T.THROW_SCALE, 'number', 'THROW_SCALE is stated');

// 6. the bodies' numbers.
{
  const w = world();
  const at = frozen([1, 2, 3]);
  const s = T.toolBody(w, 'STAR', at);
  assert.deepEqual([s.kind, s.m, s.r, s.x, s.y, s.z, s.vx, s.vy, s.vz], [SUN, 1.6, 0.8, 1, 2, 3, 0, 0, 0], 'STAR');
  const p = T.toolBody(w, 'PLANET', at);
  assert.deepEqual([p.kind, p.m, p.r, p.vx, p.vy, p.vz], [PLANET, 0.06, 0.3, 0, 0, 0], 'PLANET in an empty world is still');
  const h = T.toolBody(w, 'HOLE', at);
  assert.deepEqual([h.kind, h.m, h.r], [HOLE, 25, 1.2], 'HOLE');
  const e = T.toolBody(w, 'WELL', at);
  assert.equal(e.kind, SUN, 'a WELL is not a hole');
  assert.equal(e.m, 45, 'WELL mass');
  assert.ok(e.r < 0.1, 'WELL has almost no radius');
  assert.equal(e.tag, -1, 'WELL is marked (tag -1) for the drawing to leave unseen');
  assert.equal(T.WELL_TAG, -1);
  for (const tool of ['STAR', 'PLANET', 'HOLE', 'WELL']) {
    const d = frozen([2, -1, 0.5]);
    const b = T.toolBody(w, tool, at, d);
    const k = T.THROW_SCALE;
    assert.deepEqual([b.vx, b.vy, b.vz], [2 * k, -1 * k, 0.5 * k], `${tool}: a drag throws at drag x THROW_SCALE`);
  }
  assert.equal(T.toolBody(w, 'STAR', at, frozen([0, 0, 0])).vx, 0, 'a zero drag is a still body');
}

// 1. a PLANET goes round the strongest pull, and stays bound for 100 orbits.
for (const [name, sunV, d] of [
  ['sun at rest', [0, 0, 0], 3],
  ['sun moving', [0.4, -0.2, 0.1], 3],
  ['a wider orbit', [0, 0, 0], 7],
]) {
  const w = sunWorld(sunV);
  const at = frozen([d, 0, 0]);
  const before = state(w);
  const body = T.toolBody(w, 'PLANET', at);
  assert.equal(state(w), before, `${name}: toolBody leaves the world alone`);
  const rel = [body.vx - sunV[0], body.vy - sunV[1], body.vz - sunV[2]];
  const speed = Math.hypot(...rel);
  const want = Math.sqrt((w.g * (1.6 + 0.06) * d * d) / Math.pow(d * d + w.soft * w.soft, 1.5));
  assert.ok(Math.abs(speed - want) < 1e-9 * want, `${name}: the circular speed (${speed} vs ${want})`);
  assert.ok(Math.abs(rel[0]) < 1e-9 * speed, `${name}: across the line to the sun, not along it`);
  const res = T.applyTool(w, 'PLANET', at);
  assert.equal(res.added.length, 1);
  assert.deepEqual(res.changed, []);
  const pid = res.added[0];
  const T0 = (2 * Math.PI * d) / want;
  const steps = Math.ceil((100 * T0) / w.limits.h);
  let lo = Infinity;
  let hi = 0;
  for (let k = 0; k < steps; k += 1) {
    N.substep(w, w.limits.h);
    const pi = idx(w, pid);
    assert.ok(pi >= 0 && w.n === 2, `${name}: the planet is swallowed at step ${k}`);
    const r = dist(w, pi, idx(w, 1));
    lo = Math.min(lo, r);
    hi = Math.max(hi, r);
  }
  assert.ok(lo > 0.9 * d && hi < 1.1 * d, `${name}: stays on its orbit for 100 orbits (${lo.toFixed(3)} to ${hi.toFixed(3)}, at ${d})`);
}
// A planet goes round the STRONGEST pull: beside a hole and a far small star, it takes the hole's.
{
  const w = world();
  N.addBody(w, { kind: HOLE, x: 0, y: 0, z: 0, m: 25, r: 1.2 });
  N.addBody(w, { kind: SUN, x: 0, y: 9, z: 0, m: 1.6, r: 0.8 });
  const b = T.toolBody(w, 'PLANET', frozen([0, 6, 0]));
  const want = Math.sqrt((w.g * (25 + 0.06) * 36) / Math.pow(36 + w.soft ** 2, 1.5));
  assert.ok(Math.abs(Math.hypot(b.vx, b.vy, b.vz) - want) < 1e-9 * want, 'round the strongest attractor, not the nearest');
}

// 2. NOVA.
{
  const w = world();
  N.addBody(w, { kind: SUN, x: 0, y: 0, z: 0, vx: 0.3, vy: -0.1, vz: 0.05, m: 1.6, r: 0.8 });
  N.addBody(w, { kind: SUN, x: 40, y: 0, z: 0, vx: -0.2, vy: 0.5, vz: 0, m: 2.2, r: 0.9 });
  N.addBody(w, { kind: PLANET, x: -30, y: 10, z: 0, vx: 0.1, vy: 0.1, vz: 0.1, m: 0.06, r: 0.3 });
  const m0 = N.totalMass(w);
  const p0 = N.momentum(w);
  const n0 = w.n;
  const at = frozen([39, 1, 0]);
  const res = T.applyTool(w, 'NOVA', at);
  assert.deepEqual(res.changed, [2], 'the body nearest the press (the second star) is the one that bursts');
  assert.equal(res.added.length, 8, 'eight fragments');
  assert.equal(w.n, n0 + 8);
  assert.ok(Math.abs(N.totalMass(w) - m0) < 1e-12 * m0, 'mass is kept');
  const p1 = N.momentum(w);
  let scale = 0;
  for (let i = 0; i < w.n; i += 1) scale += w.m[i] * Math.hypot(w.vx[i], w.vy[i], w.vz[i]);
  const dp = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  assert.ok(dp < 1e-9 * scale, `NOVA keeps momentum (off by ${dp / scale} of the scale)`);
  const ri = idx(w, 2);
  assert.ok(w.m[ri] < 2.2 && w.m[ri] > 0, 'the remnant is lighter');
  for (const id of res.added) assert.ok(idx(w, id) >= 0 && w.m[idx(w, id)] > 0 && w.kind[idx(w, id)] === PLANET, 'fragments are bodies of mass');
  // They fly away: no fragment is bound to the remnant, and each is farther from it after a second.
  const far0 = res.added.map((id) => dist(w, idx(w, id), ri));
  for (let k = 0; k < 60; k += 1) N.substep(w, w.limits.h);
  const ri2 = idx(w, 2);
  res.added.forEach((id, k) => {
    const fi = idx(w, id);
    assert.ok(fi >= 0, 'a fragment is gone');
    assert.ok(dist(w, fi, ri2) > far0[k] + 0.5, 'a fragment flies outward');
  });
  // A nova that starts from rest keeps zero momentum.
  const w2 = sunWorld();
  const q = T.applyTool(w2, 'NOVA', [0, 0, 0]);
  const pz = N.momentum(w2);
  assert.ok(Math.hypot(...pz) < 1e-9, `rest stays rest in total (${pz})`);
  assert.equal(q.added.length, 8);
  // A black hole does not burst; an empty world has nothing to burst.
  const w3 = world();
  N.addBody(w3, { kind: HOLE, x: 0, y: 0, z: 0, m: 25, r: 1.2 });
  const s3 = state(w3);
  assert.deepEqual(T.applyTool(w3, 'NOVA', [0, 0, 0]), { added: [], changed: [] });
  assert.equal(state(w3), s3, 'a hole is unchanged');
  assert.deepEqual(T.applyTool(world(), 'NOVA', [0, 0, 0]), { added: [], changed: [] });
}

// 3. MOVE.
{
  const w = world();
  N.addBody(w, { kind: SUN, x: 0, y: 0, z: 0, vx: 1, m: 1.6, r: 0.8 });
  N.addBody(w, { kind: SUN, x: 50, y: 0, z: 0, vx: -1, m: 1.6, r: 0.8 });
  const before = state(w);
  assert.deepEqual(T.applyTool(w, 'MOVE', [49, 0, 0]), { added: [], changed: [] }, 'no drag: nothing changes') ;
  assert.equal(state(w), before);
  const drag = frozen([2, -1.5, 0.5]);
  const res = T.applyTool(w, 'MOVE', frozen([49, 0, 0]), drag);
  assert.deepEqual(res, { added: [], changed: [2] }, 'the nearer body moved');
  const k = T.THROW_SCALE;
  assert.deepEqual([w.vx[1], w.vy[1], w.vz[1]], [2 * k, -1.5 * k, 0.5 * k], 'velocity follows the drag');
  assert.deepEqual([w.vx[0], w.vy[0], w.vz[0]], [1, 0, 0], 'the other body is as it was');
  assert.equal(w.n, 2);
  assert.deepEqual(T.applyTool(world(), 'MOVE', [0, 0, 0], drag), { added: [], changed: [] }, 'empty world');
  // Alone it then flies in a straight line at that velocity.
  const solo = world();
  N.addBody(solo, { kind: SUN, x: 1, y: 2, z: 3, m: 1, r: 0.5 });
  T.applyTool(solo, 'MOVE', [1, 2, 3], drag);
  for (let s = 0; s < 60; s += 1) N.substep(solo, 1 / 60);
  assert.ok(Math.abs(solo.x[0] - (1 + 2 * k)) < 1e-9 && Math.abs(solo.y[0] - (2 - 1.5 * k)) < 1e-9, 'it flies at the velocity the drag gave');
}

// 4. aimPath is the flight.
for (const [tool, at, drag] of [
  ['PLANET', [4, 1, 0], [0.5, 2.2, 0.3]],
  ['STAR', [-5, 4, 1], [1.2, -0.6, 0]],
  ['HOLE', [9, -3, 0], [-1.5, 0.9, 0.2]],
]) {
  const w = world();
  N.addBody(w, { kind: SUN, x: 0, y: 0, z: 0, m: 1.6, r: 0.8 });
  N.addBody(w, { kind: PLANET, x: 6, y: 0, z: 0, vy: 2.4, m: 0.06, r: 0.3 });
  N.addBody(w, { kind: SUN, x: -9, y: -9, z: 2, vx: 0.4, m: 1.6, r: 0.8 });
  const a = frozen(at);
  const d = frozen(drag);
  const seconds = 10;
  const out = new Float64Array(3 * 601);
  const before = state(w);
  const path = T.aimPath(w, tool, a, d, seconds, out);
  assert.equal(state(w), before, `${tool}: aimPath leaves the world alone`);
  if (tool === 'PLANET') assert.equal(path.hit, -1, 'the planet throw flies free');
  if (path.hit < 0) assert.equal(path.points, 601, `${tool}: a point each step, the start first`);
  assert.ok(path.points > 30, `${tool}: a line of some length (${path.points})`);
  const real = world();
  N.restore(real, N.snapshot(w));
  const made = T.applyTool(real, tool, at, drag);
  const id = made.added[0];
  let worst = 0;
  for (let k = 0; k < path.points; k += 1) {
    const i = idx(real, id);
    assert.ok(i >= 0, `${tool}: the real flight merged at step ${k}, before the line ended`);
    worst = Math.max(worst, Math.hypot(out[k * 3] - real.x[i], out[k * 3 + 1] - real.y[i], out[k * 3 + 2] - real.z[i]));
    N.substep(real, real.limits.h);
  }
  if (path.hit >= 0) assert.equal(idx(real, id), -1, `${tool}: the line ended where the real throw merged`);
  assert.ok(worst < 1e-9, `${tool}: the dotted line is the flight (worst gap ${worst})`);
  const last = (path.points - 1) * 3;
  assert.ok(Math.hypot(out[last] - out[0], out[last + 1] - out[1], out[last + 2] - out[2]) > 1, `${tool}: the line goes somewhere`);
}
{
  // Aimed at the sun, the line ends in it.
  const w = sunWorld();
  const out = new Float64Array(3 * 601);
  const path = T.aimPath(w, 'PLANET', [6, 0, 0], [-3, 0, 0], 10, out);
  assert.equal(path.hit, 1, 'a throw at the sun hits it');
  const none = T.aimPath(w, 'NOVA', [0, 0, 0], [1, 1, 1], 10, out);
  assert.equal(none.points, 0, 'NOVA has no line');
  assert.equal(T.aimPath(w, 'MOVE', [0, 0, 0], [1, 1, 1], 10, out).points, 0, 'MOVE has no line');
}

// 5. HOLE swallows, WELL does not.
for (const tool of ['HOLE', 'WELL']) {
  const w = world();
  assert.equal(T.applyTool(w, tool, frozen([0, 0, 0])).added.length, 1);
  const res = T.applyTool(w, 'PLANET', frozen([2.5, 0, 0]));
  const pid = res.added[0];
  if (tool === 'HOLE') {
    N.substep(w, w.limits.h);
    assert.equal(w.n, 1, 'a hole swallows a body inside its mouth');
    assert.equal(w.kind[0], HOLE);
    assert.ok(Math.abs(w.m[0] - 25.06) < 1e-12, 'it keeps the mass');
    assert.equal(idx(w, pid), -1);
  } else {
    let lo = Infinity;
    let hi = 0;
    for (let k = 0; k < 1200; k += 1) {
      N.substep(w, w.limits.h);
      assert.equal(w.n, 2, `a well swallows nothing (step ${k})`);
      const r = dist(w, 0, 1);
      lo = Math.min(lo, r);
      hi = Math.max(hi, r);
    }
    assert.ok(lo > 1.5 && hi < 3.5, `the planet keeps orbiting the well (${lo.toFixed(2)} to ${hi.toFixed(2)})`);
  }
}

// 7. inputs are never changed (frozen arrays throw if written), for every tool.
for (const tool of ['STAR', 'PLANET', 'HOLE', 'WELL', 'NOVA', 'MOVE']) {
  const w = sunWorld();
  const at = frozen([3, 1, 0.5]);
  const drag = frozen([1, 1, 0]);
  const before = state(w);
  assert.doesNotThrow(() => T.toolBody(w, tool, at, drag), `${tool} toolBody with frozen input`);
  assert.doesNotThrow(() => T.aimPath(w, tool, at, drag, 2, new Float32Array(300)), `${tool} aimPath with frozen input`);
  assert.equal(state(w), before, `${tool}: toolBody and aimPath do not touch the world`);
  assert.doesNotThrow(() => T.applyTool(w, tool, at, drag), `${tool} applyTool with frozen input`);
  assert.deepEqual([...at], [3, 1, 0.5]);
  assert.deepEqual([...drag], [1, 1, 0]);
}

console.log('check-cyclical-tools: ok (planet orbits 100x, nova momentum, move, aimPath = flight, hole vs well, inputs untouched)');
