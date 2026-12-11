/**
 * CYCLICAL OMEGA's CROWD, C2 PATHS (app/lib/backdrops/cyclical/crowd/paths.ts over app/lib/backdrops/cyclical/crowd/types.ts):
 *   1. a place and a speed, fitted, then read back at the same time, land within a billionth: round, flat, tipped,
 *      nearly straight and dead straight orbits, at times from minus a day to a month;
 *   2. the path is the one gravity takes: stepped with STARFIELDPLUS's own G (its rails' KEPLER squared), half a lap and a
 *      lap later it is where the path says; a lap takes what Kepler's rule says;
 *   3. an open orbit is refused and nothing is written;
 *   4. a planet's own rail and this file give the same place (`placeOnOrbit`, every planet of the universe), also through
 *      `originsOf` and `placeRows`, and a planet's place and speed fit back onto its own rail;
 *   5. Kepler's equation is solved right for every stretch from 0 to 1 (against bisection); speed is the place's own change;
 *   6. nothing random, no clock.
 * PATHS_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-crowd-paths.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'crowd');
const REAL = path.join(DIR, 'paths.ts');
const SRC = process.env.PATHS_SRC || REAL;
const P = loadTs(SRC, REAL);
const T = loadTs(path.join(DIR, 'types.ts'));
const U = loadTs(path.join(DIR, '..', '..', 'starfieldplus', 'universe.ts'));
const GG = U.KEPLER * U.KEPLER; // the rails' own gravity, worked out here and not asked of the file under test

const rand = U.seeded(20261211);
const len = (v, at = 0) => Math.hypot(v[at], v[at + 1], v[at + 2]);
const apart = (a, b, i = 0, j = 0) => Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]);
const direction = () => {
  const z = rand() * 2 - 1;
  const t = rand() * 2 * Math.PI;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(t), r * Math.sin(t), z];
};
/** A place and speed on an orbit of half-axis a and stretch e (any plane), at eccentric anomaly E, round a mass. */
function orbitAt(a, e, E, mass) {
  const p = direction();
  let q = direction();
  const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  q = q.map((v, k) => v - d * p[k]);
  const l = len(q);
  q = q.map((v) => v / l);
  const n = Math.sqrt((GG * mass) / a ** 3);
  const b = a * Math.sqrt((1 - e) * (1 + e));
  const [x, y] = [a * (Math.cos(E) - e), b * Math.sin(E)];
  const rate = n / (1 - e * Math.cos(E));
  const [u, v] = [-a * Math.sin(E) * rate, b * Math.cos(E) * rate];
  return { s: [0, 1, 2].map((k) => p[k] * x + q[k] * y).concat([0, 1, 2].map((k) => p[k] * u + q[k] * v)), T: (2 * Math.PI) / n };
}
const fit = (g, s, mass, t) => P.fitPath(g, 0, s[0], s[1], s[2], s[3], s[4], s[5], mass, t);
const out = new Float64Array(6);

// 1. Fitted, and read back at the same time.
const STRETCH = [0, 1e-14, 1e-9, 1e-3, 0.08, 0.3, 0.39, 0.41, 0.6, 0.85, 0.97, 0.999, 0.99999, 0.9999999, 1];
const TIMES = [0, 1, 1234.5, -86400, 2.6e6];
let tried = 0;
for (const e of STRETCH) {
  for (let k = 0; k < 400; k += 1) {
    const a = 0.3 + rand() * 40;
    const mass = 0.4 + rand() * 4;
    const t = TIMES[k % TIMES.length];
    // Not at the very middle of a straight line (there is no place there).
    const E = e > 0.99 ? 0.05 + rand() * 6.1 : rand() * 2 * Math.PI;
    const { s } = orbitAt(a, e, E, mass);
    const g = T.newGrains(1);
    assert.equal(fit(g, s, mass, t), true, `1: an orbit of stretch ${e} was refused`);
    P.pathState(g, 0, t, out);
    const off = apart(out, s) / len(s);
    assert.ok(off < 1e-9, `1: stretch ${e}, time ${t}: read back ${off.toExponential(2)} of the way off`);
    const slip = apart(out, s, 3, 3) / Math.max(len(s, 3), Math.sqrt((GG * mass) / a));
    assert.ok(slip < 1e-7, `1: stretch ${e}, time ${t}: its speed reads back ${slip.toExponential(2)} off`);
    tried += 1;
  }
}

