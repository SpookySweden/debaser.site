/**
 * CYCLICAL OMEGA's CROWD, C4 LIGHT (app/lib/backdrops/cyclical/crowd/light.ts):
 *   1. one grain round one sun for 1,000 laps keeps its energy to a thousandth;
 *   2. a grain among 50 HEAVY bodies moves as `nbody.ts` moves a body of almost no mass, to nine places over 1,000 steps;
 *   3. 2,000 grains added: every HEAVY body's numbers are the same to the bit as with none;
 *   4. eating keeps the total mass (a sun's, a HEAVY body's, what is lost to the dark), and only a touch eats;
 *   5. at most 60 wake a frame, nearest first, never past the room; a grain wakes where it was; its own sun, a far heavy
 *      sun and a body that only pulls wake nothing;
 *   6. a grain that goes to sleep is where it was, and where gravity would have had it the frame after; an open orbit never
 *      sleeps; a path through its sun never does (of itself); none sleeps beside what would wake it at once;
 *   7. a rewind brings back every number to the bit, and what follows is the same again;
 *   8. a sun whose mass changes moves no grain; one too light lets go; a sun that is gone lets its crowd fly off straight;
 *   9. a woken ring stays with its planet; another sun's grain joins it; the room coming down; which systems are kept;
 *  10. nothing random, no clock.
 * LIGHT_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-crowd-light.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd');
const REAL = path.join(DIR, 'light.ts');
const SRC = process.env.LIGHT_SRC || REAL;
const L = loadTs(SRC, REAL);
const P = loadTs(path.join(DIR, 'paths.ts'));
const T = loadTs(path.join(DIR, 'types.ts'));
const N = loadTs(path.join(DIR, '..', 'nbody.ts'));
const U = loadTs(path.join(DIR, '..', '..', 'starfieldplus', 'universe.ts'));
const G = U.KEPLER * U.KEPLER;
const H = 1 / 120;

const FLAT = { x: 0, y: 1, z: 0 };
/** A crowd of `n` grains between `lo` and `hi` from its sun (mass `m`), and a ring of `ring` round planet 0 when there is one. */
function makeGrains(seed, n, lo, hi, m, planets = [], ring = 0) {
  const rand = U.seeded(seed);
  const g = T.newGrains(n + ring);
  g.count = n + ring;
  for (let i = 0; i < n + ring; i += 1) {
    const round = i >= n;
    const a = round ? planets[0].radius * (1.4 + rand()) : lo + rand() * (hi - lo);
    const o = U.orbitOf(a, rand() * 0.06, U.tipped(FLAT, 0.08, rand), round ? T.PLANET_PULL * planets[0].radius : m, rand);
    g.parent[i] = round ? 0 : -1;
    g.a[i] = o.a;
    g.e[i] = o.e;
    g.plane.set([o.px, o.py, o.pz, o.qx, o.qy, o.qz], i * 6);
    g.m0[i] = o.m0;
    g.n[i] = o.n;
    g.mass[i] = 1e-6 * (0.5 + rand());
    g.tone[i] = rand();
    g.threshold[i] = rand();
    g.kind[i] = round ? T.RING : T.BELT;
  }
  return g;
}
const SUN = { x: 100, y: -20, z: 40, m: 1.5, r: 1 };
const PLANETS = [{ ...U.orbitOf(9, 0.1, FLAT, SUN.m, U.seeded(3)), radius: 0.6 }];
/** A light with one system in it. */
function setUp({ n = 300, ring = 0, room = 4000, sun = SUN, seed = 5, lo = 12, hi = 20 } = {}) {
  const light = L.newLight({ room });
  const home = L.addHome(light, 7, sun, ring > 0 ? PLANETS : [], makeGrains(seed, n, lo, hi, sun.m, PLANETS, ring));
  return { light, home };
}
function seenOf(home, t) {
  const rows = Int32Array.from({ length: home.grains.count }, (_, i) => i);
  const origins = P.originsOf(home.x, home.y, home.z, home.planets, t, new Float64Array(3));
  const at = new Float64Array(rows.length * 3);
  P.placeRows(home.grains, rows, rows.length, t, origins, at);
  return { home, rows, count: rows.length, at, origins };
}
const sunOnly = (home, more = () => {}) => {
  const p = T.newPullers(8);
  T.addPuller(p, home.x, home.y, home.z, home.m, home.r, home.key);
  more(p);
  return p;
};
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} and ${b}`);
const count = (home, rank) => {
  let n = 0;
  for (let i = 0; i < home.grains.count; i += 1) if (home.rank[i] === rank) n += 1;
  return n;
};

// 1. One grain, one sun, 1,000 laps.
for (const [a, e] of [
  [4, 0.3],
  [12, 0],
]) {
  const { light, home } = setUp({ n: 0 });
  const p = sunOnly(home);
  const v = Math.sqrt(((G * SUN.m) / a) * ((1 - e) / (1 + e)));
  L.addGrain(light, home, { x: SUN.x + a * (1 + e), y: SUN.y, z: SUN.z, vx: 0, vy: v * 0.2, vz: v * Math.sqrt(0.96), mass: 1e-6, tone: 0, threshold: 0, kind: T.WRECK }, p, 0);
  const energy = () => {
    const d2 = (light.x[0] - SUN.x) ** 2 + (light.y[0] - SUN.y) ** 2 + (light.z[0] - SUN.z) ** 2;
    return 0.5 * (light.vx[0] ** 2 + light.vy[0] ** 2 + light.vz[0] ** 2) - (G * SUN.m) / Math.sqrt(d2 + light.soft ** 2);
  };
  const e0 = energy();
  const steps = Math.round((1000 * 2 * Math.PI * Math.sqrt(a ** 3 / (G * SUN.m))) / H);
  let worst = 0;
  for (let k = 0; k < steps; k += 1) {
    L.stepLight(light, p, H, k * H);
    if (k % 97 === 0) worst = Math.max(worst, Math.abs(energy() / e0 - 1));
  }
  assert.equal(light.count, 1, '1: the grain is gone');
  assert.ok(worst < 1e-3, `1: over 1,000 laps at ${a} its energy moved by ${worst}`);
}

/** 50 HEAVY bodies (and `last`, if given, as a 51st) in nbody's own world, and its first 50 as pullers sharing its very arrays. */
function heavies(last) {
  const rand = U.seeded(77);
  const w = N.newWorld({ soft: 0.05, cap: 64, limits: { budgetMs: 0 } });
  w.merging = false;
  for (let i = 0; i < 50; i += 1) N.addBody(w, { x: (rand() - 0.5) * 60, y: (rand() - 0.5) * 20, z: (rand() - 0.5) * 60, vx: (rand() - 0.5) * 3, vy: (rand() - 0.5) * 2, vz: (rand() - 0.5) * 3, m: 0.05 + rand() * 1.5, r: 0.1 });
  if (last) N.addBody(w, last);
  const p = { count: 50, x: w.x, y: w.y, z: w.z, m: w.m, r: new Float64Array(64), key: new Int32Array(64).fill(-1), wakes: new Uint8Array(64).fill(1), ate: new Float64Array(64) };
  return { w, p };
}

// 2. Among 50 HEAVY bodies, as nbody moves a body of almost no mass.
for (const [x, y, z] of [
  [5, 3, -11],
  [-24, -6, 17],
  [30, 9, 2],
]) {
  const { w, p } = heavies({ x, y, z, vx: 1.1, vy: -0.4, vz: 0.7, m: 1e-13, r: 0 });
  const { light, home } = setUp({ n: 0 });
  L.addGrain(light, home, { x, y, z, vx: 1.1, vy: -0.4, vz: 0.7, mass: 1e-13, tone: 0, threshold: 0, kind: T.WRECK }, p, 0);
  for (let k = 1; k <= 1000; k += 1) {
    N.substep(w, H);
    L.stepLight(light, p, H, k * H);
    if (k % 50 !== 0) continue;
    for (const c of ['x', 'y', 'z', 'vx', 'vy', 'vz']) near(light[c][0], w[c][50], 1e-9 * Math.max(1, Math.abs(w[c][50])), `2: step ${k}, ${c}`);
  }
}

// 3. 2,000 grains change no HEAVY body by a bit.
{
  const alone = heavies();
  const with2000 = heavies();
  const { light, home } = setUp({ n: 2000, sun: { x: 0, y: 0, z: 0, m: 1.5, r: 0 }, lo: 2, hi: 30 });
  let t = 0;
  for (let k = 0; k < 40; k += 1) L.wakeNear(light, [seenOf(home, t)], with2000.p, t);
  assert.ok(light.count > 1200, `3: only ${light.count} woke among 50 bodies`);
  // The rest by hand, so there are 2,000.
  const rand = U.seeded(9);
  while (light.count < 2000) L.addGrain(light, home, { x: (rand() - 0.5) * 60, y: (rand() - 0.5) * 20, z: (rand() - 0.5) * 60, vx: rand(), vy: rand(), vz: rand(), mass: 0.01, tone: 0, threshold: 0, kind: T.WRECK }, with2000.p, t);
  for (let k = 0; k < 60; k += 1) {
    t += H;
    N.substep(alone.w, H);
    N.substep(with2000.w, H);
    L.stepLight(light, with2000.p, H, t);
    if (k % 2) L.settleLight(light, with2000.p, 2 * H, t);
  }
  assert.equal(with2000.w.n, 50);
  for (const c of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'm', 'r']) for (let i = 0; i < 50; i += 1) assert.ok(Object.is(alone.w[c][i], with2000.w[c][i]), `3: body ${i}'s ${c} is ${with2000.w[c][i]} with the grains, ${alone.w[c][i]} without`);
}

