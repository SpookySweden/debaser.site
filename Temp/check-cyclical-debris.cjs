/**
 * CYCLICAL OMEGA's crash debris (app/lib/backdrops/cyclical/debris.ts, "PORTABLE: DEBRIS"), held on its own numbers and on a
 * real nbody world (transpiled in memory; nothing written):
 *   1. mass, momentum and centre of mass are exactly the two bodies' (to rounding), and the volume is kept, over 200 seeded
 *      collisions of every mass ratio and angle, slow and fast;
 *   2. slow collisions (relative speed under DEBRIS_RATIO x the pair's escape speed) merge: no fragments, one body of the
 *      whole mass; fast ones shed DEBRIS_COUNT fragments; the line sits at the stated ratio; a black hole never sheds;
 *   3. the debris keeps gravity: put in a world, 50 turns of its ring later a share of it is still bound and still orbiting
 *      the remnant, some has flown away, and the world's mass and momentum have not changed (merges on);
 *   4. deterministic (the same input, the same bytes; no random numbers) and the inputs (frozen) are never changed;
 *   5. applyShed turns a fast merge nbody just made into a remnant and fragments in the world, mass and momentum exact;
 *      a slow one is left standing.
 * DEBRIS_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-debris.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const REAL = path.join(DIR, 'debris.ts');
const D = loadTs(process.env.DEBRIS_SRC || REAL, REAL);
const N = loadTs(path.join(DIR, 'nbody.ts'));
const { HOLE, PLANET, SUN } = N;
const GG = loadTs(path.join(DIR, '..', 'starfieldplus', 'powers.ts')).G;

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
const world = (options = {}) => N.newWorld({ ...options, limits: { budgetMs: 0, ...options.limits } });
const deepFreeze = (o) => Object.freeze({ ...o });
const all = (s) => [s.remnant, ...s.fragments];
const sumMass = (bs) => bs.reduce((t, b) => t + b.m, 0);
const sumMom = (bs) => bs.reduce((t, b) => [t[0] + b.m * (b.vx ?? 0), t[1] + b.m * (b.vy ?? 0), t[2] + b.m * (b.vz ?? 0)], [0, 0, 0]);
const sumPos = (bs) => bs.reduce((t, b) => [t[0] + b.m * b.x, t[1] + b.m * b.y, t[2] + b.m * b.z], [0, 0, 0]);
const vesc = (a, b) => Math.sqrt((2 * GG * (a.m + b.m)) / (a.r + b.r));
/** Two bodies touching, closing at `ratio` x their escape speed along a unit direction (seeded). */
function collision(rand, ratio, o = {}) {
  const ma = o.ma ?? 0.2 + rand() * 3;
  const mb = o.mb ?? 0.05 + rand() * 3;
  const ra = 0.3 + rand() * 0.6;
  const rb = 0.2 + rand() * 0.6;
  const th = rand() * 2 * Math.PI;
  const ph = Math.acos(2 * rand() - 1);
  const n = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
  const a = { kind: o.kindA ?? SUN, m: ma, r: ra, x: 10 * rand(), y: 10 * rand(), z: 10 * rand(), vx: rand() - 0.5, vy: rand() - 0.5, vz: rand() - 0.5, tag: 3 };
  const b = { kind: o.kindB ?? SUN, m: mb, r: rb, x: a.x + n[0] * (ra + rb), y: a.y + n[1] * (ra + rb), z: a.z + n[2] * (ra + rb), vx: 0, vy: 0, vz: 0, tag: 7 };
  const s = ratio * vesc(a, b);
  // b moves toward a at s (plus its own drift).
  b.vx = a.vx - n[0] * s;
  b.vy = a.vy - n[1] * s;
  b.vz = a.vz - n[2] * s;
  return { a, b };
}
const relRatio = (c) => Math.hypot(c.b.vx - c.a.vx, c.b.vy - c.a.vy, c.b.vz - c.a.vz) / vesc(c.a, c.b);

assert.equal(typeof D.DEBRIS_RATIO, 'number');
assert.equal(D.DEBRIS_COUNT, 12, 'twelve fragments');

// 1. everything is kept, for slow and fast, whatever the masses and the angle.
{
  const rand = rng(11);
  let sheds = 0;
  for (let k = 0; k < 200; k += 1) {
    const c = collision(rand, k % 2 ? 0.3 + rand() : 1.6 + rand() * 3);
    const s = D.shed(c);
    if (s.fast) sheds += 1;
    const before = [c.a, c.b];
    const out = all(s);
    const M = sumMass(before);
    assert.ok(Math.abs(sumMass(out) - M) < 1e-14 * M, `mass kept (${sumMass(out)} vs ${M}, collision ${k})`);
    const p0 = sumMom(before);
    const p1 = sumMom(out);
    const scale = sumMom(before.map((b) => ({ ...b, vx: Math.abs(b.vx), vy: Math.abs(b.vy), vz: Math.abs(b.vz) }))).reduce((t, v) => t + v, 0);
    const dp = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    assert.ok(dp < 1e-12 * scale, `momentum kept (off ${dp}, scale ${scale}, collision ${k})`);
    const c0 = sumPos(before);
    const c1 = sumPos(out);
    const dc = Math.hypot(c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]);
    assert.ok(dc < 1e-12 * M * 30, `centre of mass kept (off ${dc}, collision ${k})`);
    const vol0 = c.a.r ** 3 + c.b.r ** 3;
    const vol1 = out.reduce((t, b) => t + b.r ** 3, 0);
    assert.ok(Math.abs(vol1 - vol0) < 1e-9 * vol0, `volume kept (${vol1} vs ${vol0}, collision ${k})`);
  }
  assert.ok(sheds > 60 && sheds < 140, `a mix of merges and sheds (${sheds} of 200)`);
}

