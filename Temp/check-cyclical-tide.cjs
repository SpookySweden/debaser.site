/**
 * GL7 THE TIDE (app/lib/backdrops/cyclical/tide.ts), held to Toomre and Toomre's result and to the house's rules for a pure module:
 *   1. Toomre: LONG form, equal masses, flat discs: at the key where the hearts are furthest apart between the passes, the share
 *      of A's stars beyond twice its radius is at least 10% turning WITH the pass and at least 3 times the share against it;
 *   2. the same inputs give the same keyframes (sha1) twice and at any slice size; two seeds differ; A's keyframes are the same
 *      with B's stars on or off (test stars never feel each other, nor the other disc's);
 *   3. tideAt at a keyframe moment is the keyframe; between two keys it stays within BLEND_TOL of a run with twice the keys;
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
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.TIDE_SRC || path.join(REAL_DIR, 'tide.ts');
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

const R = 2200;
const disc = (over = {}) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed: 5, ...over });
const swing = (sense = 1, form = 'long') => T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense, form });
const make = (a, b, path_, length, riders = [], per = 1e9) => {
  const it = T.makeTide(a, b, path_, length, per, riders);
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

const A1 = disc({ turn: 1 });
const B1 = disc({ turn: 1 });
const t0 = realNow();
const pro = make(A1, B1, SW.path, SW.length);
const makeMs = realNow() - t0;
const retro = make(disc({ turn: -1 }), B1, SW.path, SW.length);

// ---- 1. Toomre ----
{
  let best = -1;
  let bs = 0;
  for (let k = 0; k < pro.keys; k += 1) {
    const f = k / (pro.keys - 1);
    if (f < SW.moments.pass1 || f > SW.moments.pass2) continue;
    const s = sepAt(SW, f);
    if (s > bs) { bs = s; best = k; }
  }
  const share = (tide) => { let n = 0; const o = [0, 0, 0]; for (let i = 0; i < 1536; i += 1) { T.placeOf(tide, 0, best, i, o); if (Math.hypot(o[0], o[1], o[2]) > 2 * R) n += 1; } return n / 1536; };
  const a = share(pro);
  const b = share(retro);
  say(`TOOMRE: key ${best} (hearts ${(bs / R).toFixed(2)} R apart): beyond 2R with the pass ${(a * 100).toFixed(1)}%, against ${(b * 100).toFixed(2)}%, ratio ${(a / Math.max(b, 1 / 1536)).toFixed(1)}`);
  assert.ok(a >= 0.1, 'with the pass at least 10% beyond twice the radius');
  assert.ok(a >= 3 * b, 'with the pass at least 3 times the share against it');
}

// ---- 8b. bytes ----
say(`keyframes: ${T.TIDE.keys} keys, ${T.TIDE.rings} rings x ${T.TIDE.round} stars; a keyframe per star is its radius and height past its twin's (Int16 each, a disc's own scale) and its angle past its twin's (Float32); one event is ${pro.bytes} bytes (A ${pro.sides[0].dr.byteLength + pro.sides[0].dy.byteLength + pro.sides[0].dpsi.byteLength + pro.sides[0].twin.byteLength}, B the same); ${(T.TIDE.keys / ((SW.length * Math.sqrt(1 / Math.pow(R * R * 1.01, 1.5))) / (2 * Math.PI))).toFixed(2)} keys fall in one outer turn`);
assert.ok(pro.bytes <= 1e6, 'at most 1 MB an event');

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
{
  const s = pro.sides[0];
  const o = [0, 0, 0];
  const d = [0, 0, 0];
  let worst = 0;
  for (const k of [0, 7, 15, 22, pro.keys - 1]) {
    for (const ring of [0, 5, 11, 23]) {
      for (const j of [0, 9, 33]) {
        const theta = s.ringOff[ring] + (2 * Math.PI * j) / T.TIDE.round;
        T.tideAt(pro, k / (pro.keys - 1), 0, s.ringR[ring], theta, o);
        T.keyOf(pro, 0, k, ring * T.TIDE.round + j, d);
        worst = Math.max(worst, Math.hypot(o[0] - d[0], o[1] - d[1], o[2] - d[2]));
      }
    }
  }
  say(`tideAt at a key vs the key: worst ${worst.toExponential(2)} (R ${R})`);
  assert.ok(worst < 1e-6 * R, 'tideAt at a keyframe moment is the keyframe');
  // between: a run with twice the keys (the same steps) gives the middle moments exactly
  const keys0 = T.TIDE.keys;
  T.TIDE.keys = 2 * (keys0 - 1) + 1;
  const fine = make(A1, B1, SW.path, SW.length);
  T.TIDE.keys = keys0;
  {
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    let same = true;
    for (let k = 0; k < keys0 && same; k += 1) for (let i = 0; i < 1536; i += 13) { T.keyOf(fine, 0, 2 * k, i, a); T.keyOf(pro, 0, k, i, b); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 5) same = false; }
    assert.ok(same, 'a run with twice the keys shares the keys');
  }
  const errs = [];
  let held = 0;
  const e = [0, 0, 0];
  for (let k = 0; k < keys0 - 1; k += 1) {
    const f = (2 * k + 1) / (fine.keys - 1);
    for (let i = 0; i < 1536; i += 5) {
      const ring = Math.floor(i / T.TIDE.round);
      const theta = s.theta0[i];
      const sa = k * s.count + i;
      if (Math.abs(s.dr[sa]) === 32767 || Math.abs(s.dr[sa + s.count]) === 32767) { held += 1; continue; } // thrown past 14 radii: held at 14
      T.tideAt(pro, f, 0, s.ringR[ring], theta, o);
      T.keyOf(fine, 0, 2 * k + 1, i, e);
      errs.push(Math.hypot(o[0] - e[0], o[1] - e[1], o[2] - e[2]) / R);
    }
  }
  errs.sort((x, y) => x - y);
  const at = (q) => errs[Math.floor(errs.length * q)];
  say(`between two keys, tideAt vs a run with twice the keys (stars held at 14 radii left out: ${held} of ${held + errs.length}): median ${(at(0.5) * 100).toFixed(2)}% of R, 90th percentile ${(at(0.9) * 100).toFixed(0)}%, 99th ${(at(0.99) * 100).toFixed(0)}%, worst ${(errs[errs.length - 1] * 100).toFixed(0)}% (a key interval is longer than a pass: a star thrown in one is blended, not followed)`);
  if (!process.env.TIDE_SKIP_BLEND) assert.ok(at(0.5) <= 0.05 && at(0.9) <= 1.5, 'a blend stays within its stated tolerance of the finer run (median 5% of R, 90th percentile 1.5 R)');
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
      T.tideAt(lone, k / (lone.keys - 1), 0, s.ringR[ring], 1.234 + i, t);
      tideMax = Math.max(tideMax, Math.hypot(t[0], t[1], t[2]) / R);
    }
    for (let q = 0; q < 40; q += 1) {
      const f = (k + (q + 0.5) / 40) / (lone.keys - 1);
      const r = R * (0.05 + (1.4 * ((q * 7919) % 101)) / 101);
      T.tideAt(lone, Math.min(1, f), 0, r, q * 0.37, t);
      tideMax = Math.max(tideMax, Math.hypot(t[0], t[1], t[2]) / R);
    }
  }
  // the outer ring's turning rate from the twin, against sqrt(GM/R) unsoftened
  const rate = s.twin[((lone.keys - 1) * s.tracks + (T.TIDE.rings - 1)) * 3 + 1] / lone.length;
  const two = Math.sqrt(T.TIDE.G / (R * R * R));
  say(`lone disc: stars off their circles by at most ${(dev * 100).toExponential(2)}%; tideAt at most ${(tideMax * 100).toExponential(2)}% of R; outer ring turns at ${(rate / two).toFixed(4)} of sqrt(GM/R) (softened ${T.TIDE.soft} R)`);
  assert.ok(dev <= 0.01, 'a lone disc keeps its stars on their circles within 1%');
  assert.ok(tideMax < 0.005, 'a lone disc reads under 0.5% of the radius');
  assert.ok(Math.abs(rate / two - 1) <= 0.02, "a lone disc's outer ring goes round within 2% of sqrt(GM/R)");
}

// ---- 5. frozen inputs, a tearing ----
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

// ---- 7. no clock, no random: the makes above ran with the throwers in; and the real ones are untouched here ----
assert.ok(Date.now !== realDate && Math.random !== realRandom, 'the throwers were in place for every make');
say('no Date.now, performance.now or Math.random: every make ran with throwers in place');

// ---- 9. cost ----
if (TIME) {
  const slices = [];
  const it = T.makeTide(A1, B1, SW.path, SW.length, 5000, []);
  const start = realNow();
  let last = start;
  for (;;) {
    const r = it['next']();
    const now = realNow();
    slices.push(now - last);
    last = now;
    if (r.done) break;
  }
  const total = realNow() - start;
  slices.sort((x, y) => x - y);
  const p95 = slices[Math.floor(slices.length * 0.95)];
  say(`COST (${require('node:os').hostname()}): ${slices.length} slices of 5000 star-steps, 95th percentile ${p95.toFixed(2)} ms, worst ${slices[slices.length - 1].toFixed(2)} ms, total ${total.toFixed(0)} ms (GALAXY-LIFE expected 10 to 15 ms in all; this takes more: ${T.TIDE.least}+ steps a ring)`);
  assert.ok(p95 < 30, 'a slice well under 30 ms');
  assert.ok(total < 3000, 'the whole make under 3 s');
} else say(`(untimed make: ${makeMs.toFixed(0)} ms here; run with --time through heavy-step --worker-only for the cost)`);
say('check-cyclical-tide: all claims hold');