// 4. Eating, and the dark: no mass goes astray.
{
  const { light, home } = setUp({ n: 400, lo: 3, hi: 14 });
  const p = sunOnly(home, (q) => {
    T.addPuller(q, SUN.x + 8, SUN.y, SUN.z, 4, 1.2, -1, true);
    T.addPuller(q, SUN.x - 5, SUN.y + 1, SUN.z - 3, 6, 1.5, -1, true);
  });
  const whole = L.crowdMass(light);
  let ate = 0;
  let t = 0;
  for (let f = 0; f < 1800; f += 1) {
    L.wakeNear(light, [seenOf(home, t)], p, t);
    for (let k = 0; k < 2; k += 1) {
      t += H;
      L.stepLight(light, p, H, t);
    }
    L.settleLight(light, p, 2 * H, t);
    if (f % 100 === 0) near((L.crowdMass(light) + light.eaten + light.lost) / whole, 1, 1e-12, `4: frame ${f}, the mass there is and was`);
  }
  for (let j = 0; j < p.count; j += 1) ate += p.ate[j];
  near((L.crowdMass(light) + ate + light.lost) / whole, 1, 1e-12, '4: the mass what ate it has, and the mass there was');
  assert.ok(p.ate[0] > 0 && p.ate[1] > 0 && p.ate[2] > 0 && count(home, L.GONE) > 50, '4: the sun and both bodies should each have eaten some');
  for (let i = 0; i < light.count; i += 1) for (let j = 0; j < p.count; j += 1) assert.ok(Math.hypot(light.x[i] - p.x[j], light.y[i] - p.y[j], light.z[i] - p.z[j]) >= p.r[j], '4: a grain inside a body is still there');
  // A grain that never touches is not eaten.
  const b = setUp({ n: 0 });
  const q = sunOnly(b.home);
  L.addGrain(b.light, b.home, { x: SUN.x + 1.02, y: SUN.y, z: SUN.z, vx: 9, vy: 0, vz: 0, mass: 1, tone: 0, threshold: 0, kind: 4 }, q, 0);
  L.stepLight(b.light, q, H, 0);
  assert.ok(b.light.count === 1 && q.ate[0] === 0, '4: eaten without a touch');
}