// 2. slow merges, fast sheds, at the stated line; a hole swallows.
{
  const rand = rng(5);
  const line = D.DEBRIS_RATIO;
  for (const [ratio, fast] of [[0.1, false], [0.5, false], [line * 0.9, false], [line * 1.1, true], [3, true], [10, true]]) {
    const c = collision(rand, ratio);
    assert.ok(Math.abs(relRatio(c) - ratio) < 1e-6 * ratio, 'the test builds the ratio it asks for');
    const s = D.shed(c);
    assert.equal(s.fast, fast, `ratio ${ratio}: ${fast ? 'sheds' : 'merges'}`);
    assert.ok(Math.abs(s.ratio - ratio) < 1e-6 * ratio, `ratio reported (${s.ratio} vs ${ratio})`);
    assert.equal(s.fragments.length, fast ? D.DEBRIS_COUNT : 0, `ratio ${ratio}: fragments`);
    if (!fast) {
      const M = c.a.m + c.b.m;
      assert.ok(Math.abs(s.remnant.m - M) < 1e-14 * M, 'a merge holds the whole mass');
      assert.equal(s.remnant.kind, c.a.m >= c.b.m ? c.a.kind : c.b.kind);
    } else {
      const light = Math.min(c.a.m, c.b.m);
      const shed = s.fragments.reduce((t, f) => t + f.m, 0);
      assert.ok(shed > 0.29 * light && shed <= light * (1 + 1e-12), `a share of the lighter body is shed (${shed} of ${light})`);
      assert.ok(s.remnant.m > Math.max(c.a.m, c.b.m) - 1e-12, 'the remnant is at least the heavier body');
      for (const f of s.fragments) assert.ok(f.kind === PLANET && f.m > 0 && f.r > 0, 'fragments are small bodies of mass');
    }
  }
  // Faster sheds more.
  const same = (r) => D.shed(collision(rng(9), r)).fragments.reduce((t, f) => t + f.m, 0);
  assert.ok(same(4) > same(1.7), 'a faster crash sheds more');
  // A black hole never sheds.
  const hole = collision(rand, 6, { kindA: HOLE, ma: 25 });
  const hs = D.shed(hole);
  assert.equal(hs.fast, false);
  assert.equal(hs.fragments.length, 0);
  assert.equal(hs.remnant.kind, HOLE, 'a hole stays a hole');
  assert.ok(Math.abs(hs.remnant.m - (hole.a.m + hole.b.m)) < 1e-12);
}

// 3. the debris keeps gravity.
{
  const c = {
    a: { kind: SUN, m: 1.6, r: 0.8, x: -3, y: 0, z: 0, vx: 7, vy: 0, vz: 0, tag: 1 },
    b: { kind: SUN, m: 0.4, r: 0.5, x: 3, y: 0, z: 0, vx: -7, vy: 0, vz: 0, tag: 2 },
  };
  const s = D.shed(c);
  assert.ok(s.fast, 'a hard crash');
  const w = world();
  const ids = all(s).map((b) => N.addBody(w, b));
  const remId = ids[0];
  const M0 = N.totalMass(w);
  const P0 = N.momentum(w);
  const debris = ids.slice(1);
  const rem0 = w.m[0];
  const rho = Math.hypot(w.x[1] - w.x[0], w.y[1] - w.y[0], w.z[1] - w.z[0]);
  const circ = Math.sqrt((w.g * rem0 * rho * rho) / Math.pow(rho * rho + w.soft ** 2, 1.5));
  const turn = (2 * Math.PI * rho) / circ;
  const steps = Math.ceil((50 * turn) / w.limits.h);
  for (let k = 0; k < steps; k += 1) N.substep(w, w.limits.h);
  const ri = N.indexOf(w, remId);
  assert.ok(ri >= 0, 'the remnant is still there');
  let boundAlive = 0;
  let escaped = 0;
  let accreted = 0;
  let aliveMass = 0;
  for (const id of debris) {
    const i = N.indexOf(w, id);
    if (i < 0) {
      accreted += 1;
      continue;
    }
    const dx = w.x[i] - w.x[ri];
    const dy = w.y[i] - w.y[ri];
    const dz = w.z[i] - w.z[ri];
    const v2 = (w.vx[i] - w.vx[ri]) ** 2 + (w.vy[i] - w.vy[ri]) ** 2 + (w.vz[i] - w.vz[ri]) ** 2;
    const e = 0.5 * v2 - (w.g * w.m[ri]) / Math.sqrt(dx * dx + dy * dy + dz * dz + w.soft ** 2);
    if (e < 0) {
      boundAlive += 1;
      aliveMass += w.m[i];
    } else escaped += 1;
  }
  assert.ok(boundAlive >= 3, `a share of the debris is still bound and still orbiting after 50 turns (${boundAlive} orbiting, ${accreted} fell in, ${escaped} flown away)`);
  assert.ok((boundAlive + accreted) / debris.length >= 0.5, `at least half the debris stayed (${boundAlive} + ${accreted} of ${debris.length})`);
  assert.ok(escaped >= 1, `the fastest fragments flew away (${escaped})`);
  assert.ok(aliveMass > 0);
  console.log(`debris after 50 turns: ${boundAlive} orbiting, ${accreted} fell in, ${escaped} flown away, of ${debris.length}`);
  assert.ok(Math.abs(N.totalMass(w) - M0) < 1e-12 * M0, 'the world keeps its mass');
  const P1 = N.momentum(w);
  assert.ok(Math.hypot(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]) < 1e-9 * (M0 * 5), 'the world keeps its momentum');
}

