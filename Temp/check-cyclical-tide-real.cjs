/**
 * GL8a TIDE LINE (app/lib/backdrops/cyclical/tide.ts: `starReal`, `tideReal`; GALAXY-LIFE 20.9). `tideAt` turns every star's shift back by its
 * own ring's turning, which keeps a quiet disc still but pulls a tail apart ring by ring; `tideReal` takes, for a grain, the shift of the
 * star that is really at its place now and turns it forward by the same turning. Held to 20.9's four proofs, each with its plant
 * (Temp/cyclical/mutate-tide-real.cjs), and to `tideAt` being untouched (check-cyclical-tide.cjs stays green beside this one):
 *   1. a lone disc (B mass 0) reads 0 everywhere, at a dozen moments (under 0.5% of a radius, as `tideAt`'s own claim);
 *   2. at a dozen moments, a grain put where a test star's undisturbed twin is now (its ring's radius, its starting angle plus the turning)
 *      is moved by `tideReal` onto `starReal` of that star, to rounding, for every star not held at the range;
 *   3. no jump in speed at a key (one-sided second-order differences, e 1e-7);
 *   4. `starReal` at a key is `placeOf`.
 * The twin's turning is not exported: it is read from a LONE disc made on the same path (the twin feels only its own heart, so it moves
 * as it does in any pair), where a star's real place is its twin's, turned by its own starting angle.
 * Source: app/lib/backdrops/cyclical/tide.ts (TIDE_SRC names another, Temp/cyclical/mutate-tide-real.cjs's plants).
 * Run: node Temp/check-cyclical-tide-real.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.TIDE_SRC || path.join(REAL_DIR, 'tide.ts');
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
const boom = (what) => () => { throw new Error(`${what} was read`); };
Date.now = boom('Date.now');
Math.random = boom('Math.random');
Object.defineProperty(globalThis.performance, 'now', { value: boom('performance.now'), configurable: true, writable: true });
const T = load(SRC, REAL_DIR);
const RAILS = load(path.join(REAL_DIR, 'rails.ts'), REAL_DIR);
const say = (...a) => console.log(...a);

const R = 2200;
const TAU = Math.PI * 2;
const disc = (over = {}) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed: 5, ...over });
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const FOLD = SW.moments.fold;
const run = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
const make = (a, b) => run(T.makeTide(a, b, SW.path, SW.length, 1e9, [], FOLD, SW.mean));
const ringR = (d, k) => d.radius * (T.TIDE.inner + ((1 - T.TIDE.inner) * k) / (T.TIDE.rings - 1));
const theta0 = (d, i) => {
  const k = Math.floor(i / T.TIDE.round);
  return (RAILS.hash(d.seed, k) / 4294967296) * TAU + (TAU * (i - k * T.TIDE.round)) / T.TIDE.round;
};
const o = [0, 0, 0];
const o2 = [0, 0, 0];
// a dozen moments: through the approach, both passes, the time apart and the last stretch, ending at the fold
const MOMENTS = [0.05, 0.15, 0.25, 0.3, 0.33, 0.4, 0.45, 0.5, 0.531, 0.55, 0.5625, FOLD];
const near = (a, b, tol, what) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= tol, what);

// ---- 1. a lone disc reads 0 ----
{
  const lone = make(disc({ seed: 5 }), disc({ seed: 6, mass: 0 }));
  let worst = 0;
  for (const f of MOMENTS) {
    for (let k = 0; k < 40; k += 1) {
      const radius = R * (0.05 + 0.95 * ((k * 0.381966) % 1));
      const angle = ((k * 2.399963) % TAU);
      T.tideReal(lone, f, 0, radius, angle, o);
      worst = Math.max(worst, Math.hypot(o[0], o[1], o[2]) / R);
    }
  }
  say(`1 LONE DISC: tideReal reads at most ${(worst * 100).toFixed(3)}% of a radius at ${MOMENTS.length} moments`);
  assert.ok(worst < 0.005, `1: a lone disc reads under 0.5% of a radius (${(worst * 100).toFixed(3)}%)`);
}

// ---- 2. a grain at a star's undisturbed twin is moved onto starReal of that star ----
for (const [name, ta, tb] of [['BOTH WITH', 1, 1], ['A AGAINST', -1, 1]]) {
  const A = disc({ turn: ta, seed: 5 });
  const B = disc({ turn: tb, seed: 6 });
  const tide = make(A, B);
  // the lone discs (same path, same discs but for the other's mass): their stars' real places are their twins' turned by theta0
  const loneA = make(A, disc({ seed: 6, mass: 0 }));
  const loneB = make(disc({ seed: 5, mass: 0 }), B);
  let worst = 0;
  let n = 0;
  let held = 0;
  for (const f of MOMENTS) {
    for (const [d, lone] of [[0, loneA], [1, loneB]]) {
      const dsc = d === 0 ? A : B;
      for (let i = 0; i < T.TIDE.rings * T.TIDE.round; i += 11) {
        const ring = Math.floor(i / T.TIDE.round);
        T.starReal(lone, f, d, i, o);
        const twinTurn = Math.atan2(o[2], o[0]) - theta0(dsc, i); // the turning, mod a whole turn (all that matters here)
        const rr = ringR(dsc, ring);
        const grainAngle = theta0(dsc, i) + twinTurn;
        const gx = rr * Math.cos(grainAngle);
        const gz = rr * Math.sin(grainAngle);
        T.starReal(tide, f, d, i, o);
        T.starAt(tide, f, d, i, o2);
        if (Math.hypot(o2[0], o2[1], o2[2]) > 13 * R) { held += 1; continue; }
        const real = [o[0], o[1], o[2]];
        T.tideReal(tide, f, d, Math.hypot(gx, gz), Math.atan2(gz, gx), o2);
        const moved = [gx + o2[0], o2[1], gz + o2[2]];
        const miss = Math.hypot(moved[0] - real[0], moved[1] - real[1], moved[2] - real[2]) / R;
        worst = Math.max(worst, miss);
        n += 1;
        assert.ok(miss < 1e-5, `2 ${name}: at ${f.toFixed(4)} a grain at star ${i} of disc ${d}'s twin is moved onto starReal (off by ${(miss * R).toExponential(2)} units)`);
      }
    }
  }
  say(`2 ${name}: ${n} grain-at-twin probes over ${MOMENTS.length} moments moved onto starReal, worst miss ${(worst * R).toExponential(2)} units (${held} held at the range left out)`);
}

// ---- 3. no jump in speed at a key; 4. starReal at a key is placeOf ----
for (const [name, ta, tb] of [['BOTH WITH', 1, 1], ['A AGAINST', -1, 1]]) {
  const A = disc({ turn: ta, seed: 5 });
  const B = disc({ turn: tb, seed: 6 });
  const tide = make(A, B);
  const loneA = make(A, disc({ seed: 6, mass: 0 }));
  const loneB = make(disc({ seed: 5, mass: 0 }), B);
  const cs = Math.sqrt(1 / R) * tide.length; // the outer circle's speed a moment
  const e = 1e-7;
  let worstJump = 0;
  let probes = 0;
  let crossings = 0;
  let worstKey = 0;
  const vel = (fn, f0, side) => {
    const p0 = fn(f0);
    const p1 = fn(f0 + side * e);
    const p2 = fn(f0 + 2 * side * e);
    return [0, 1, 2].map((q) => (side * (-3 * p0[q] + 4 * p1[q] - p2[q])) / (2 * e));
  };
  for (let k = 1; k < tide.keys - 1; k += 1) {
    const f = tide.keyF[k];
    for (const d of [0, 1]) {
      for (let i = 0; i < T.TIDE.rings * T.TIDE.round; i += 97) {
        // 4. starReal at a key is placeOf
        T.starReal(tide, f, d, i, o);
        T.placeOf(tide, d, k, i, o2);
        const miss = Math.hypot(o[0] - o2[0], o[1] - o2[1], o[2] - o2[2]) / R;
        worstKey = Math.max(worstKey, miss);
        assert.ok(miss < 1e-6, `4: starReal at key ${k} is placeOf (star ${i} of disc ${d}: off by ${(miss * R).toExponential(2)})`);
        // 3. the speed of a star's real place, just before and just after the key
        const real = (g) => Array.from(T.starReal(tide, g, d, i, [0, 0, 0]));
        T.starAt(tide, f, d, i, o2);
        if (Math.hypot(o2[0], o2[1], o2[2]) > 13 * R) continue;
        const vb = vel(real, f, -1);
        const va = vel(real, f, 1);
        const jump = Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) / cs;
        worstJump = Math.max(worstJump, jump);
        probes += 1;
        assert.ok(jump < 2e-3, `3 ${name}: no jump in a star's real speed at key ${k} (star ${i} of disc ${d}: ${jump.toExponential(2)} of the outer circle speed)`);
      }
      // 3 again, for a grain: the speed of tideReal's shift just before and just after the key. (A grain's reading is linear between the
      // stars passing through it, so its speed kinks whenever a star index crosses it, at any moment but a key's own: a probe with such a
      // crossing within 2e of the key is left out, counted, and judged by the star probes above.)
      const loneD = d === 0 ? loneA : loneB;
      const dscD = d === 0 ? A : B;
      const indexAt = (h, ring, angle) => {
        T.starReal(loneD, h, d, ring * T.TIDE.round, o);
        const turn = Math.atan2(o[2], o[0]) - theta0(dscD, ring * T.TIDE.round);
        const u = (angle - turn - theta0(dscD, ring * T.TIDE.round)) / (TAU / T.TIDE.round);
        return ((Math.floor(u) % T.TIDE.round) + T.TIDE.round) % T.TIDE.round;
      };
      for (let g = 0; g < 40; g += 1) {
        const radius = R * (0.25 + 0.75 * ((g * 0.381966) % 1));
        const angle = (g * 2.399963) % TAU;
        const rf = (radius - ringR(dscD, 0)) / ((ringR(dscD, T.TIDE.rings - 1) - ringR(dscD, 0)) / (T.TIDE.rings - 1));
        const ring0 = Math.min(T.TIDE.rings - 2, Math.floor(rf));
        let crossing = false;
        for (const ring of [ring0, ring0 + 1]) {
          const a0 = indexAt(f - 2 * e, ring, angle);
          if (a0 !== indexAt(f, ring, angle) || a0 !== indexAt(f + 2 * e, ring, angle)) crossing = true;
        }
        if (crossing) { crossings += 1; continue; }
        const shift = (h) => Array.from(T.tideReal(tide, h, d, radius, angle, [0, 0, 0]));
        const vb = vel(shift, f, -1);
        const va = vel(shift, f, 1);
        const jump = Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) / cs;
        worstJump = Math.max(worstJump, jump);
        probes += 1;
        assert.ok(jump < 2e-3, `3 ${name}: no jump in a grain's speed at key ${k} (grain ${g}, disc ${d}: ${jump.toExponential(2)} of the outer circle speed)`);
      }
    }
  }
  say(`3 ${name}: ${probes} speed probes at ${tide.keys - 2} keys (${crossings} grain probes with a star index crossing within 2e left out), worst jump ${worstJump.toExponential(2)} of the outer circle speed; 4: starReal at a key is placeOf (worst ${(worstKey * R).toExponential(2)} units)`);
}

// ---- tideAt, starAt and riderAt are as they were: a spot check against the keys (the tide's own check holds the rest) ----
{
  const tide = make(disc({ seed: 5 }), disc({ seed: 6 }));
  T.starAt(tide, tide.keyF[10], 0, 100, o);
  T.keyOf(tide, 0, 10, 100, o2);
  near(o, o2, 1e-6 * R, 'starAt at a key is the kept shift');
  T.tideAt(tide, 0.3, 0, R * 0.5, 1, o);
  assert.ok(Number.isFinite(o[0]), 'tideAt still reads');
}
say('check-cyclical-tide-real: ok');