// 5. Waking.
{
  const { light, home } = setUp({ n: 900 });
  const t = 12.5;
  const p = sunOnly(home, (q) => T.addPuller(q, SUN.x + 15, SUN.y, SUN.z + 4, 2, 0.8, -1, true));
  let frames = 0;
  for (;;) {
    const s = seenOf(home, t);
    const asleep = [];
    for (let i = 0; i < 900; i += 1) if (home.rank[i] === L.ASLEEP) asleep.push(i);
    const d = (i) => Math.hypot(s.at[i * 3] - p.x[1], s.at[i * 3 + 1] - p.y[1], s.at[i * 3 + 2] - p.z[1]);
    const reach = L.wakeReach(Math.hypot(15, 4), SUN.m, 2, 0.8);
    const inside = asleep.filter((i) => d(i) < reach).sort((a, b) => d(a) - d(b) || a - b);
    const before = light.count;
    const woke = L.wakeNear(light, [s], p, t);
    assert.equal(woke, Math.min(60, inside.length), '5: how many woke');
    assert.equal(light.count - before, woke, '5: how many there are');
    const who = Array.from(light.row.subarray(before, light.count));
    assert.deepEqual(who, inside.slice(0, woke), '5: the nearest wake first');
    for (let k = before; k < light.count; k += 1) {
      const i = light.row[k];
      near(Math.hypot(light.x[k] - s.at[i * 3], light.y[k] - s.at[i * 3 + 1], light.z[k] - s.at[i * 3 + 2]), 0, 1e-9, '5: it woke somewhere else');
    }
    if (woke === 0) break;
    frames += 1;
  }
  assert.ok(frames >= 3 && light.count < 900, `5: a wave of ${frames} frames, ${light.count} awake`);
  // The room.
  const b = setUp({ n: 900, room: 70 });
  for (let k = 0; k < 4; k += 1) L.wakeNear(b.light, [seenOf(b.home, t)], p, t);
  assert.equal(b.light.count, 70, '5: past the room');
  // What wakes nothing: its own sun however near and heavy, what only pulls, and a heavy sun far off.
  const c = setUp({ n: 900 });
  const quiet = T.newPullers(4);
  T.addPuller(quiet, SUN.x + 1, SUN.y, SUN.z, 30, 4, 7, true);
  T.addPuller(quiet, SUN.x + 14, SUN.y, SUN.z, 3, 1, -1, false);
  T.addPuller(quiet, SUN.x + 400, SUN.y, SUN.z + 300, 45, 3, -1, true);
  T.addPuller(quiet, SUN.x - 150, SUN.y, SUN.z, 1.6, 1, 8, true);
  assert.equal(L.wakeNear(c.light, [seenOf(c.home, t)], quiet, t), 0, '5: grains woke for nothing');
  // A speck passing wakes what is within four of its own radii (and half as far again).
  const speck = T.newPullers(4);
  T.addPuller(speck, SUN.x + 15, SUN.y, SUN.z, 1e-9, 0.5, -1, true);
  const woke = L.wakeNear(c.light, [seenOf(c.home, t)], speck, t);
  assert.ok(woke > 0 && woke < 60, `5: a speck woke ${woke}`);
  for (let k = 0; k < c.light.count; k += 1) assert.ok(Math.hypot(c.light.x[k] - speck.x[0], c.light.y[k] - speck.y[0], c.light.z[k] - speck.z[0]) < 3, '5: a speck woke one too far off');
}

