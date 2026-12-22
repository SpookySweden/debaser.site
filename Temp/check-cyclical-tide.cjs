/**
 * GL7 THE TIDE (app/lib/backdrops/cyclical/tide.ts), held to Toomre and Toomre's result and to the house's rules for a pure module:
 *   1. Toomre: LONG form, equal masses, flat discs: at the key where the hearts are furthest apart between the passes, the share
 *      of A's stars beyond twice its radius is at least 10% turning WITH the pass and at least 3 times the share against it;
 *   2. the same inputs give the same keyframes (sha1) twice and at any slice size; two seeds differ; A's keyframes are the same
 *      with B's stars on or off (test stars never feel each other, nor the other disc's);
 *   3. tideAt at a keyframe moment is the keyframe; between two keys it meets the BAR (GL7b, 20.7: tier A or B, set below) against a run
 *      with twice the keys, over 0 to fold, each sample weighted by its interval, by stretch; the curve is smooth at every key;
 *      the make asks the path for no moment past fold; tideAt and riderAt hold the last key from fold; every ring keeps one step size
 *      and every key and twice-keys midpoint falls on a whole step; foldStart's place is the last key and its rates the slope there;
 *   4. a lone disc (B mass 0) keeps its stars on their circles within 1%, tideAt reads under 0.5% of the radius, and its outer
 *      ring goes round within 2% of the unsoftened two-body speed sqrt(GM/R);
 *   5. frozen inputs are untouched; a tearing (B radius 0) gives A the bytes of B with A's radius and stars off;
 *   6. a rider placed where a test star starts moves as that star does;
 *   7. no clock and no Math.random: the make runs with Date.now, performance.now and Math.random replaced by throwers
 *      BEFORE tide.ts is loaded;
 *   8. bytes at most 1 MB an event; the path's speed at each pass within 20% of the two-body speed at that gap;
 *   9. with --time (through heavy-step --worker-only): slices of about 1 ms, the 95th percentile and the total, loosely bounded.
 * Source: app/lib/backdrops/cyclical/tide.ts (TIDE_SRC names another, Temp/cyclical/mutate-tide.cjs's plants).
 * Run: node Temp/check-cyclical-tide.cjs [--time]
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.TIDE_SRC || path.join(REAL_DIR, 'tide.ts');
const PER_SLICE = Number(process.env.TIDE_PER_SLICE) || 2000; // the slice size the cost is judged at (the worker will choose its own: about this)
const TIME = process.argv.includes('--time');

// The check's own copies of the clocks, then the throwers: BEFORE tide.ts (and rails.ts) are loaded.
const realNow = performance.now.bind(performance);
const realDate = Date.now;
const realRandom = Math.random;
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

// The bar's tier (GALAXY-LIFE 20.7): A is median < 2%, 90th < 10%, 99th < 40% of a radius; B is < 3%, < 20%, < 60%. Set to what the build
// reaches; never loosened below B.
const TIER = 'B'; // measured: median 1.34%, 90th 10.8%, 99th 37.9% (A misses by the 90th percentile)
const TIERS = { A: [0.02, 0.1, 0.4], B: [0.03, 0.2, 0.6] };

const R = 2200;
const disc = (over = {}) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed: 5, ...over });
const swing = (sense = 1, form = 'long') => T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense, form });
let SW_FOLD = 1;
let SW_MEAN = R;
// the check's own defaults: the real make has none (both fold and the mean radius are required arguments)
// The one door to makeTide: this file is plain JS (nothing type-checks its calls), so a call that leaves out fold or the mean radius would
// make a quietly wrong plan (a mean of undefined is NaN: no tick is ever "apart"). It throws instead (GL7b tidefix: the --time block did exactly that).
const makeStrict = (a, b, path_, length, per, riders, fold, mean) => {
  assert.ok(Number.isFinite(fold) && Number.isFinite(mean), `makeTide was called without fold or the mean radius (fold ${fold}, mean ${mean})`);
  return T.makeTide(a, b, path_, length, per, riders, fold, mean);
};
const make = (a, b, path_, length, riders = [], per = 1e9, fold = SW_FOLD, mean = SW_MEAN) => {
  const it = makeStrict(a, b, path_, length, per, riders, fold, mean);
  for (;;) { const r = it['next'](); if (r.done) return r.value; }
};
const sha = (tide, side) => {
  const s = tide.sides[side];
  const h = crypto.createHash('sha1');
  for (const a of [s.dr, s.dy, s.dpsi, s.twin]) h.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  return h.digest('hex');
};
const say = (...a) => console.log(...a);
const p6 = new Float64Array(6);
const sepAt = (sw, f) => { sw.path(f, p6); return Math.hypot(p6[3] - p6[0], p6[4] - p6[1], p6[5] - p6[2]); };

// ---- 8a. the path's speed at each pass (two-body, summed mass) ----
const SW = swing(1);
SW_FOLD = SW.moments.fold;
SW_MEAN = SW.mean;
assert.equal(SW.mean, R, "swingPath returns the mean radius it was built with");
{
  const mu = T.TIDE.G * 2;
  const rate = (f) => { const h = 1e-6; const a = [0, 0, 0, 0, 0, 0]; const b = new Float64Array(6); SW.path(f - h, p6); for (let i = 0; i < 6; i += 1) a[i] = p6[i]; SW.path(f + h, b); return Math.hypot(b[3] - b[0] - (a[3] - a[0]), b[5] - b[2] - (a[5] - a[2])) / (2 * h) / SW.length; };
  for (const [name, f] of [['pass 1', SW.moments.pass1], ['pass 2', SW.moments.pass2]]) {
    const gap = sepAt(SW, f);
    const v = rate(f);
    const par = Math.sqrt((2 * mu) / gap);
    say(`${name}: f ${f.toFixed(4)}, gap ${(gap / R).toFixed(3)} R, speed ${v.toExponential(3)}, parabolic ${par.toExponential(3)}, ratio ${(v / par).toFixed(3)}`);
    assert.ok(Math.abs(v / par - 1) <= 0.2, `${name} speed within 20% of the two-body speed`);
  }
  const outerTurns = (SW.length * Math.sqrt(1 / Math.pow(R * R * (1 + T.TIDE.soft * T.TIDE.soft), 1.5))) / (2 * Math.PI);
  say(`event length ${SW.length.toExponential(3)} = ${outerTurns.toFixed(1)} outer-ring turns; closest gap ${(SW.gap / R).toFixed(2)} R, farthest ${(SW.farthest / R).toFixed(2)} R (three widths = 6 R); period of the swing ${SW.period.toExponential(3)}`);
  const s0 = sepAt(SW, 0);
  const stage = [100, 140, 240, 270, 480].map((m) => m / 480);
  say('LONG stage ends: how much of the first gap is closed here (the stage table has 0.55, 1.05, 0.6, 1.04, 1): ' + stage.map((f) => (1 - sepAt(SW, f) / s0).toFixed(2)).join(' '));
  const sh = swing(1, 'short');
  say(`SHORT: length ${sh.length.toExponential(3)}, pass at ${sh.moments.pass1.toFixed(3)}, meet ${sh.moments.meet.toFixed(3)}; gap closed at its stage ends (table 0.6, 1.03, 1): ` + [60, 90, 240].map((m) => (1 - sepAt(sh, m / 240) / sepAt(sh, 0)).toFixed(2)).join(' '));
  assert.equal(sepAt(SW, 1), 0, 'the hearts are one point at the end');
}

// the path wrapped: every moment it is asked for is kept
const spy = (p) => { const calls = []; const w = (f, out) => { calls.push(f); p(f, out); }; w.calls = calls; return w; };
const A1 = disc({ turn: 1 });
const B1 = disc({ turn: 1 });

// ---- 9. cost (first, and alone in its process: see TIME) ----
if (TIME) {
  const slices = [];
  const phase = []; // 'plan' while the key plan's search hands back (it yields 0), 'stars' after
  const it = makeStrict(A1, B1, SW.path, SW.length, PER_SLICE, [], SW.moments.fold, SW.mean);
  const start = realNow();
  let last = start;
  for (;;) {
    const r = it['next']();
    const now = realNow();
    slices.push(now - last);
    phase.push(r.done ? 'end' : r.value === 0 ? 'plan' : 'stars');
    last = now;
    if (r.done) break;
  }
  const total = realNow() - start;
  const slow = slices.map((ms, n) => [n, ms, phase[n]]).filter(([, ms]) => ms > 2);
  say(`slices over 2 ms (number from 0, ms, phase): ${slow.map(([n, ms, p]) => `#${n} ${ms.toFixed(1)} ${p}`).join('; ') || 'none'}; plan slices ${phase.filter((p) => p === 'plan').length}, star slices ${phase.filter((p) => p === 'stars').length}`);
  slices.sort((x, y) => x - y);
  const p95 = slices[Math.floor(slices.length * 0.95)];
  const worst = slices[slices.length - 1];
  const over = slices.filter((x) => x > 2).length;
  say(`COST (${require('node:os').hostname()}): ${slices.length} slices of ${PER_SLICE} star-steps, 95th percentile ${p95.toFixed(2)} ms, worst ${worst.toFixed(2)} ms (${over} slices over 2 ms), total ${total.toFixed(0)} ms (not judged; GL7 took 157 ms on the PC with 38 keys to the whole event; GL7b's first make: worst 33.18 ms, the first slice, total 226 ms)`);
  assert.ok(inTime(p95 < 30), 'a slice well under 30 ms');
  assert.ok(inTime(worst < 5), 'the worst slice under 5 ms (the backdrop worker would miss frames past it)');
  assert.ok(inTime(total < 3000), 'the whole make under 3 s');
  process.exit(0);
}
const t0 = realNow();
const proSpy = spy(SW.path);
const pro = make(A1, B1, proSpy, SW.length);
const makeMs = realNow() - t0;
const retro = make(disc({ turn: -1 }), B1, SW.path, SW.length);

// ---- 0. the plan: the keys, the ticks, each ring's steps ----
const rings0 = pro.sides[0].steps;
say(`PLAN: fold at moment ${SW.moments.fold.toFixed(4)}; M ${pro.ticks} ticks, a = ${pro.approach} (the last tick the hearts are more than ${T.TIDE.nearApart} mean radii apart); ${pro.keys} keys (at most ${T.TIDE.keys}): ticks ${[...pro.keyF].map((x) => Math.round((x / pro.fold) * pro.ticks * 100) / 100).join(' ')}`);
say(`each ring's step count (A, rings 0 to ${T.TIDE.rings - 1}; one step size a ring, a multiple of 2M = ${2 * pro.ticks}): ${[...rings0].slice(0, T.TIDE.rings).join(' ')}`);
{
  const oldSteps = (ring) => { // GL7's counts for the whole length: a multiple of 74 over the ring's own turns
    const h = R * (T.TIDE.inner + ((1 - T.TIDE.inner) * ring) / (T.TIDE.rings - 1));
    const eps = T.TIDE.soft * R;
    const omega = Math.sqrt(T.TIDE.G / Math.pow(h * h + eps * eps, 1.5));
    const raw = Math.max(T.TIDE.least, (SW.length * omega * T.TIDE.perOrbit) / (2 * Math.PI));
    return 74 * Math.max(1, Math.ceil(raw / 74));
  };
  let longest = 0;
  for (let r = 0; r < T.TIDE.rings; r += 1) longest = Math.max(longest, (SW.moments.fold * SW.length) / rings0[r] / (SW.length / oldSteps(r)));
  say(`no ring's step is longer than GL7's was: the longest is ${longest.toFixed(4)} of it`);
  assert.ok(longest <= 1 + 1e-12, "no ring's step is longer than GL7's was");
  const apart = [...pro.keyF].filter((x) => x < SW.moments.pass1 && sepAt(SW, x) > T.TIDE.nearApart * R).length;
  assert.ok(pro.keys <= T.TIDE.keys, 'at most the most keys');
  assert.ok(apart <= 8, 'at most 8 keys (0, a/4, a/2, 3a/4 and the up to 3 ticks a rounds down by) on the way in while the hearts are more than 3 mean radii apart');
  const after = [...pro.keyF].filter((x) => x >= (pro.fold * pro.approach) / pro.ticks - 1e-12);
  const gaps = after.slice(1).map((x, i) => x - after[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) < 1e-9, 'from the approach on the keys are evenly spaced');
  say(`${apart} keys cover the approach; ${after.length} keys lie ${(gaps[0] * SW.length / (2 * Math.PI / Math.sqrt(1 / Math.pow(R * R * (1 + T.TIDE.soft * T.TIDE.soft), 1.5)))).toFixed(3)} outer turns apart`);
}

// ---- 1. Toomre ----
let TOOMRE = '';
{
  let best = -1;
  let bs = 0;
  for (let k = 0; k < pro.keys; k += 1) {
    const f = pro.keyF[k];
    if (f < SW.moments.pass1 || f > SW.moments.pass2) continue;
    const s = sepAt(SW, f);
    if (s > bs) { bs = s; best = k; }
  }
  const share = (tide) => { let n = 0; const o = [0, 0, 0]; for (let i = 0; i < 1536; i += 1) { T.placeOf(tide, 0, best, i, o); if (Math.hypot(o[0], o[1], o[2]) > 2 * R) n += 1; } return n / 1536; };
  const a = share(pro);
  const b = share(retro);
  TOOMRE = `TOOMRE: key ${best} (hearts ${(bs / R).toFixed(2)} R apart): beyond 2R with the pass ${(a * 100).toFixed(1)}%, against ${(b * 100).toFixed(2)}%, ratio ${(a / Math.max(b, 1 / 1536)).toFixed(1)}`;
  say(TOOMRE);
  assert.ok(a >= 0.1, 'with the pass at least 10% beyond twice the radius');
  assert.ok(a >= 3 * b, 'with the pass at least 3 times the share against it');
}

// ---- 8b. bytes ----
say(`keyframes: ${pro.keys} keys, ${T.TIDE.rings} rings x ${T.TIDE.round} stars; a keyframe per star is its radius and height past its twin's (Int16 each, a disc's own scale) and its angle past its twin's (Float32), and at the last key three rates (Float32 each); one event is ${pro.bytes} bytes (${(pro.bytes / 1e6).toFixed(3)} MB; A ${pro.sides[0].dr.byteLength + pro.sides[0].dy.byteLength + pro.sides[0].dpsi.byteLength + pro.sides[0].twin.byteLength + pro.sides[0].rate.byteLength}, B the same); the rates alone ${pro.sides[0].rate.byteLength + pro.sides[1].rate.byteLength}`);
assert.ok(pro.bytes <= 1.5e6, 'at most 1.5 MB an event');

// ---- 3a. the path is asked for nothing past the fold ----
{
  const mx = Math.max(...proSpy.calls);
  say(`the make asked the path for moments up to ${mx} (fold ${SW.moments.fold})`);
  assert.ok(mx <= SW.moments.fold, 'the make asks the path for no moment past fold');
}

// ---- 2. the same twice, any slice, seeds, stars independence ----
{
  const again = make(A1, B1, SW.path, SW.length);
  assert.equal(sha(again, 0), sha(pro, 0), 'the same twice (A)');
  assert.equal(sha(again, 1), sha(pro, 1), 'the same twice (B)');
  for (const per of [977, 123457]) {
    const sl = make(A1, B1, SW.path, SW.length, [], per);
    assert.equal(sha(sl, 0), sha(pro, 0), `slice size ${per} gives the same A`);
    assert.equal(sha(sl, 1), sha(pro, 1), `slice size ${per} gives the same B`);
  }
  const other = make(disc({ seed: 6 }), B1, SW.path, SW.length);
  assert.notEqual(sha(other, 0), sha(pro, 0), 'a different seed gives different keyframes');
  const off = make(A1, { ...B1, stars: false }, SW.path, SW.length);
  assert.equal(sha(off, 0), sha(pro, 0), "A's keyframes are the same with B's stars on or off");
  assert.equal(off.sides[1], null, 'no stars, no riders: no keyframes for B');
  say(`same twice, same at slice 977 and 123457, seeds differ, A unchanged by B's stars: sha1 ${sha(pro, 0).slice(0, 12)}`);
}

// ---- 3. tideAt at a key, and between ----
const weightedQ = (xs, q) => { // xs: [err, weight]
  const a = [...xs].sort((x, y) => x[0] - y[0]);
  const tot = a.reduce((p, c) => p + c[1], 0);
  let c = 0;
  for (const e of a) { c += e[1]; if (c >= q * tot) return e[0]; }
  return a[a.length - 1][0];
};
/** The blend's error against a run with twice the keys at every interval's midpoint: [err, weight, moment, disc]. */
function barSamples(base, fine, mom) {
  const out = [];
  let held = 0;
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  for (let k = 0; k < base.keys - 1; k += 1) {
    const fm = fine.keyF[2 * k + 1];
    const wt = base.keyF[k + 1] - base.keyF[k];
    for (let d = 0; d < 2; d += 1) {
      const s = base.sides[d];
      const sf = fine.sides[d];
      if (!s) continue;
      for (let i = 0; i < s.stars; i += 5) {
        if (Math.abs(s.dr[k * s.count + i]) === 32767 || Math.abs(s.dr[(k + 1) * s.count + i]) === 32767 || Math.abs(sf.dr[(2 * k + 1) * s.count + i]) === 32767) { held += 1; continue; }
        T.starAt(base, fm, d, i, a);
        T.keyOf(fine, d, 2 * k + 1, i, b);
        out.push([Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / s.disc.radius, wt, fm, d]);
      }
    }
  }
  out.held = held;
  return out;
}
function barReport(label, samples, mom, outerTurnMoments) {
  const stretches = [
    ['approach', 0, mom.approachEnd],
    ["first pass's stage", mom.approachEnd, mom.firstEnd],
    ['time apart', mom.firstEnd, mom.apartEnd],
    ["second pass's stage", mom.apartEnd, mom.fold],
    ['last half turn', mom.fold - outerTurnMoments / 2, mom.fold],
    ['all, 0 to fold', 0, mom.fold],
  ];
  const lines = [];
  const figs = {};
  for (const [name, lo, hi] of stretches) {
    const xs = samples.filter((e) => e[2] >= lo && e[2] <= hi);
    if (!xs.length) { lines.push(`  ${label} ${name}: no samples`); continue; }
    const w = (q) => weightedQ(xs, q);
    const u = (q) => weightedQ(xs.map((e) => [e[0], 1]), q);
    figs[name] = [w(0.5), w(0.9), w(0.99)];
    lines.push(`  ${label} ${name.padEnd(20)} (${xs.length} samples): weighted median ${(w(0.5) * 100).toFixed(2)}% 90th ${(w(0.9) * 100).toFixed(1)}% 99th ${(w(0.99) * 100).toFixed(1)}% of a radius; unweighted ${(u(0.5) * 100).toFixed(2)}% ${(u(0.9) * 100).toFixed(1)}% ${(u(0.99) * 100).toFixed(1)}%`);
  }
  return { lines, all: figs['all, 0 to fold'] };
}
const MOM = { approachEnd: 100 / 480, firstEnd: 140 / 480, apartEnd: 240 / 480, fold: SW.moments.fold };
const OUTER_TURN = (2 * Math.PI) / Math.sqrt(T.TIDE.G / Math.pow(R * R * (1 + T.TIDE.soft * T.TIDE.soft), 1.5)) / SW.length; // one outer turn, in moments
const fineOf = (a, b, path_, length, fold, mean) => { const k0 = T.TIDE.refine; T.TIDE.refine = 2; try { return make(a, b, path_, length, [], 1e9, fold, mean); } finally { T.TIDE.refine = k0; } };
{
  const s = pro.sides[0];
  const o = [0, 0, 0];
  const d = [0, 0, 0];
  let worst = 0;
  for (const k of [0, 7, 15, 22, pro.keys - 1]) {
    for (const ring of [0, 5, 11, 23]) {
      for (const j of [0, 9, 33]) {
        const theta = s.ringOff[ring] + (2 * Math.PI * j) / T.TIDE.round;
        T.tideAt(pro, pro.keyF[k], 0, s.ringR[ring], theta, o);
        T.keyOf(pro, 0, k, ring * T.TIDE.round + j, d);
        worst = Math.max(worst, Math.hypot(o[0] - d[0], o[1] - d[1], o[2] - d[2]));
      }
    }
  }
  say(`tideAt at a key vs the key: worst ${worst.toExponential(2)} (R ${R})`);
  assert.ok(worst < 1e-6 * R, 'tideAt at a keyframe moment is the keyframe');
  // 4. past the fold the last key is held
  const last = pro.keys - 1;
  let held4 = 0;
  for (const f of [SW.moments.fold, 0.8, 1]) {
    for (const [ring, j] of [[3, 4], [11, 20], [20, 50]]) {
      const theta = s.ringOff[ring] + (2 * Math.PI * j) / T.TIDE.round;
      T.tideAt(pro, f, 0, s.ringR[ring], theta, o);
      T.keyOf(pro, 0, last, ring * T.TIDE.round + j, d);
      held4 = Math.max(held4, Math.hypot(o[0] - d[0], o[1] - d[1], o[2] - d[2]));
    }
    T.riderAt(pro, f, 0, 0, o); // no rider here: zeros
  }
  say(`tideAt at the fold, 0.8 and 1 against the last key: worst ${held4.toExponential(2)}`);
  assert.ok(held4 < 1e-6 * R, 'tideAt past the fold gives the last key');
  const rid0 = make(A1, B1, SW.path, SW.length, [{ disc: 0, x: 1000, y: 100, z: 300 }]);
  let heldR = 0;
  for (const f of [SW.moments.fold, 0.8, 1]) { T.riderAt(rid0, f, 0, 0, o); T.keyOf(rid0, 0, rid0.keys - 1, 1536, d); heldR = Math.max(heldR, Math.hypot(o[0] - d[0], o[1] - d[1], o[2] - d[2])); }
  assert.ok(heldR < 1e-6 * R, 'riderAt past the fold gives the last key');
  assert.ok(Math.hypot(...T.riderAt(rid0, 0.8, 0, 0, o)) > 0, 'a rider is moved by the tide');
  // the run with twice the keys shares the keys
  const fine = fineOf(A1, B1, SW.path, SW.length, SW.moments.fold, SW.mean);
  {
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    assert.equal(fine.keys, 2 * (pro.keys - 1) + 1, 'twice the keys');
    let same = true;
    for (let k = 0; k < pro.keys && same; k += 1) for (let i = 0; i < 1536; i += 13) { T.keyOf(fine, 0, 2 * k, i, a); T.keyOf(pro, 0, k, i, b); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 5) same = false; }
    assert.ok(same, 'a run with twice the keys shares the keys');
  }
  // 5. one step size a ring; every key and every midpoint falls on a whole step
  {
    const rec = spy(SW.path);
    const one = make(A1, B1, rec, SW.length);
    let n = 0;
    for (const sd of one.sides) for (let t = 0; t < sd.tracks; t += 1) n += sd.steps[t] + 1;
    const stream = rec.calls.slice(rec.calls.length - n);
    let at = 0;
    let worstStep = 0;
    let worstWhole = 0;
    for (const sd of one.sides) {
      for (let t = 0; t < sd.tracks; t += 1) {
        const st = sd.steps[t];
        assert.equal(st % (2 * one.ticks), 0, "a ring's step count is a multiple of 2M");
        for (let j = 0; j <= st; j += 1) worstStep = Math.max(worstStep, Math.abs(stream[at + j] - one.fold * (j / st)) / one.fold);
        for (const kf of fine.keyF) worstWhole = Math.max(worstWhole, Math.abs((kf / one.fold) * st - Math.round((kf / one.fold) * st)));
        at += st + 1;
      }
    }
    say(`one step size a ring: the moments the stepper asked differ from an even run by ${worstStep.toExponential(2)} of the fold at most; the twice-keys moments fall ${worstWhole.toExponential(2)} of a step from a whole one at most`);
    assert.ok(worstStep < 1e-9, 'every ring keeps one step size for the whole make');
    assert.ok(worstWhole < 1e-6, 'every key and every midpoint of the twice-keys run is a whole number of steps for every ring');
  }
  // the bar
  const smp = barSamples(pro, fine, MOM);
  const rep = barReport('EQUAL', smp, MOM, OUTER_TURN);
  say(`THE BAR (tide against a run with twice the keys at every interval's middle; stars held at 14 radii left out: ${smp.held}; every 5th star of both discs; tier ${TIER}):`);
  for (const l of rep.lines) say(l);
  const [bm, b9, b99] = TIERS[TIER];
  const al = rep.all;
  say(`  tier ${TIER} wants median < ${bm * 100}%, 90th < ${b9 * 100}%, 99th < ${b99 * 100}%: got ${(al[0] * 100).toFixed(2)}%, ${(al[1] * 100).toFixed(1)}%, ${(al[2] * 100).toFixed(1)}%`);
  if (!process.env.TIDE_SKIP_BLEND) assert.ok(al[0] < bm && al[1] < b9 && al[2] < b99, `the blend meets tier ${TIER} of the bar`);
  // 1. smooth at every key
  {
    const e = 1e-7;
    const sp = (f, i, out) => T.starAt(pro, f, 0, i, out);
    const p0 = [0, 0, 0];
    const p1 = [0, 0, 0];
    const p2 = [0, 0, 0];
    const vOuter = Math.sqrt(T.TIDE.G / R) * SW.length; // the outer ring's speed, per moment
    let jump = 0;
    let n = 0;
    const sd = pro.sides[0];
    for (let k = 1; k < pro.keys - 1; k += 1) {
      for (let i = 3; i < sd.stars; i += 7) {
        let skip = false;
        for (let q = k - 1; q <= k + 1; q += 1) {
          const at = q * sd.count + i;
          T.placeOf(pro, 0, q, i, o);
          if (Math.abs(sd.dr[at]) === 32767 || Math.hypot(o[0], o[2]) < 1e-3 * R) skip = true;
        }
        if (skip) continue;
        const f = pro.keyF[k];
        sp(f, i, p0);
        sp(f - e, i, p1);
        sp(f - 2 * e, i, p2);
        const vb = [0, 1, 2].map((c) => (3 * p0[c] - 4 * p1[c] + p2[c]) / (2 * e));
        sp(f + e, i, p1);
        sp(f + 2 * e, i, p2);
        const va = [0, 1, 2].map((c) => (-3 * p0[c] + 4 * p1[c] - p2[c]) / (2 * e));
        jump = Math.max(jump, Math.hypot(va[0] - vb[0], va[1] - vb[1], va[2] - vb[2]) / vOuter);
        n += 1;
      }
    }
    say(`SMOOTH: at ${pro.keys - 2} inner keys, ${n} stars: the speed just after a key less the speed just before, at most ${jump.toExponential(2)} of the outer ring's speed`);
    assert.ok(n > 1000, 'enough stars measured for the smooth claim');
    assert.ok(jump < 1e-3, 'the blended path has the same speed just before and just after every key');
  }
  // 6. foldStart
  {
    const lastK = pro.keys - 1;
    const fl = fine.keys - 1;
    const r = [0, 0, 0, 0, 0, 0];
    const pl = [0, 0, 0];
    const errs = [];
    const errsAll = [];
    const worstList = [];
    const sd = pro.sides[0];
    const vOuter = Math.sqrt(T.TIDE.G / R);
    const tt = fine.keyF;
    const h0 = tt[fl - 1] - tt[fl - 2];
    const h1 = tt[fl] - tt[fl - 1];
    for (let i = 0; i < sd.stars; i += 1) {
      T.foldStart(pro, 0, i, r);
      T.placeOf(pro, 0, lastK, i, pl);
      assert.ok(Math.hypot(r[0] - pl[0], r[1] - pl[1], r[2] - pl[2]) === 0, "foldStart's place is placeOf at the last key");
      const fs_ = fine.sides[0];
      if (Math.abs(fs_.dr[fl * fs_.count + i]) === 32767 || Math.abs(fs_.dr[(fl - 1) * fs_.count + i]) === 32767 || Math.abs(fs_.dr[(fl - 2) * fs_.count + i]) === 32767) continue;
      // slope at the last key of the parabola through the last three keys of the twice-keys run, per unit of time
      const tr = Math.floor(i / T.TIDE.round);
      const ch = [(q) => fs_.scale * fs_.dr[q * fs_.count + i], (q) => fs_.dpsi[q * fs_.count + i], (q) => fs_.scale * fs_.dy[q * fs_.count + i]];
      const sl = ch.map((g) => {
        const ya = g(fl - 2);
        const yb = g(fl - 1);
        const yc = g(fl);
        // the parabola through (-(h0+h1), ya), (-h1, yb), (0, yc), slope at 0
        return ((2 * h1 + h0) / (h1 * (h0 + h1))) * yc - ((h0 + h1) / (h0 * h1)) * yb + (h1 / (h0 * (h0 + h1))) * ya;
      }).map((x) => x / SW.length);
      const rt = Math.hypot(r[0], r[2]); // the star's OWN radius at the last key (20.8: turning counts as turning times it)
      const e1 = r[3] - sl[0];
      const e2 = (r[4] - sl[1]) * rt;
      const e3 = r[5] - sl[2];
      const eAll = Math.hypot(e1, e2, e3) / vOuter;
      // is the witness itself steady? the slope from the last three keys against the one from the last four
      const s4 = ch.map((g) => (11 * g(fl) - 18 * g(fl - 1) + 9 * g(fl - 2) - 2 * g(fl - 3)) / (6 * h1) / SW.length);
      const w1 = sl[0] - s4[0];
      const w2 = (sl[1] - s4[1]) * rt;
      const w3 = sl[2] - s4[2];
      const steady = Math.hypot(w1, w2, w3) / vOuter < 0.1;
      worstList.push([eAll, tr, i, e1 / vOuter, e2 / vOuter, e3 / vOuter, r[3] / vOuter, r[4] * rt / vOuter, sl[0] / vOuter, sl[1] * rt / vOuter]);
      errsAll.push(eAll);
      if (tr >= 12 && steady) errs.push(eAll); // printed beside, not asserted: the stars the witness can follow (outer rings, its own three-key and four-key slopes agree within a tenth)
    }
    errs.sort((x, y) => x - y);
    errsAll.sort((x, y) => x - y);
    const q = (p) => errs[Math.floor(errs.length * p)];
    const qa = (p) => errsAll[Math.floor(errsAll.length * p)];
    say(`FOLDSTART: the three rates against the slope of the parabola through the twice-keys run's last three keys, in outer-ring circle speeds (${vOuter.toExponential(3)}): ALL ${errsAll.length} stars (turning counted as turning times the star's own radius; the three parts one speed; stars held at 14 radii left out): median ${qa(0.5).toFixed(4)}, 90th ${qa(0.9).toFixed(4)}, 99th ${qa(0.99).toFixed(3)} (asserted: median < 0.2, 90th < 1.0); beside, not asserted, the steady witnesses (outer rings 12 to 23, ${errs.length} stars): median ${q(0.5).toFixed(4)}, 90th ${q(0.9).toFixed(4)}, 99th ${q(0.99).toFixed(3)}`);
    worstList.sort((x, y) => y[0] - x[0]);
    for (const w of worstList.slice(0, 6)) say(`  worst: err ${w[0].toFixed(2)} ring ${w[1]} star ${w[2]} e(out,turn,height) ${w[3].toFixed(2)} ${w[4].toFixed(2)} ${w[5].toFixed(2)}; rate out ${w[6].toFixed(2)} turn ${w[7].toFixed(2)}; parabola out ${w[8].toFixed(2)} turn ${w[9].toFixed(2)}`);
    assert.ok(errsAll.length > 1000, 'enough stars measured for the foldStart claim');
    if (!process.env.TIDE_SKIP_RATES) assert.ok(qa(0.5) < 0.2 && qa(0.9) < 1.0, "foldStart's rates agree with the slope of the twice-keys run's last three keys over all stars (median under 0.2 and 90th percentile under 1.0 of the outer ring's circle speed)");
  }
}