// 2. Where gravity itself takes it (a small-step Runge-Kutta, this check's own).
function gravity(s, mass, seconds, steps) {
  const h = seconds / steps;
  let c = s.slice();
  const d = (v) => {
    const r = len(v);
    const f = (-GG * mass) / (r * r * r);
    return [v[3], v[4], v[5], v[0] * f, v[1] * f, v[2] * f];
  };
  const add = (v, k, m) => v.map((w, i) => w + k[i] * m);
  for (let i = 0; i < steps; i += 1) {
    const k1 = d(c);
    const k2 = d(add(c, k1, h / 2));
    const k3 = d(add(c, k2, h / 2));
    const k4 = d(add(c, k3, h));
    c = c.map((w, j) => w + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return c;
}
for (let k = 0; k < 12; k += 1) {
  const a = 2 + rand() * 12;
  const e = [0, 0.05, 0.4, 0.7][k % 4];
  const mass = 0.6 + rand() * 2.6;
  const t = [0, 500, -70][k % 3];
  const { s, T: lap } = orbitAt(a, e, rand() * 6.28, mass);
  const g = T.newGrains(1);
  assert.ok(fit(g, s, mass, t), '2: refused');
  for (const share of [0.17, 0.5, 1]) {
    const there = gravity(s, mass, lap * share, 3000);
    P.pathState(g, 0, t + lap * share, out);
    assert.ok(apart(out, there) / a < 1e-6, `2: ${share} of a lap on, the path is ${(apart(out, there) / a).toExponential(2)} of its size from where gravity takes it`);
  }
  const back = gravity(s, mass, -lap * 0.3, 3000);
  P.pathState(g, 0, t - lap * 0.3, out);
  assert.ok(apart(out, back) / a < 1e-6, '2: backwards, the path is not where gravity came from');
  assert.ok(Math.abs((2 * Math.PI) / g.n[0] / lap - 1) < 1e-12, `2: a lap takes ${(2 * Math.PI) / g.n[0]} s, Kepler's rule with STARFIELDPLUS's G says ${lap}`);
}

// 3. Open orbits.
for (let k = 0; k < 300; k += 1) {
  const r = 0.5 + rand() * 30;
  const mass = 0.5 + rand() * 3;
  const at = direction().map((v) => v * r);
  const way = direction();
  const escape = Math.sqrt((2 * GG * mass) / r);
  const g = T.newGrains(1);
  g.a[0] = 7;
  const s = at.concat(way.map((v) => v * escape * (k % 2 ? 1.0001 : 1.7)));
  assert.equal(fit(g, s, mass, 3), false, '3: an open orbit was accepted');
  assert.ok(g.a[0] === 7 && g.n[0] === 0, '3: a refused orbit wrote into the row');
  const held = at.concat(way.map((v) => v * escape * 0.999));
  assert.equal(fit(g, held, mass, 3), true, '3: an orbit just under the escape speed was refused');
}
{
  const g = T.newGrains(1);
  assert.equal(fit(g, [1, 0, 0, 0, 1, 0], 0, 0), false, '3: an orbit round no mass');
  assert.equal(fit(g, [0, 0, 0, 0, 1, 0], 1, 0), false, '3: an orbit from the very middle');
  assert.equal(fit(g, [Number.NaN, 0, 0, 0, 1, 0], 1, 0), false, '3: an orbit from nowhere');
}

// 4. The planets' rails.
const systems = U.makeUniverse();
const vec = { x: 0, y: 0, z: 0 };
let planets = 0;
for (const system of systems) {
  for (const t of [0, 17.3, 4321, -900, 1e5]) {
    const g = T.newGrains(system.planets.length);
    g.count = system.planets.length;
    system.planets.forEach((o, i) => {
      g.parent[i] = i === 0 ? -1 : 0; // the others ride round the first, as a ring's grains do
      g.a[i] = o.a;
      g.e[i] = o.e;
      g.plane.set([o.px, o.py, o.pz, o.qx, o.qy, o.qz], i * 6);
      g.m0[i] = o.m0;
      g.n[i] = o.n;
    });
    const origins = P.originsOf(system.x, system.y, system.z, system.planets, t, new Float64Array(3));
    const rows = Int32Array.from(system.planets.map((_, i) => i));
    const places = new Float64Array(rows.length * 3);
    P.placeRows(g, rows, rows.length, t, origins, places);
    U.placeOnOrbit(system.planets[0], t, vec);
    const first = [system.x + vec.x, system.y + vec.y, system.z + vec.z];
    system.planets.forEach((o, i) => {
      U.placeOnOrbit(o, t, vec);
      const there = [vec.x, vec.y, vec.z];
      P.railState(o, t, out);
      assert.ok(apart(out, there) < 1e-9 * o.a, `4: a planet's rail is ${apart(out, there)} from where this file puts it`);
      const world = there.map((v, k) => v + [system.x, system.y, system.z][k]);
      assert.ok(apart(origins, world, (i + 1) * 3) < 1e-9 * o.a, '4: originsOf puts a planet elsewhere');
      const mine = i === 0 ? world : there.map((v, k) => v + first[k]);
      assert.ok(apart(places, mine, i * 3) < 1e-8, '4: placeRows puts a grain elsewhere');
      if (t === 17.3) {
        const f = T.newGrains(1);
        assert.ok(fit(f, Array.from(out), system.mass, t), '4: a planet is on no closed orbit');
        P.pathState(f, 0, t + 333, out);
        U.placeOnOrbit(o, t + 333, vec);
        assert.ok(apart(out, [vec.x, vec.y, vec.z]) < 1e-7 * o.a, '4: a planet fitted from where it is leaves its rail');
        planets += 1;
      }
    });
  }
}

// 5. Kepler's equation, and speed.
{
  const g = T.newGrains(1);
  g.plane.set([1, 0, 0, 0, 1, 0]);
  g.a[0] = 1;
  g.n[0] = 1;
  for (const e of [0, 1e-6, 0.01, 0.1, 0.2, 0.3, 0.399, 0.4, 0.5, 0.7, 0.85, 0.97, 0.99, 0.9999, 0.999999, 1]) {
    g.e[0] = e;
    for (let k = -200; k <= 200; k += 1) {
      const m = (Math.PI * k) / 200.001 + (k % 7 === 0 ? 1e-7 : 0);
      let [lo, hi] = [m - 1.0001, m + 1.0001];
      for (let pass = 0; pass < 200; pass += 1) {
        const mid = (lo + hi) / 2;
        if (mid - e * Math.sin(mid) < m) lo = mid;
        else hi = mid;
      }
      const E = (lo + hi) / 2;
      P.pathState(g, 0, m, out);
      const off = Math.hypot(out[0] - (Math.cos(E) - e), out[1] - Math.sqrt((1 - e) * (1 + e)) * Math.sin(E));
      assert.ok(off < 1e-10, `5: stretch ${e}, ${m} round: ${off.toExponential(2)} from where Kepler's equation puts it`);
    }
    if (e > 0.98) continue;
    for (const t of [0.3, 2, -2.5]) {
      const h = 1e-5;
      const a = Array.from(P.pathState(g, 0, t - h, out));
      const b = Array.from(P.pathState(g, 0, t + h, out));
      P.pathState(g, 0, t, out);
      for (let k = 0; k < 3; k += 1) assert.ok(Math.abs((b[k] - a[k]) / (2 * h) - out[3 + k]) < 1e-5, '5: its speed is not how its place changes');
    }
  }
}
assert.ok(Math.abs(P.nearEnd({ a: [10], e: [0.25] }, 0) - 7.5) < 1e-12 && Math.abs(P.farEnd({ a: [10], e: [0.25] }, 0) - 12.5) < 1e-12, '5: the near and far ends');

// 6. Nothing random, no clock.
const text = fs.readFileSync(SRC, 'utf8');
assert.ok(!/Math\.random|Date\.now|performance/.test(text), '6: a random number or a clock');

console.log(`check-cyclical-crowd-paths: OK (${tried} orbits fitted and read back, ${planets} planets on their rails)`);