/** A crowd stirred by a sun thrown through it, `frames` of it; `each` is called every frame, `before` just before it settles. */
function thrown(light, home, frames, { t0 = 3, heavy = 2, speed = 22, each = () => {}, before = () => {} } = {}) {
  const p = sunOnly(home, (q) => T.addPuller(q, SUN.x + 60, SUN.y + 2, SUN.z + 13, heavy, 0.8, -1, true));
  let t = t0;
  for (let f = 0; f < frames; f += 1) {
    L.wakeNear(light, [seenOf(home, t)], p, t);
    for (let k = 0; k < 2; k += 1) {
      t += H;
      p.x[1] -= speed * H;
      L.stepLight(light, p, H, t);
    }
    before(t, p);
    L.settleLight(light, p, 2 * H, t);
    each(f, t, p);
  }
  return { t, p };
}

// 6. Going back to sleep.
{
  const { light, home } = setUp({ n: 500 });
  let was = new Map();
  let slept = 0;
  let most = 0;
  thrown(light, home, 1400, {
    before: () => {
      was = new Map();
      for (let i = 0; i < light.count; i += 1) was.set(light.row[i], ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az'].map((c) => light[c][i]));
    },
    each: (f, t) => {
      most = Math.max(most, light.count);
      const out = new Float64Array(6);
      for (const [row, s] of was) {
        if (home.rank[row] !== L.ASLEEP) continue;
        slept += 1;
        P.pathState(home.grains, row, t, out);
        const off = Math.hypot(out[0] + SUN.x - s[0], out[1] + SUN.y - s[1], out[2] + SUN.z - s[2]);
        assert.ok(off < 1e-9, `6: a grain moved ${off} as it went to sleep`);
        // The frame after: where the pull on it would have had it.
        const h = 1 / 60;
        P.pathState(home.grains, row, t + h, out);
        const on = [0, 1, 2].map((k) => s[k] + s[k + 3] * h + s[k + 6] * 0.5 * h * h - [SUN.x, SUN.y, SUN.z][k]);
        const jump = Math.hypot(out[0] - on[0], out[1] - on[1], out[2] - on[2]);
        assert.ok(jump < 2e-5, `6: the frame after it went to sleep a grain is ${jump} from where it was going`);
        assert.ok(P.nearEnd(home.grains, row) > SUN.r, '6: asleep on a path through its sun');
      }
    },
  });
  assert.ok(most > 50, `6: only ${most} woke`);
  assert.ok(slept > 40 && light.count < most / 2, `6: ${slept} slept, ${light.count} of ${most} still awake`);
  assert.ok(count(home, L.ASLEEP) + count(home, L.AWAKE) + count(home, L.GONE) === 500 && count(home, L.AWAKE) === light.count, '6: the ranks');

  // An open orbit: never asleep, lost once it is clear of every system, its mass counted; asked to sleep, lost at once.
  for (const asked of [false, true]) {
    const b = setUp({ n: 0 });
    const p = sunOnly(b.home);
    const add = (x, vz, vx = 0) => L.addGrain(b.light, b.home, { x: SUN.x + x, y: SUN.y, z: SUN.z, vx, vy: 0, vz, mass: 0.25, tone: 0, threshold: 0, kind: 4 }, p, 0);
    const round = Math.sqrt((G * SUN.m) / 10);
    add(10, round * 1.6);
    add(10, round);
    add(10, round * 0.2); // dives through the sun's disc
    for (let f = 0; f < 4; f += 1) {
      L.stepLight(b.light, p, H, 0);
      L.settleLight(b.light, p, 0.9, 0);
    }
    assert.deepEqual(Array.from(b.home.rank.subarray(0, 3)), [L.AWAKE, L.ASLEEP, L.AWAKE], '6: which of an open, a round and a sun-diving orbit sleep');
    if (asked) L.sleepHome(b.light, 7, 0);
    else
      for (let f = 0; f < 6000; f += 1) {
        L.stepLight(b.light, p, 2 * H, 0);
        L.settleLight(b.light, p, 2 * H, 0);
      }
    assert.equal(b.home.rank[0], L.GONE, '6: the open one is lost');
    assert.equal(b.light.lost, 0.25, "6: the lost one's mass");
    assert.equal(b.light.count, 0, '6: none awake');
  }
  // Beside something light that would wake it at once, it stays awake (else it would wake and sleep for ever).
  const c = setUp({ n: 0 });
  const p = sunOnly(c.home, (q) => T.addPuller(q, SUN.x + 12, SUN.y, SUN.z, 1e-9, 0.6, -1, true));
  L.addGrain(c.light, c.home, { x: SUN.x + 10, y: SUN.y, z: SUN.z, vx: 0, vy: 0, vz: Math.sqrt((G * SUN.m) / 10), mass: 1, tone: 0, threshold: 0, kind: 4 }, p, 0);
  for (let f = 0; f < 4; f += 1) L.settleLight(c.light, p, 0.9, 0);
  assert.equal(c.light.count, 1, '6: asleep beside what would wake it');
}

// 6, again, with the sun on the move: what wakes and settles round it rides along with it.
{
  const { light, home } = setUp({ n: 60 });
  home.vx = 3;
  home.vy = 1;
  home.vz = -2;
  const was = Array.from(home.grains.a.subarray(0, 60));
  let t = 1;
  let p = sunOnly(home, (q) => T.addPuller(q, home.x + 15, home.y, home.z, 1e-9, 1.5, -1, true));
  const woke = L.wakeNear(light, [seenOf(home, t)], p, t);
  assert.ok(woke > 5, `6: ${woke} woke round a moving sun`);
  const rows = Array.from(light.row.subarray(0, woke));
  for (let f = 0; f < 200; f += 1) {
    for (let k = 0; k < 2; k += 1) {
      t += H;
      home.x += 3 * H;
      home.y += H;
      home.z -= 2 * H;
      p = sunOnly(home);
      L.stepLight(light, p, H, t);
    }
    L.settleLight(light, p, 2 * H, t);
  }
  assert.equal(light.count, 0, '6: round a moving sun they never rest');
  for (const row of rows) near(home.grains.a[row] / was[row], 1, 2e-3, '6: round a moving sun the orbit it rests on is not the one it left');
}

// 7. The rewind.
const whole = (light) => ({
  count: light.count,
  f: ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'calm'].map((c) => Array.from(light[c].subarray(0, light.count))),
  i: ['key', 'row', 'parent'].map((c) => Array.from(light[c].subarray(0, light.count))),
  n: [light.frame, light.eaten, light.lost],
  homes: [...light.homes.values()].map((h) => ({ key: h.key, loose: h.loose, gone: h.gone, fitted: h.fitted, far: h.far, count: h.grains.count, rank: Array.from(h.rank.subarray(0, h.grains.count)), rows: ['parent', 'a', 'e', 'm0', 'n', 'mass', 'tone', 'kind'].map((c) => Array.from(h.grains[c].subarray(0, h.grains.count))), plane: Array.from(h.grains.plane.subarray(0, h.grains.count * 6)) })),
});
{
  const { light, home } = setUp({ n: 500, lo: 4, hi: 18 });
  const ring = L.newLightRing(120);
  const kept = [];
  const p = sunOnly(home, (q) => T.addPuller(q, SUN.x + 30, SUN.y + 2, SUN.z + 8, 3, 1.2, -1, true));
  let t = 0;
  const frame = () => {
    L.wakeNear(light, [seenOf(home, t)], p, t);
    for (let k = 0; k < 2; k += 1) {
      t += H;
      p.x[1] -= 16 * H;
      L.stepLight(light, p, H, t);
    }
    L.settleLight(light, p, 2 * H, t);
  };
  for (let f = 0; f < 720; f += 1) {
    if (f % 60 === 0) {
      L.keepLight(ring, light);
      kept.push({ t, x: p.x[1], all: whole(light) });
    }
    if (f === 430) {
      L.sunChanged(light, home, 1.65, t);
      p.m[0] = 1.65;
    }
    if (f === 500) for (let k = 0; k < 40; k += 1) L.addGrain(light, home, { x: SUN.x + 11 + k * 0.1, y: SUN.y, z: SUN.z, vx: 0, vy: 0, vz: 1.6, mass: 1e-6, tone: 0.5, threshold: 0.5, kind: 4 }, p, t);
    frame();
  }
  const end = whole(light);
  assert.ok(end.n[1] > 0 && home.grains.count === 540 && count(home, L.GONE) > 0, '7: the run should eat and add some');
  const ranks = new Set(kept.map((k) => k.all.homes[0].rank.filter((r) => r === L.ASLEEP).length));
  assert.ok(ranks.size > 4, '7: the run should wake and lay some to sleep');
  // Back, a few copies at a time, each to the bit; then on from there, the same again (its sun back as it was).
  for (const back of [0, 1, 4, 2, 3]) {
    const at = ring.copies.length - 1 - back;
    assert.equal(L.rewindLight(ring, light, back), true);
    assert.deepEqual(whole(light), kept[at].all, `7: ${back} back, not as it was`);
    assert.equal(ring.copies.length, at + 1);
  }
  const at = ring.copies.length - 1;
  const again = () => {
    t = kept[at].t;
    p.x[1] = kept[at].x;
    home.m = 1.5;
    p.m[0] = 1.5;
    for (let f = 0; f < 60; f += 1) frame();
    assert.deepEqual(whole(light), kept[at + 1].all, '7: the second after it is not the same again');
  };
  again();
  // The same copy again, after the arrays have been written to since.
  assert.equal(L.rewindLight(ring, light, 0), true);
  assert.deepEqual(whole(light), kept[at].all, '7: back to the same copy a second time');
  again();
  assert.equal(L.rewindLight(L.newLightRing(), light, 1), false);
  const small = L.newLightRing(3);
  for (let k = 0; k < 5; k += 1) L.keepLight(small, light);
  assert.equal(small.copies.length, 3, '7: only so many copies');
  // A system taken in since goes; one let go of since comes back.
  const c = L.copyLight(light);
  L.addHome(light, 8, SUN, [], makeGrains(1, 10, 3, 5, 1.5));
  light.homes.delete(7);
  L.restoreLight(light, c);
  assert.deepEqual([...light.homes.keys()], [7], '7: which systems there are');
}