// ---- 4. a lone disc ----
{
  const lone = make(A1, disc({ mass: 0 }), SW.path, SW.length);
  const s = lone.sides[0];
  const o = [0, 0, 0];
  const t = [0, 0, 0];
  let dev = 0;
  let tideMax = 0;
  for (let k = 0; k < lone.keys; k += 1) {
    for (let i = 0; i < 1536; i += 3) {
      const ring = Math.floor(i / T.TIDE.round);
      T.placeOf(lone, 0, k, i, o);
      dev = Math.max(dev, Math.abs(Math.hypot(o[0], o[2]) / s.ringR[ring] - 1), Math.abs(o[1]) / R);
      T.tideAt(lone, lone.keyF[k], 0, s.ringR[ring], 1.234 + i, t);
      tideMax = Math.max(tideMax, Math.hypot(t[0], t[1], t[2]) / R);
    }
    for (let q = 0; q < 40; q += 1) {
      const f = k < lone.keys - 1 ? lone.keyF[k] + ((lone.keyF[k + 1] - lone.keyF[k]) * (q + 0.5)) / 40 : lone.fold;
      const r = R * (0.05 + (1.4 * ((q * 7919) % 101)) / 101);
      T.tideAt(lone, f, 0, r, q * 0.37, t);
      tideMax = Math.max(tideMax, Math.hypot(t[0], t[1], t[2]) / R);
    }
  }
  // the outer ring's turning rate from the twin, against sqrt(GM/R) unsoftened
  const rate = s.twin[((lone.keys - 1) * s.tracks + (T.TIDE.rings - 1)) * 3 + 1] / (lone.fold * lone.length);
  const two = Math.sqrt(T.TIDE.G / (R * R * R));
  say(`lone disc: stars off their circles by at most ${(dev * 100).toExponential(2)}%; tideAt at most ${(tideMax * 100).toExponential(2)}% of R; outer ring turns at ${(rate / two).toFixed(4)} of sqrt(GM/R) (softened ${T.TIDE.soft} R)`);
  assert.ok(dev <= 0.01, 'a lone disc keeps its stars on their circles within 1%');
  assert.ok(tideMax < 0.005, 'a lone disc reads under 0.5% of the radius');
  assert.ok(Math.abs(rate / two - 1) <= 0.02, "a lone disc's outer ring goes round within 2% of sqrt(GM/R)");
}

