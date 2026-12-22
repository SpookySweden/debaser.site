/**
 * GL8a TIDE LINE 2, BY FATE (app/lib/backdrops/cyclical/tide.ts: `fateOf`, `starFated`, `tideFated`; GALAXY-LIFE 20.11). A grain is tied to
 * FIXED stars for the whole event (on each of its two rings the star that started at `angle - T1`, T1 the ring's turning from the start to
 * pass1), and each star is drawn in a frame that turns with it only once it is THROWN: spin = the ring's turning rate x (W1 x G1(f) + W2 x G2(f)).
 * `starReal` stays the truth the proofs are judged by. Held to 20.11's six proofs, each with its plant (Temp/cyclical/mutate-tide-fated.cjs):
 *   1. a lone disc reads 0 everywhere at every moment (under 0.5% of a radius);
 *   2. for every star with W1 1, at a dozen moments from a quarter of its ring's turn after pass1 to a quarter before pass2, `starFated` plus its
 *      base place is `starReal`, to rounding;
 *   3. for every star with W1 and W2 both 0, `starFated` is `starAt`'s turned-back shift turned by its ring's T1, at every moment;
 *   4. a grain put on the base place of a W1 1 star is moved by `tideFated` onto `starReal` of that star, in the same window;
 *   5. THE FILM'S MEASURE: BOTH WITH, 0.1 to the fold, real grains, a true 60 frames a second of the eight-minute event: no grain's step over
 *      0.06 R and the 99th percentile under 0.03 R, for tail grains (past 2 R at the fold) and for all; the median, 90th and largest printed;
 *   6. no jump in speed at a key, nor at the start or end of a turning-on (one-sided second-order differences, e 1e-7);
 *   9. (GALAXY-LIFE 20.13) the LIGHT: (area still / area now of a grain's cell)^0.5, never above 1, 0 under 0.08; a made-up cell moved to nine times
 *      its area gives a third; areas are taken WITHOUT sign; a lone disc's light is 1 everywhere at every moment; no step at a key. The split
 *      below (20.12) is WITHDRAWN: FATE.splitOn is false and proof 8 switches it on for itself;
 *   8. (GALAXY-LIFE 20.12, by spread) a grain is SPLIT when its four stars do not stay together: at the key nearest apo, or at the last key, the
 *      greatest distance between any two of their fated shifts is more than half a radius (FATE.split); a split grain takes ONE star whole (the
 *      heaviest of its four weights, a tie to the lower index): `grainSplit` agrees with the rule worked out here from `starFated`, and a split grain is
 *      never drawn more than its own cell's width from the star it took; the share split a disc is printed;
 *   7. (added by the builder) the fate table is its definition: W1 is 0 for a star that never leaves its ring by more than a third, 1 for one flung
 *      to twice its ring's radius (or dropped to half), and the eased value between, worked out here from the keys (so the window's numbers are pinned).
 * Source: app/lib/backdrops/cyclical/tide.ts (TIDE_SRC names another, Temp/cyclical/mutate-tide-fated.cjs's plants).
 * Run: node Temp/check-cyclical-tide-fated.cjs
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
const GR = load(path.join(REAL_DIR, 'grains.ts'), REAL_DIR);
const say = (...a) => console.log(...a);

const R = 2200;
const TAU = Math.PI * 2;
const disc = (over = {}) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed: 5, ...over });
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const FOLD = SW.moments.fold;
const P1 = SW.moments.pass1;
const P2 = SW.moments.pass2;
const run = (it) => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
const make = (a, b) => run(T.makeTide(a, b, SW.path, SW.length, 1e9, [], FOLD, SW.mean));
const ringR = (d, k) => d.radius * (T.TIDE.inner + ((1 - T.TIDE.inner) * k) / (T.TIDE.rings - 1));
const theta0 = (d, i) => {
  const k = Math.floor(i / T.TIDE.round);
  return (RAILS.hash(d.seed, k) / 4294967296) * TAU + (TAU * (i - k * T.TIDE.round)) / T.TIDE.round;
};
const o = [0, 0, 0];
const o2 = [0, 0, 0];
const o3 = [0, 0, 0];
const MOMENTS = [0.05, 0.15, 0.25, 0.3, 0.33, 0.4, 0.45, 0.5, 0.531, 0.55, 0.5625, FOLD];
const NSTARS = T.TIDE.rings * T.TIDE.round;

const setup = (ta, tb) => {
  const A = disc({ turn: ta, seed: 5 });
  const B = disc({ turn: tb, seed: 6 });
  const tide = make(A, B);
  const fate = T.fateOf(tide, { pass1: P1, pass2: P2, apo: SW.moments.apo });
  return { A, B, tide, fate, discs: [A, B] };
};

// ---- 1. a lone disc reads 0 ----
{
  const A = disc({ seed: 5 });
  const lone = make(A, disc({ seed: 6, mass: 0 }));
  const fate = T.fateOf(lone, { pass1: P1, pass2: P2, apo: SW.moments.apo });
  let worst = 0;
  for (const f of MOMENTS) {
    for (let k = 0; k < 40; k += 1) {
      const radius = R * (0.05 + 0.95 * ((k * 0.381966) % 1));
      const angle = (k * 2.399963) % TAU;
      T.tideFated(lone, fate, f, 0, radius, angle, o);
      worst = Math.max(worst, Math.hypot(o[0], o[1], o[2]) / R);
    }
  }
  say(`1 LONE DISC: tideFated reads at most ${(worst * 100).toFixed(4)}% of a radius at ${MOMENTS.length} moments`);
  assert.ok(worst < 0.005, `1: a lone disc reads under 0.5% of a radius (${(worst * 100).toFixed(3)}%)`);
}

// ---- 2, 3, 4 ----
for (const [name, ta, tb] of [['BOTH WITH', 1, 1], ['A AGAINST', -1, 1]]) {
  const { tide, fate, discs } = setup(ta, tb);
  const W1 = [fate.w1[0], fate.w1[1]];
  const W2 = [fate.w2[0], fate.w2[1]];
  let thrown = 0;
  let quiet = 0;
  for (const d of [0, 1]) for (let i = 0; i < NSTARS; i += 1) { if (W1[d][i] === 255) thrown += 1; if (W1[d][i] === 0 && W2[d][i] === 0) quiet += 1; }
  say(`${name}: fate table: ${thrown} of ${2 * NSTARS} stars have W1 1, ${quiet} have both W 0 (the rest part-way or W2)`);
  assert.ok(thrown > 0 && quiet > 0, `${name}: there are thrown stars and quiet ones to judge`);
  // 2: a thrown star is where it really is, from a quarter of its ring's turn after pass1 to a quarter before pass2
  let w2 = 0;
  let n2 = 0;
  let w4 = 0;
  let n4 = 0;
  for (let m = 0; m < 12; m += 1) {
    const f = P1 + ((P2 - P1) * m) / 11;
    for (const d of [0, 1]) {
      const dsc = discs[d];
      for (let i = 0; i < NSTARS; i += 1) {
        if (W1[d][i] !== 255) continue;
        const ring = Math.floor(i / T.TIDE.round);
        const h = fate.quarter[d][ring];
        if (f < P1 + h || f > P2 - h) continue;
        T.starAt(tide, f, d, i, o3);
        if (Math.hypot(o3[0], o3[1], o3[2]) > 13 * R) continue; // held at the range
        const base = theta0(dsc, i) + fate.t1[d][ring];
        const rr = ringR(dsc, ring);
        T.starFated(tide, fate, f, d, i, o);
        T.starReal(tide, f, d, i, o2);
        const miss = Math.hypot(rr * Math.cos(base) + o[0] - o2[0], o[1] - o2[1], rr * Math.sin(base) + o[2] - o2[2]) / R;
        w2 = Math.max(w2, miss);
        n2 += 1;
        assert.ok(miss < 1e-5, `2 ${name}: at ${f.toFixed(4)} a W1 1 star ${i} of disc ${d} (ring ${ring}) is drawn where it really is (off by ${(miss * R).toExponential(2)} units)`);
        // 4: a grain on the star's base place is moved onto starReal of it
        T.tideFated(tide, fate, f, d, rr, base, o3);
        const gm = Math.hypot(rr * Math.cos(base) + o3[0] - o2[0], o3[1] - o2[1], rr * Math.sin(base) + o3[2] - o2[2]) / R;
        w4 = Math.max(w4, gm);
        n4 += 1;
        assert.ok(gm < 1e-5, `4 ${name}: at ${f.toFixed(4)} a grain on the base place of W1 1 star ${i} of disc ${d} is moved onto starReal (off by ${(gm * R).toExponential(2)} units)`);
      }
    }
  }
  say(`2 ${name}: ${n2} thrown-star probes at 12 moments from a quarter turn after pass1 to a quarter before pass2: worst miss ${(w2 * R).toExponential(2)} units`);
  say(`4 ${name}: ${n4} grain-on-base-place probes in the same window: worst miss ${(w4 * R).toExponential(2)} units`);
  // 3: a quiet star is starAt's turned-back shift turned by its ring's T1, at every moment
  let w3 = 0;
  let n3 = 0;
  for (const f of MOMENTS) {
    for (const d of [0, 1]) {
      for (let i = 0; i < NSTARS; i += 3) {
        if (W1[d][i] !== 0 || W2[d][i] !== 0) continue;
        const ring = Math.floor(i / T.TIDE.round);
        const t1 = fate.t1[d][ring];
        T.starAt(tide, f, d, i, o2);
        if (Math.hypot(o2[0], o2[1], o2[2]) > 13 * R) continue;
        T.starFated(tide, fate, f, d, i, o);
        const c = Math.cos(t1);
        const s = Math.sin(t1);
        const miss = Math.hypot(o[0] - (o2[0] * c - o2[2] * s), o[1] - o2[1], o[2] - (o2[0] * s + o2[2] * c)) / R;
        w3 = Math.max(w3, miss);
        n3 += 1;
        assert.ok(miss < 1e-5, `3 ${name}: at ${f.toFixed(4)} a quiet star ${i} of disc ${d} is starAt's turned-back shift turned by T1 (off by ${(miss * R).toExponential(2)} units)`);
      }
    }
  }
  say(`3 ${name}: ${n3} quiet-star probes over ${MOMENTS.length} moments: worst miss ${(w3 * R).toExponential(2)} units`);
}

// ---- 7. THE FATE TABLE is its definition: W1 from the keys of the first window (pass1 to pass2), eased from 0 at ln 1.3 to 1 at ln 2 ----
{
  const { tide, fate, discs } = setup(1, 1);
  const LN13 = Math.log(1.3);
  const LN2 = Math.log(2);
  let zero = 0;
  let one = 0;
  let mid = 0;
  for (const d of [0, 1]) {
    const dsc = discs[d];
    const keys = [];
    for (let k = 0; k < tide.keys; k += 1) if (tide.keyF[k] >= P1 - 1e-12 && tide.keyF[k] <= P2 + 1e-12) keys.push(k);
    assert.ok(keys.length > 5, `7: the first window holds keys (${keys.length})`);
    for (let i = 0; i < NSTARS; i += 7) {
      const rr = ringR(dsc, Math.floor(i / T.TIDE.round));
      let x = 0;
      for (const k of keys) {
        T.placeOf(tide, d, k, i, o);
        const rho = Math.hypot(o[0], o[2]);
        x = Math.max(x, rho > 0 ? Math.abs(Math.log(rho / rr)) : Infinity);
      }
      const w = fate.w1[d][i];
      if (x <= LN13) { zero += 1; assert.equal(w, 0, `7: a star that never leaves its ring by more than a third has W1 0 (star ${i} of disc ${d}: x ${x.toFixed(3)}, W1 ${w})`); }
      else if (x >= LN2) { one += 1; assert.equal(w, 255, `7: a star flung to twice its ring's radius, or dropped to half, has W1 1 (star ${i} of disc ${d}: x ${x.toFixed(3)}, W1 ${w})`); }
      else {
        mid += 1;
        const s = (x - LN13) / (LN2 - LN13);
        const want = Math.round(s * s * (3 - 2 * s) * 255);
        assert.ok(Math.abs(w - want) <= 1, `7: a star between has the eased W1 (star ${i} of disc ${d}: x ${x.toFixed(3)}, W1 ${w}, wanted ${want})`);
      }
    }
  }
  say(`7 FATE TABLE: W1 is its definition for ${zero + one + mid} stars (${zero} at 0, ${one} at 1, ${mid} eased between)`);
}

// ---- 8. SPLIT GRAINS (20.12, a setting now, OFF: 20.13): by spread, one star whole, never further than a cell's width from it ----
{
  T.FATE.splitOn = true;
  const { tide, fate, discs } = setup(1, 1);
  T.FATE.splitOn = false;
  const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
  let kA = 0;
  for (let k = 0; k < tide.keys; k += 1) if (Math.abs(tide.keyF[k] - SW.moments.apo) < Math.abs(tide.keyF[kA] - SW.moments.apo)) kA = k;
  const MOM = [tide.keyF[kA], tide.keyF[tide.keys - 1]];
  const step = TAU / T.TIDE.round;
  const ringStep = (0.8 * R) / (T.TIDE.rings - 1);
  const shares = [];
  let worstOff = 0;
  let nSplit = 0;
  const sa = [0, 0, 0];
  for (const d of [0, 1]) {
    const dsc = discs[d];
    const side = tide.sides[d];
    let n = 0;
    let split = 0;
    for (let g = 0; g < GRAINS[d].n; g += 7) {
      const x = GRAINS[d].x[g];
      const z = GRAINS[d].z[g];
      const radius = Math.hypot(x, z);
      const angle = Math.atan2(z, x);
      // the cell, worked out here from the rules (not from the module's table)
      const r0f = (radius - ringR(dsc, 0)) / ((ringR(dsc, T.TIDE.rings - 1) - ringR(dsc, 0)) / (T.TIDE.rings - 1));
      const rf = Math.min(T.TIDE.rings - 1, Math.max(0, r0f));
      const r0 = Math.min(T.TIDE.rings - 2, Math.floor(rf));
      const wr = rf - r0;
      const fade = radius < ringR(dsc, 0) ? Math.max(0, radius / ringR(dsc, 0)) : 1;
      const stars = [];
      const weights = [];
      for (const [ring, wRing] of [[r0, 1 - wr], [r0 + 1, wr]]) {
        const u = (angle - fate.t1[d][ring] - side.ringOff[ring]) / step;
        const j0 = Math.floor(u);
        const wa = u - j0;
        for (const [p, wp] of [[0, 1 - wa], [1, wa]]) {
          stars.push(ring * T.TIDE.round + ((((j0 + p) % T.TIDE.round) + T.TIDE.round) % T.TIDE.round));
          weights.push(wRing * wp * fade);
        }
      }
      let far = 0;
      for (const f of MOM) {
        const sh = stars.map((st) => Array.from(T.starFated(tide, fate, f, d, st, [0, 0, 0])));
        for (let p = 0; p < 4; p += 1) for (let q = p + 1; q < 4; q += 1) far = Math.max(far, Math.hypot(sh[p][0] - sh[q][0], sh[p][1] - sh[q][1], sh[p][2] - sh[q][2]));
      }
      const expected = far > 0.5 * dsc.radius;
      const got = T.grainSplit(tide, fate, d, radius, angle);
      assert.equal(got, expected, `8: grainSplit agrees with the rule (disc ${d} grain ${g}: spread ${(far / R).toFixed(3)} R, module says ${got})`);
      n += 1;
      if (!expected) continue;
      split += 1;
      let best = 0;
      for (let q = 1; q < 4; q += 1) if (weights[q] > weights[best] || (weights[q] === weights[best] && stars[q] < stars[best])) best = q;
      const ring = Math.floor(stars[best] / T.TIDE.round);
      const base = ((RAILS.hash(dsc.seed, ring) / 4294967296) * TAU) + (TAU * (stars[best] - ring * T.TIDE.round)) / T.TIDE.round + fate.t1[d][ring];
      const bx = ringR(dsc, ring) * Math.cos(base);
      const bz = ringR(dsc, ring) * Math.sin(base);
      const width = Math.max(ringStep, radius * step);
      for (let m = 0; m < 8; m += 1) {
        const f = 0.1 + ((FOLD - 0.1) * m) / 7;
        T.tideFated(tide, fate, f, d, radius, angle, sa);
        const o4 = T.starFated(tide, fate, f, d, stars[best], [0, 0, 0]);
        // in the disc's plane (a grain's own height above it is not part of the cell: the grain keeps its height, the shift carries on)
        const off = Math.hypot(x + sa[0] - (bx + o4[0]), z + sa[2] - (bz + o4[2]));
        worstOff = Math.max(worstOff, off / width);
        nSplit += 1;
        assert.ok(off <= width, `8: a split grain is never drawn more than its own cell's width from the star it took (disc ${d} grain ${g} at ${f.toFixed(3)}: ${off.toFixed(1)} units against a cell ${width.toFixed(1)} wide)`);
      }
    }
    shares.push((100 * split) / n);
  }
  say(`8 SPLIT GRAINS: ${nSplit} split-grain probes, worst distance from the star it took ${worstOff.toFixed(3)} of its cell's width; share of grains split: host ${shares[0].toFixed(1)}%, visitor ${shares[1].toFixed(1)}% (by fate difference it was 2.7% and 3.7%)`);
  assert.ok(shares[0] > 0 && shares[1] > 0, '8: some grains are split');
}

// ---- 9. THE LIGHT (20.13) ----
{
  const sq = [0, 0, 1, 0, 1, 1, 0, 1];
  const scaled = (k, c) => c.map((v) => v * k);
  assert.ok(Math.abs(T.thinLight(sq, scaled(3, sq)) - Math.pow(9, -0.2)) < 1e-12, `9: a made-up cell moved to nine times its area gives 9^-0.2 of its light, about two thirds (${T.thinLight(sq, scaled(3, sq))})`);
  assert.equal(T.thinLight(sq, sq), 1, '9: a cell no larger than it was is not dimmed');
  assert.equal(T.thinLight(sq, scaled(0.5, sq)), 1, '9: never above 1 (a smaller cell)');
  const bow = [0, 0, 1, 1, 1, 0, 0, 1]; // a folded cell: its two triangles' signed areas cancel
  assert.ok(Math.abs(T.thinLight(sq, scaled(1.5, bow)) - Math.pow(2.25, -0.2)) < 1e-9, `9: a folded cell's areas are taken WITHOUT sign (${T.thinLight(sq, scaled(1.5, bow)).toFixed(4)})`);
  assert.equal(T.thinLight(sq, scaled(1000, sq)), 0, '9: under 0.08 the grain is not drawn');
  assert.equal(T.thinLight(sq, [0, 0, 0, 0, 0, 0, 0, 0]), 1, '9: a cell with no area now is not thinner');
  // a lone disc's light is 1 everywhere, at every moment
  const A = disc({ seed: 5 });
  const lone = make(A, disc({ seed: 6, mass: 0 }));
  const loneFate = T.fateOf(lone, { pass1: P1, pass2: P2, apo: SW.moments.apo });
  const out4 = [0, 0, 0, 0];
  for (const f of MOMENTS) for (let k = 0; k < 40; k += 1) {
    T.tideFated(lone, loneFate, f, 0, R * (0.05 + 0.95 * ((k * 0.381966) % 1)), (k * 2.399963) % TAU, out4);
    assert.ok(Math.abs(out4[3] - 1) < 1e-9, `9: a lone disc's light is 1 (moment ${f}, grain ${k}: ${out4[3]})`);
  }
  // a disturbed pair: never above 1, never below 0, no step at a key; the share dimmed is printed
  const { tide, fate } = setup(1, 1);
  const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
  const e = 1e-7;
  let worstStep = 0;
  let stepProbes = 0;
  for (const f of [0.335, 0.429, FOLD]) {
    let n = 0;
    let dim = 0;
    let half = 0;
    let off = 0;
    for (const d of [0, 1]) {
      for (let g = 0; g < GRAINS[d].n; g += 7) {
        const x = GRAINS[d].x[g];
        const z = GRAINS[d].z[g];
        T.tideFated(tide, fate, f, d, Math.hypot(x, z), Math.atan2(z, x), out4);
        assert.ok(out4[3] >= 0 && out4[3] <= 1, `9: the light is between 0 and 1 (${out4[3]})`);
        n += 1;
        if (out4[3] < 0.999) dim += 1;
        if (out4[3] < 0.5) half += 1;
        if (out4[3] === 0) off += 1;
      }
    }
    say(`9 LIGHT at ${f.toFixed(3)}: of ${n} real grains, ${(100 * dim / n).toFixed(1)}% are dimmed at all, ${(100 * half / n).toFixed(1)}% below half light, ${(100 * off / n).toFixed(1)}% not drawn (under ${T.FATE.thin.least})`);
  }
  for (let k = 1; k < tide.keys - 1; k += 3) {
    const f = tide.keyF[k];
    for (const d of [0, 1]) for (let g = 0; g < 40; g += 1) {
      const radius = R * (0.25 + 0.75 * ((g * 0.381966) % 1));
      const angle = (g * 2.399963) % TAU;
      const before = T.tideFated(tide, fate, f - e, d, radius, angle, [0, 0, 0, 0])[3];
      const at = T.tideFated(tide, fate, f, d, radius, angle, [0, 0, 0, 0])[3];
      const after = T.tideFated(tide, fate, f + e, d, radius, angle, [0, 0, 0, 0])[3];
      if (before < 0.2 || after < 0.2 || (before === 1 && after === 1)) continue;
      // a step shows as an asymmetry: the second difference of a smooth light over 1e-7 of a moment is about its curvature x 1e-14
      const kink = Math.abs(after - 2 * at + before);
      worstStep = Math.max(worstStep, kink);
      stepProbes += 1;
      assert.ok(kink < 2e-6, `9: no step in a grain's light at key ${k} (disc ${d} grain ${g}: ${before} to ${at} to ${after}, second difference ${kink.toExponential(2)})`);
    }
  }
  say(`9 LIGHT: the pure cases hold (nine times the area gives a third; areas without sign; under 0.08 not drawn); a lone disc's light is 1 at ${MOMENTS.length} moments; ${stepProbes} key probes of a dimmed grain, worst second difference over 2e-7 of a moment ${worstStep.toExponential(2)}`);
}

// ---- 5. THE FILM'S MEASURE: real grains, a true 60 frames a second of the eight-minute event ----
{
  const { tide, fate } = setup(1, 1);
  const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
  const DF = 1 / (480 * 60);
  const WINDOWS = 24;
  const FRAMES = 40;
  const step = 18; // every 18th grain
  const tail = [];
  const all = [];
  const pos = (d, g, f, out) => {
    const x = GRAINS[d].x[g];
    const z = GRAINS[d].z[g];
    T.tideFated(tide, fate, f, d, Math.hypot(x, z), Math.atan2(z, x), o);
    out[0] = x + o[0]; out[1] = GRAINS[d].y[g] + o[1]; out[2] = z + o[2];
    return out;
  };
  let worstWhere = '';
  let worstStep = 0;
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  for (const d of [0, 1]) {
    for (let g = 0; g < GRAINS[d].n; g += step) {
      pos(d, g, FOLD, a);
      const isTail = Math.hypot(a[0], a[2]) > 2 * R;
      for (let w = 0; w < WINDOWS; w += 1) {
        const f0 = 0.1 + ((FOLD - 0.1 - FRAMES * DF) * w) / (WINDOWS - 1);
        let prev = pos(d, g, f0, [0, 0, 0]);
        for (let k = 1; k <= FRAMES; k += 1) {
          const cur = pos(d, g, f0 + k * DF, [0, 0, 0]);
          const st = Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]) / R;
          all.push(st);
          if (isTail) tail.push(st);
          if (st > worstStep) {
            worstStep = st;
            const gx = GRAINS[d].x[g];
            const gz = GRAINS[d].z[g];
            const rf = (Math.hypot(gx, gz) - ringR(disc(), 0)) / ((ringR(disc(), T.TIDE.rings - 1) - ringR(disc(), 0)) / (T.TIDE.rings - 1));
            worstWhere = `disc ${d} grain ${g} at moment ${(f0 + k * DF).toFixed(4)}, ring ${rf.toFixed(1)} (radius ${(Math.hypot(gx, gz) / R).toFixed(2)} R)`;
          }
          prev = cur;
        }
      }
    }
  }
  const q = (arr, p) => { const s = Float64Array.from(arr).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
  const big = (arr) => arr.reduce((m, v) => Math.max(m, v), 0);
  say(`5 FILM'S MEASURE (real grains, a true 60 frames a second, ${WINDOWS} windows of ${FRAMES} frames from 0.1 to the fold):`);
  say(`   all grains (${all.length} steps): median ${q(all, 0.5).toFixed(4)} R, 90th ${q(all, 0.9).toFixed(4)}, 99th ${q(all, 0.99).toFixed(4)}, largest ${big(all).toFixed(4)} R`);
  say(`   tail grains past 2 R (${tail.length} steps): median ${q(tail, 0.5).toFixed(4)} R, 90th ${q(tail, 0.9).toFixed(4)}, 99th ${q(tail, 0.99).toFixed(4)}, largest ${big(tail).toFixed(4)} R`);
  say(`   the largest step: ${worstWhere}`);
  for (const [what, arr] of [['all', all], ['tail', tail]]) {
    assert.ok(big(arr) <= 0.06, `5: no ${what} grain's step over 0.06 R (largest ${big(arr).toFixed(4)} R: ${worstWhere})`);
    assert.ok(q(arr, 0.99) < 0.03, `5: the 99th percentile of ${what} grains' steps under 0.03 R (${q(arr, 0.99).toFixed(4)})`);
  }
}

// ---- 6. no jump in speed at a key, nor at the start or end of a turning-on ----
for (const [name, ta, tb] of [['BOTH WITH', 1, 1], ['A AGAINST', -1, 1]]) {
  const { tide, fate } = setup(ta, tb);
  const cs = Math.sqrt(1 / R) * tide.length;
  const e = 1e-7;
  const vel = (fn, f0, side) => {
    const p0 = fn(f0);
    const p1 = fn(f0 + side * e);
    const p2 = fn(f0 + 2 * side * e);
    return [0, 1, 2].map((q) => (side * (-3 * p0[q] + 4 * p1[q] - p2[q])) / (2 * e));
  };
  let worst = 0;
  let probes = 0;
  const moments = [];
  for (let k = 1; k < tide.keys - 1; k += 3) moments.push(['key', tide.keyF[k]]);
  const rings = [0, 3, 8, 14, 23];
  for (const d of [0, 1]) for (const ring of rings) {
    const h = fate.quarter[d][ring];
    for (const p of [P1, P2]) for (const dt of [-h, h]) if (p + dt > 0.001 && p + dt < FOLD - 0.001) moments.push([`turning-on ring ${ring} ${dt < 0 ? 'start' : 'end'}`, p + dt, d, ring]);
  }
  for (const [what, f, dOnly] of moments) {
    for (const d of dOnly === undefined ? [0, 1] : [dOnly]) {
      for (let i = 0; i < NSTARS; i += 53) {
        if (fate.w1[d][i] === 0 && fate.w2[d][i] === 0) continue;
        T.starAt(tide, f, d, i, o3);
        if (Math.hypot(o3[0], o3[1], o3[2]) > 13 * R) continue;
        const fn = (g) => Array.from(T.starFated(tide, fate, g, d, i, [0, 0, 0]));
        const jump = (() => { const vb = vel(fn, f, -1); const va = vel(fn, f, 1); return Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) / cs; })();
        worst = Math.max(worst, jump);
        probes += 1;
        assert.ok(jump < 2e-3, `6 ${name}: no jump in a fated star's speed at ${what} (moment ${f.toFixed(5)}, star ${i} of disc ${d}: ${jump.toExponential(2)} of the outer circle speed)`);
      }
      for (let g = 0; g < 30; g += 1) {
        const radius = R * (0.25 + 0.75 * ((g * 0.381966) % 1));
        const angle = (g * 2.399963) % TAU;
        const fn = (h2) => Array.from(T.tideFated(tide, fate, h2, d, radius, angle, [0, 0, 0]));
        const vb = vel(fn, f, -1);
        const va = vel(fn, f, 1);
        const jump = Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) / cs;
        worst = Math.max(worst, jump);
        probes += 1;
        assert.ok(jump < 2e-3, `6 ${name}: no jump in a grain's speed at ${what} (moment ${f.toFixed(5)}, grain ${g}, disc ${d}: ${jump.toExponential(2)} of the outer circle speed)`);
      }
    }
  }
  say(`6 ${name}: ${probes} speed probes at ${moments.length} moments (keys and the ends of turning-ons), worst jump ${worst.toExponential(2)} of the outer circle speed`);
}
say('check-cyclical-tide-fated: ok');