// 8. A sun that changes.
{
  const { light, home } = setUp({ n: 200, lo: 4, hi: 18, ring: 30 });
  const t = 5;
  const places = Array.from(seenOf(home, t).at);
  const speeds = Array.from({ length: 200 }, (_, i) => Array.from(P.pathState(home.grains, i, t, new Float64Array(6))));
  L.sunChanged(light, home, 1.95, t);
  assert.equal(light.count, 0, '8: a heavier sun woke some');
  const then = seenOf(home, t).at;
  for (let k = 0; k < 600; k += 1) near(then[k], places[k], 1e-9, '8: a grain moved as its sun grew');
  for (let i = 0; i < 200; i += 1) {
    const s = P.pathState(home.grains, i, t, new Float64Array(6));
    for (let k = 0; k < 6; k += 1) near(s[k], speeds[i][k], 1e-9, '8: a grain changed course as its sun grew');
    near(home.grains.n[i] ** 2 * home.grains.a[i] ** 3, G * 1.95, 1e-9 * G, "8: the path is not the new sun's");
  }
  near(home.grains.n[210] ** 2 * home.grains.a[210] ** 3, G * 2.4, 1e-9 * G, "8: a ring's grain is its planet's, not its sun's");
  // Crumbs add up before anything is fitted again.
  const n0 = home.grains.n[0];
  L.sunChanged(light, home, 1.95 * 1.0004, t);
  assert.equal(home.grains.n[0], n0, '8: fitted for a crumb');
  L.sunChanged(light, home, 1.95 * 1.0012, t);
  assert.notEqual(home.grains.n[0], n0, '8: never fitted');
  // Too light to hold them: they wake in their turn.
  L.sunChanged(light, home, 0.4, t);
  assert.ok(home.loose > 100, `8: ${home.loose} let go`);
  const loose = home.loose;
  assert.equal(L.wakeNear(light, [seenOf(home, t)], sunOnly(home), t), 60, '8: no more than 60 a frame');
  assert.equal(home.loose, loose - 60);

  // Gone: all of them, straight on; with no room for the rest, they are gone too.
  const b = setUp({ n: 150, room: 100 });
  const before = seenOf(b.home, t);
  const v = Array.from({ length: 150 }, (_, i) => Array.from(P.pathState(b.home.grains, i, t, new Float64Array(6))).slice(3));
  L.sunGone(b.light, b.home);
  const none = T.newPullers(1);
  assert.equal(L.wakeNear(b.light, [seenOf(b.home, t)], none, t), 60, '8: 60 the first frame');
  assert.equal(L.wakeNear(b.light, [seenOf(b.home, t)], none, t), 40, '8: the room after that');
  assert.ok(b.home.loose === 0 && b.light.lost > 0, '8: those there is no room for');
  for (let k = 0; k < 60; k += 1) {
    L.stepLight(b.light, none, 1 / 60, t);
    L.settleLight(b.light, none, 1 / 60, t);
  }
  assert.equal(b.light.count, 100 - count(b.home, L.GONE) + 50, '8: the count');
  for (let k = 0; k < b.light.count; k += 1) {
    const i = b.light.row[k];
    for (const [c, m] of [['x', 0], ['y', 1], ['z', 2]]) near(b.light[c][k], before.at[i * 3 + m] + v[i][m], 1e-9, '8: it did not fly straight');
  }
}