// 4. deterministic, and inputs never changed.
{
  const rand = rng(21);
  const c = collision(rand, 3);
  const frozenC = { a: deepFreeze(c.a), b: deepFreeze(c.b) };
  Object.freeze(frozenC);
  const one = JSON.stringify(D.shed(frozenC));
  const two = JSON.stringify(D.shed({ a: { ...c.a }, b: { ...c.b } }));
  assert.equal(one, two, 'the same collision, the same debris');
  assert.deepEqual(frozenC.a, c.a, 'inputs are as they were');
  assert.equal(JSON.stringify(D.shed(frozenC, { count: 5 })).length < one.length, true, 'count is an option');
  assert.equal(D.shed(frozenC, { count: 5 }).fragments.length, 5);
}

// 5. applyShed on a merge nbody made.
function headOn(speed) {
  const w = world();
  N.addBody(w, { kind: SUN, x: -3, y: 0, z: 0, vx: speed * 0.5, m: 1.6, r: 0.8 });
  N.addBody(w, { kind: SUN, x: 3, y: 0.1, z: 0, vx: -speed * 0.5, m: 0.4, r: 0.5 });
  const M = N.totalMass(w);
  const P = N.momentum(w);
  let ev = [];
  for (let k = 0; k < 400 && ev.length === 0; k += 1) {
    N.substep(w, w.limits.h);
    ev = N.takeEvents(w);
  }
  assert.equal(ev.length, 1, 'the two met');
  return { w, M, P, e: ev[0] };
}
{
  const { w, M, P, e } = headOn(15);
  assert.equal(w.n, 1);
  const r = D.applyShed(w, e);
  assert.ok(r, 'a fast merge is shed');
  assert.equal(r.added.length, D.DEBRIS_COUNT);
  assert.equal(w.n, 1 + D.DEBRIS_COUNT);
  assert.ok(Math.abs(N.totalMass(w) - M) < 1e-14 * M, 'the world keeps its mass');
  const P1 = N.momentum(w);
  assert.ok(Math.hypot(P1[0] - P[0], P1[1] - P[1], P1[2] - P[2]) < 1e-10 * M * 15, 'the world keeps its momentum');
  assert.ok(w.m[N.indexOf(w, e.id)] < M, 'the survivor is lighter than the merged body');
  // And it can go on: the world steps with the debris in it.
  for (let k = 0; k < 120; k += 1) N.substep(w, w.limits.h);
  assert.ok(w.n >= 2, 'the debris is bodies in the world');
  const P2 = N.momentum(w);
  assert.ok(Math.hypot(P2[0] - P[0], P2[1] - P[1], P2[2] - P[2]) < 1e-9 * M * 15, 'momentum kept on');
  const slow = headOn(2);
  const before = JSON.stringify([slow.w.n, [...slow.w.m.subarray(0, slow.w.n)], [...slow.w.vx.subarray(0, slow.w.n)]]);
  assert.equal(D.applyShed(slow.w, slow.e), null, 'a slow merge stands');
  assert.equal(JSON.stringify([slow.w.n, [...slow.w.m.subarray(0, slow.w.n)], [...slow.w.vx.subarray(0, slow.w.n)]]), before, 'and the world is untouched');
  assert.equal(D.applyShed(slow.w, { ...slow.e, id: 999 }), null, 'a gone body: null');
}

console.log('check-cyclical-debris: ok (mass, momentum, centre exact; slow merges, fast sheds; debris stays bound 50 turns; deterministic; applyShed)');