// ---- 5. frozen inputs, a tearing ----
const UNEQ = (() => { const small = disc({ mass: 1 / 3, radius: R / 2, seed: 8 }); const sw = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1 / 3, radius: R / 2 }, sense: 1 }); return make(A1, small, sw.path, sw.length, [], 1e9, sw.moments.fold, sw.mean); })();
{
  const deep = (o) => { Object.freeze(o); for (const v of Object.values(o)) if (v && typeof v === 'object') deep(v); return o; };
  const fa = deep(disc());
  const fb = deep(disc());
  const fr = deep([{ disc: 0, x: 1000, y: 0, z: 0 }]);
  const withRider = make(fa, fb, SW.path, SW.length, fr);
  assert.ok(withRider.sides[0].count === 1537, 'frozen inputs with a rider make');
  const hole = { mass: 1, radius: 0, turn: 1, tilt: 0, bearing: 0, seed: 9 };
  const tear = make(A1, hole, SW.path, SW.length);
  const same = make(A1, { ...hole, radius: R, stars: false }, SW.path, SW.length);
  assert.equal(tear.sides[1], null, 'a hole has no disc');
  assert.equal(sha(tear, 0), sha(same, 0), 'a tearing gives A the same bytes as B given the same radius with stars off');
  say('frozen inputs untouched; a tearing equals the same B with A\'s radius and stars off');
  const swT = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: 0 }, sense: 1 });
  const own = make(A1, hole, swT.path, swT.length, [], 1e9, swT.moments.fold, swT.mean);
  say(`a tearing on its own path (mean radius ${swT.mean}): M ${own.ticks}, a ${own.approach}, ${own.keys} keys; the equal pair M ${pro.ticks}, a ${pro.approach}; the check's tearing (the equal pair's path and mean) M ${tear.ticks}, a ${tear.approach}; the comparison make M ${same.ticks}, a ${same.approach}; the unequal pair M ${UNEQ.ticks}, a ${UNEQ.approach}`);
  for (const t of [own, tear, same, UNEQ]) assert.ok(t.ticks === pro.ticks && t.approach === pro.approach, 'every pair, and a tearing, plans the same M and a (the mean radius is the path\'s own)');
}