// 9. Rings, other suns, the room, and what is kept.
{
  const { light, home } = setUp({ n: 0, ring: 80 });
  let t = 2;
  const p = sunOnly(home);
  // Something small comes close by the planet, and goes.
  const origins = P.originsOf(SUN.x, SUN.y, SUN.z, PLANETS, t, new Float64Array(6));
  T.addPuller(p, origins[3], origins[4] + 1.8, origins[5], 0.3, 0.4, -1, true);
  const woke = L.wakeNear(light, [seenOf(home, t)], p, t);
  assert.ok(woke > 10, `9: ${woke} of a ring woke`);
  p.count = 1;
  for (let f = 0; f < 60; f += 1) {
    for (let k = 0; k < 2; k += 1) {
      t += H;
      L.stepLight(light, p, H, t);
    }
    L.settleLight(light, p, 2 * H, t);
  }
  P.originsOf(SUN.x, SUN.y, SUN.z, PLANETS, t, origins);
  let close = 0;
  for (let k = 0; k < light.count; k += 1) if (Math.hypot(light.x[k] - origins[3], light.y[k] - origins[4], light.z[k] - origins[5]) < 3) close += 1;
  assert.ok(close > woke * 0.8, `9: ${close} of ${woke} ring grains stayed with their planet`);
  for (let f = 0; f < 400; f += 1) {
    for (let k = 0; k < 2; k += 1) {
      t += H;
      L.stepLight(light, p, H, t);
    }
    L.settleLight(light, p, 2 * H, t);
  }
  let resting = 0;
  for (let i = 0; i < 80; i += 1) if (home.rank[i] === L.ASLEEP && home.grains.parent[i] === 0) resting += 1;
  assert.ok(resting > 70, `9: ${resting} of 80 rest round their planet again`);

  // Another sun's: a grain of system 7 left round system 8's sun.
  const b = setUp({ n: 3 });
  const other = L.addHome(b.light, 8, { x: 300, y: 0, z: 0, m: 2, r: 1 }, [], makeGrains(2, 5, 4, 6, 2));
  const q = sunOnly(b.home, (z) => T.addPuller(z, 300, 0, 0, 2, 1, 8));
  L.addGrain(b.light, b.home, { x: 310, y: 0, z: 0, vx: 0, vy: 0, vz: Math.sqrt((G * 2) / 10), mass: 0.125, tone: 0.75, threshold: 0.5, kind: 4 }, q, 0);
  const mass = L.crowdMass(b.light);
  for (let f = 0; f < 200; f += 1) {
    L.stepLight(b.light, q, 1 / 60, 0);
    L.settleLight(b.light, q, 1 / 60, 0);
  }
  assert.ok(b.light.count === 0 && other.grains.count === 6 && other.rank[5] === L.ASLEEP && other.grains.mass[5] === 0.125 && other.grains.tone[5] === 0.75 && b.home.rank[3] === L.GONE, '9: the grain another sun took');
  near(L.crowdMass(b.light), mass, 1e-15, '9: its mass');

  // The room comes down: the calmest first, all that can rest rest.
  const c = setUp({ n: 300 });
  for (let k = 0; k < 4; k += 1) L.wakeNear(c.light, [seenOf(c.home, 1)], sunOnly(c.home, (z) => T.addPuller(z, SUN.x + 14, SUN.y, SUN.z, 3, 1, -1, true)), 1);
  const awake = c.light.count;
  assert.ok(awake > 60, `9: ${awake} awake`);
  for (let k = 0; k < awake; k += 1) c.light.calm[k] = (k * 7919) % awake;
  const calmest = Array.from({ length: awake }, (_, k) => k).sort((x, y) => c.light.calm[y] - c.light.calm[x]).slice(0, awake - 40).map((k) => c.light.row[k]);
  L.setRoom(c.light, 40, 1);
  assert.equal(c.light.count, 40, '9: the room');
  assert.ok(calmest.every((row) => c.home.rank[row] === L.ASLEEP) && c.light.lost === 0, '9: the calmest go to sleep');
  // None of these rests (all open): what is over the room is lost.
  const d = setUp({ n: 0 });
  for (let k = 0; k < 10; k += 1) L.addGrain(d.light, d.home, { x: SUN.x + 10 + k, y: SUN.y, z: SUN.z, vx: 0, vy: 0, vz: 99, mass: 1, tone: 0, threshold: 0, kind: 4 }, sunOnly(d.home), 0);
  L.setRoom(d.light, 4, 0);
  assert.ok(d.light.count === 4 && d.light.lost === 6, '9: the room for those that cannot rest');
  assert.equal(L.addGrain(d.light, d.home, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mass: 1, tone: 0, threshold: 0, kind: 4 }, sunOnly(d.home), 0), false, '9: past the room');
  L.sleepHome(d.light, 7, 0);
  assert.ok(d.light.count === 0 && d.light.lost === 10);

  // What is kept: what is wanted, what is disturbed (64 of them), and what has a grain awake.
  const e = setUp({ n: 5 });
  for (let k = 100; k < 170; k += 1) {
    const h = L.addHome(e.light, k, SUN, [], makeGrains(k, 2, 4, 6, 1.5));
    if (k >= 102) L.sunChanged(e.light, h, 1.6, 0);
  }
  L.addGrain(e.light, e.light.homes.get(102), { x: SUN.x + 9, y: 0, z: 0, vx: 0, vy: 0, vz: 1, mass: 1, tone: 0, threshold: 0, kind: 4 }, sunOnly(e.home), 0);
  L.tidyHomes(e.light, (key) => key === 101);
  const left = [...e.light.homes.keys()].sort((x, y) => x - y);
  assert.ok(left.includes(101) && left.includes(102) && !left.includes(100) && !left.includes(7) && !left.includes(103), `9: kept ${left}`);
  assert.equal(left.length, 65, '9: 64 disturbed and the one wanted');
}

// 10. Nothing random, no clock.
assert.ok(!/Math\.random|Date\.now|performance/.test(fs.readFileSync(SRC, 'utf8')), '10: a random number or a clock');

console.log('check-cyclical-crowd-light: OK');