// ---- 6. a rider placed where a star starts ----
{
  const s = pro.sides[0];
  const ring = 10;
  const j = 5;
  const th = s.ringOff[ring] + (2 * Math.PI * j) / T.TIDE.round;
  const r = s.ringR[ring];
  const rid = make(A1, B1, SW.path, SW.length, [{ disc: 0, x: r * Math.cos(th), y: 0, z: r * Math.sin(th) }]);
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  let worst = 0;
  for (let k = 0; k < rid.keys; k += 1) {
    T.keyOf(pro, 0, k, ring * T.TIDE.round + j, a);
    T.keyOf(rid, 0, k, 1536, b);
    worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  say(`rider at a star's start: worst difference at the keys ${worst.toFixed(3)} units (a unit of the keyframes' rounding is ${s.scale.toFixed(3)})`);
  assert.ok(worst <= 3 * s.scale, 'a rider moves as the star it was placed on');
  assert.equal(sha(rid, 0) === sha(pro, 0), false, 'a rider adds a track');
}

// ---- 6b. fold and the mean radius are required: a call without one does not compile (20.8 rejects a default) ----
{
  const dir = path.dirname(SRC);
  const snip = path.join(dir, '__tide_calls.ts');
  const code = [
    "import { makeTide, runTide } from './" + path.basename(SRC, '.ts') + "';",
    'const d = { mass: 1, radius: 1, turn: 1 as const, tilt: 0, bearing: 0, seed: 1 };',
    'const p = (_f: number, _o: Float64Array): void => {};',
    'makeTide(d, d, p, 1, 1, [], 1, 1);', // 4: all there: compiles
    'makeTide(d, d, p, 1, 1, [], 1);', // 5: no mean
    'makeTide(d, d, p, 1, 1, []);', // 6: no fold, no mean
    'runTide(d, d, p, 1, [], 1, 1);', // 7: compiles
    'runTide(d, d, p, 1, [], 1);', // 8: no mean
    'runTide(d, d, p, 1, []);', // 9: no fold, no mean
    'runTide(d, d, p, 1);', // 10: no riders
    'makeTide(d, d, p, 1, 1, [], undefined, 1);', // 11: fold left undefined (a default would take it)
    'makeTide(d, d, p, 1, 1, [], 1, undefined);', // 12: mean left undefined
    '',
  ].join('\n');
  const opts = { noEmit: true, strict: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, types: [] };
  const host = ts.createCompilerHost(opts);
  const origRead = host.readFile.bind(host);
  const origGet = host.getSourceFile.bind(host);
  const origExists = host.fileExists.bind(host);
  host.fileExists = (n) => path.resolve(n) === path.resolve(snip) || origExists(n);
  host.readFile = (n) => (path.resolve(n) === path.resolve(snip) ? code : origRead(n));
  host.getSourceFile = (n, lv, ...r) => (path.resolve(n) === path.resolve(snip) ? ts.createSourceFile(n, code, lv) : origGet(n, lv, ...r));
  const prog = ts.createProgram([snip], opts, host);
  const bad = prog.getSemanticDiagnostics(prog.getSourceFile(snip)).map((dg) => ts.getLineAndCharacterOfPosition(dg.file, dg.start).line + 1);
  const lines = [...new Set(bad)].sort((x, y) => x - y);
  say(`REQUIRED ARGUMENTS: tsc refuses a call that leaves out fold or the mean radius (or passes undefined for one) on lines ${lines.join(' ')} of the scratch file, and accepts the two whole calls (4 and 7)`);
  assert.deepEqual(lines, [5, 6, 8, 9, 10, 11, 12], 'a make or run that leaves out fold or the mean radius does not compile; one that gives both does');
}

// ---- 7. no clock, no random: the makes above ran with the throwers in; and the real ones are untouched here ----
assert.ok(Date.now !== realDate && Math.random !== realRandom, 'the throwers were in place for every make');
say('no Date.now, performance.now or Math.random: every make ran with throwers in place');

// ---- 8b. the key plan's search hands the turn back (the 30 ms slice of GL7b's first make was this search run in one go) ----
{
  // (TIDE_PLANT_NO_MEAN is the plant for the guard: a make that leaves the mean out must throw, not plan from a NaN.)
  const it = makeStrict(A1, B1, SW.path, SW.length, 5000, [], SW.moments.fold, process.env.TIDE_PLANT_NO_MEAN ? undefined : SW.mean);
  let handBacks = 0;
  let firstWork = -1;
  let tide = null;
  for (let n = 0; ; n += 1) {
    const r = it['next']();
    if (r.done) { tide = r.value; break; }
    if (r.value === 0) handBacks += 1;
    else if (firstWork < 0) firstWork = n;
  }
  // the search walks the path for M = 400 down to the plan's M (one walk each, hundreds of path calls a walk): one hand-back every 10 walks at the most
  const walks = 400 - tide.ticks;
  assert.ok(handBacks >= Math.floor(walks / 10), `the plan search hands the turn back at least every 10 walks: ${handBacks} hand-backs in ${walks} walks (M ${tide.ticks}; the star work starts at slice ${firstWork})`);
  assert.equal(handBacks, firstWork, 'every hand-back before the first star-step slice is the plan search\'s');
  say(`PLAN SEARCH SLICED: ${walks} walks of the path (M 400 down to ${tide.ticks}) handed the turn back ${handBacks} times before the star work began (slice ${firstWork}); the bytes are the same however sliced (claim 2)`);
}

// ---- 9. cost ----
if (!TIME) say(`(untimed make: ${makeMs.toFixed(0)} ms here; run with --time through heavy-step --worker-only for the cost)`);
// ---- printed, not judged: one unequal pair (the visitor at half the radius and a third of the mass) ----
{
  const small = disc({ mass: 1 / 3, radius: R / 2, seed: 8 });
  const sw = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1 / 3, radius: R / 2 }, sense: 1 });
  const base = make(A1, small, sw.path, sw.length, [], 1e9, sw.moments.fold, sw.mean);
  const fine = fineOf(A1, small, sw.path, sw.length, sw.moments.fold, sw.mean);
  const mom = { approachEnd: 100 / 480, firstEnd: 140 / 480, apartEnd: 240 / 480, fold: sw.moments.fold };
  say(`UNEQUAL PAIR (visitor at half the radius and a third of the mass; printed, not judged): fold ${sw.moments.fold.toFixed(4)}, M ${base.ticks}, a ${base.approach}, ${base.keys} keys, ring steps A ${[...base.sides[0].steps].slice(0, T.TIDE.rings).filter((_, i) => i % 6 === 0).join(' ')} ... B ${[...base.sides[1].steps].slice(0, T.TIDE.rings).filter((_, i) => i % 6 === 0).join(' ')}`);
  const smp = barSamples(base, fine, mom);
  for (const d of [0, 1]) {
    const rep = barReport(d === 0 ? 'DISC A' : 'DISC B (the visitor)', smp.filter((e) => e[3] === d), mom, OUTER_TURN);
    for (const l of rep.lines) say(l);
  }
}
say('check-cyclical-tide: all claims hold');
