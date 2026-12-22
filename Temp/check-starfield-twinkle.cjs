/**
 * LIVING SKY's twinkle (starfieldplus/twinkle.ts: `twinkleOf(gasLight, starHash, time)` -> brightness multiplier), no browser:
 *   1. clear space: gas 0 (and below, and not a number) gives exactly 1, for every star at every time;
 *   2. the range: never under 0.5 nor over 1.5; at gas 1 the stars do swing wide (some reach 0.4 from 1);
 *   3. more gas, more twinkle: for each star and moment |m - 1| never falls as the gas rises; the root-mean-square swing over
 *      time rises step by step with the gas; gas past 1 is gas 1;
 *   4. each star its own phase: 10,000 stars (hashes 0..9999, a plain running index) at one moment give mostly different values
 *      and a wide spread; their time-series are not copies of one another (two stars' swings are not locked);
 *   5. smooth: between pictures 1/60 s apart the multiplier moves at most 0.08, at fixed gas 1 and while the gas rises or falls
 *      by 0.02 a picture, for 2,000 stars over 600 pictures (this limit is written here, not read from the module);
 *   6. the mean is 1: per star over 1,200 s, and over 10,000 stars at each of 20 moments, at gas 1 and 0.4;
 *   7. odd inputs: NaN / +-Infinity gas, time; hashes negative, fractional, NaN, huge: a finite number, 1 where there is no gas or
 *      no time; no NaN at gas 0 or at a gas of 1e-300;
 *   8. nothing allocated per call: no typed array built over 300,000 calls, and over 3,000,000 calls the heap grows by under 8 MB
 *      and the heap is cleaned up at most 8 times (the sampling itself makes a few; a per-call allocation makes dozens); the same input twice gives the same answer; no clock, no random in the source;
 *   9. speed: ns per call over 10,000 stars is printed; a very loose ceiling (2,000 ns) only catches something gone badly wrong.
 * TWINKLE_SRC names another source (Temp/starfield/mutate-twinkle.cjs's plants). Run: node Temp/check-starfield-twinkle.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = process.env.TWINKLE_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'twinkle.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
const { twinkleOf } = mod.exports;
assert.equal(typeof twinkleOf, 'function', 'twinkleOf is exported');

const bare = fs.readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare), 'twinkle.ts reads no clock and draws no random');

// Counts typed arrays built while on.
const TYPED = ['Float64Array', 'Float32Array', 'Int32Array', 'Uint8Array', 'Uint32Array', 'Int16Array'];
const originals = Object.fromEntries(TYPED.map((n) => [n, globalThis[n]]));
let built = 0;
for (const n of TYPED) {
  globalThis[n] = new Proxy(originals[n], {
    construct(target, args, newTarget) {
      built += 1;
      return Reflect.construct(target, args, newTarget === globalThis[n] ? target : newTarget);
    },
  });
}

const N = 10_000;
const fmt = (x) => x.toFixed(4);

// 1. Clear space.
{
  for (const gas of [0, -0, -1, -1e9, NaN, undefined, -Infinity]) {
    for (let h = 0; h < 300; h += 1) for (let t = 0; t < 40; t += 1.37) assert.equal(twinkleOf(gas, h, t), 1, `gas ${gas}: star ${h} at ${t} s must be exactly 1 (clear space does not twinkle)`);
  }
}

// 2. Range.
{
  let lo = Infinity;
  let hi = -Infinity;
  let widest = 0;
  for (let h = 0; h < 2000; h += 1) {
    for (let t = 0; t < 30; t += 0.173) {
      const m = twinkleOf(1, h, t);
      lo = Math.min(lo, m);
      hi = Math.max(hi, m);
      widest = Math.max(widest, Math.abs(m - 1));
    }
  }
  assert.ok(lo >= 0.5 - 1e-9 && hi <= 1.5 + 1e-9, `range stays inside 0.5..1.5 (got ${fmt(lo)}..${fmt(hi)})`);
  assert.ok(widest >= 0.4, `at gas 1 the stars swing wide (widest ${fmt(widest)})`);
}

// 3. More gas, more twinkle.
{
  const gases = [0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1];
  for (let h = 0; h < 400; h += 1) {
    for (let t = 0.3; t < 60; t += 2.9) {
      let prev = 0;
      for (const g of gases) {
        const swing = Math.abs(twinkleOf(g, h, t) - 1);
        assert.ok(swing >= prev - 1e-12, `star ${h} at ${t}: swing fell from ${fmt(prev)} to ${fmt(swing)} when gas rose to ${g}`);
        prev = swing;
      }
    }
  }
  const rms = (g) => {
    let s = 0;
    let n = 0;
    for (let h = 0; h < 200; h += 1) for (let t = 0; t < 120; t += 0.37) { const d = twinkleOf(g, h, t) - 1; s += d * d; n += 1; }
    return Math.sqrt(s / n);
  };
  let last = -1;
  for (const g of [0, 0.1, 0.25, 0.5, 0.75, 1]) {
    const r = rms(g);
    assert.ok(r > last, `rms swing rises with gas (gas ${g}: ${fmt(r)} after ${fmt(last)})`);
    last = r;
  }
  assert.ok(rms(1) > 0.2, `gas 1 twinkles well (rms ${fmt(rms(1))})`);
  for (let h = 0; h < 50; h += 1) assert.equal(twinkleOf(7, h, 3.3), twinkleOf(1, h, 3.3), 'gas past 1 is gas 1');
}

// 4. Each star its own phase.
{
  const at = (t, g) => { const a = new Array(N); for (let h = 0; h < N; h += 1) a[h] = twinkleOf(g, h, t); return a; };
  for (const t of [0, 1.234, 40]) {
    const vals = at(t, 1);
    const distinct = new Set(vals.map((v) => v.toFixed(5))).size;
    assert.ok(distinct > 0.9 * N, `at ${t} s the stars have mostly different values (${distinct} of ${N})`);
    const mean = vals.reduce((a, b) => a + b, 0) / N;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / N);
    assert.ok(sd > 0.15, `at ${t} s the stars are spread (sd ${fmt(sd)}), not in step`);
  }
  // Two stars' series are not copies: the correlation of many neighbouring pairs stays small on the whole.
  let worst = 0;
  let sumAbs = 0;
  const PAIRS = 100;
  for (let p = 0; p < PAIRS; p += 1) {
    const a = [];
    const b = [];
    for (let t = 0; t < 200; t += 0.05) { a.push(twinkleOf(1, p, t)); b.push(twinkleOf(1, p + 1, t)); }
    const ma = a.reduce((x, y) => x + y, 0) / a.length;
    const mb = b.reduce((x, y) => x + y, 0) / b.length;
    let sab = 0, saa = 0, sbb = 0;
    for (let i = 0; i < a.length; i += 1) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
    const c = Math.abs(sab / Math.sqrt(saa * sbb));
    worst = Math.max(worst, c);
    sumAbs += c;
  }
  assert.ok(sumAbs / PAIRS < 0.3, `neighbouring stars' swings are not locked together (mean |correlation| ${fmt(sumAbs / PAIRS)})`);
}

// 5. Smooth.
{
  const STEP = 0.08;
  const DT = 1 / 60;
  let big = 0;
  for (const mode of ['fixed', 'rising', 'falling']) {
    for (let h = 0; h < 2000; h += 1) {
      let g = mode === 'falling' ? 1 : mode === 'rising' ? 0.02 : 1;
      let prev = twinkleOf(g, h * 7919, 5);
      for (let f = 1; f <= 600; f += 1) {
        if (mode === 'rising') g = Math.min(1, g + 0.02 * (f % 50 === 0 ? -49 : 1)); // up 0.02 a picture, then back to the start
        if (mode === 'falling') g = Math.max(0.02, g - 0.02 * (f % 49 === 0 ? -48 : 1));
        const m = twinkleOf(g, h * 7919, 5 + f * DT);
        const d = Math.abs(m - prev);
        if (d > big) big = d;
        if (f % 50 !== 0 && f % 49 !== 0) assert.ok(d <= STEP + 1e-9, `${mode}: star ${h} jumped ${fmt(d)} between pictures ${f - 1} and ${f} (limit ${STEP})`);
        prev = m;
      }
    }
  }
  assert.ok(big > 0.005, `the stars do move between pictures (largest ${fmt(big)})`);
}

// 6. The mean is 1.
{
  for (const g of [1, 0.4]) {
    for (let h = 0; h < 100; h += 1) {
      let s = 0;
      let n = 0;
      for (let t = 0; t < 1200; t += 0.0137) { s += twinkleOf(g, h * 31 + 5, t); n += 1; }
      assert.ok(Math.abs(s / n - 1) < 0.003, `star ${h} at gas ${g}: mean over 1,200 s is ${fmt(s / n)}, not 1`);
    }
    let all = 0;
    for (let k = 0; k < 20; k += 1) {
      let s = 0;
      for (let h = 0; h < N; h += 1) s += twinkleOf(g, h, 3 + k * 4.123);
      all += s / N;
    }
    assert.ok(Math.abs(all / 20 - 1) < 0.006, `10,000 stars over 20 moments at gas ${g}: mean ${fmt(all / 20)}, not 1`);
  }
}

// 7. Odd inputs.
{
  for (const g of [NaN, Infinity, -Infinity]) assert.ok(Number.isFinite(twinkleOf(g, 1, 1)), `gas ${g} gives a finite number`);
  assert.equal(twinkleOf(NaN, 1, 1), 1, 'gas NaN is clear space');
  assert.equal(twinkleOf(-Infinity, 1, 1), 1, 'gas -Infinity is clear space');
  assert.ok(Math.abs(twinkleOf(Infinity, 1, 1) - twinkleOf(1, 1, 1)) < 1e-12, 'gas Infinity is gas 1');
  for (const t of [NaN, Infinity, -Infinity]) assert.equal(twinkleOf(0.7, 3, t), 1, `time ${t} gives 1`);
  for (const h of [-1, -123456789, 0.5, 2.5, NaN, Infinity, 2 ** 40, 2 ** 53]) {
    for (const g of [0, 1e-300, 1e-9, 0.5, 1]) for (const t of [0, 1, 123456.789]) assert.ok(Number.isFinite(twinkleOf(g, h, t)), `hash ${h}, gas ${g}, time ${t}: finite`);
  }
  for (const g of [0, 1e-300, 5e-324]) for (let h = 0; h < 50; h += 1) assert.ok(!Number.isNaN(twinkleOf(g, h, 2.2)), `gas ${g}: no NaN`);
  assert.ok(Math.abs(twinkleOf(1e-300, 4, 1.1) - 1) < 1e-12, 'a hair of gas is a hair of twinkle');
  assert.ok(twinkleOf(0.5, -5, 2) >= 0.5, 'a negative hash is a star like any other');
}

// 8. Nothing allocated per call; pure.
{
  for (let i = 0; i < 20_000; i += 1) twinkleOf(0.7, i, i * 0.01); // warm
  const before = built;
  for (let i = 0; i < 300_000; i += 1) twinkleOf(0.3 + (i % 7) * 0.1, i, i * 0.016);
  assert.equal(built - before, 0, `no typed array built over 300,000 calls (${built - before} built)`);
  if (typeof globalThis.gc === 'function') globalThis.gc();
  const h0 = process.memoryUsage().heapUsed;
  let sink = 0;
  let collections = 0;
  let last = process.memoryUsage().heapUsed;
  for (let i = 0; i < 3_000_000; i += 1) {
    sink += twinkleOf(0.3 + (i % 7) * 0.1, i, i * 0.016);
    if (i % 2000 === 0) {
      const now = process.memoryUsage().heapUsed;
      if (now < last - 262144) collections += 1; // the heap shrank: the collector ran
      last = now;
    }
  }
  const grown = (process.memoryUsage().heapUsed - h0) / 1048576;
  assert.ok(grown < 8, `the heap grew ${grown.toFixed(1)} MB over 3,000,000 calls (limit 8; sink ${sink > 0})`);
  assert.ok(collections <= 8, `the heap was cleaned up ${collections} times over 3,000,000 calls (a call that builds nothing makes none)`);
  for (let i = 0; i < 1000; i += 1) assert.ok(Object.is(twinkleOf(0.6, i, i * 0.3), twinkleOf(0.6, i, i * 0.3)), 'same input, same answer');
}

// 9. Speed.
{
  const hashes = new Uint32Array(N);
  for (let i = 0; i < N; i += 1) hashes[i] = (Math.imul(i, 2654435761) ^ 0x1234) >>> 0;
  let sink = 0;
  for (let w = 0; w < 30; w += 1) for (let i = 0; i < N; i += 1) sink += twinkleOf(0.8, hashes[i], w * 0.016);
  const reps = 200;
  const t0 = process.hrtime.bigint();
  for (let w = 0; w < reps; w += 1) for (let i = 0; i < N; i += 1) sink += twinkleOf(0.8, hashes[i], w * 0.016);
  const ns = Number(process.hrtime.bigint() - t0) / (reps * N);
  console.log(`speed: ${ns.toFixed(1)} ns per call over ${N} stars (${(ns * N / 1e6).toFixed(3)} ms a picture)${sink < 0 ? '' : ''}`);
  assert.ok(inTime(ns < 2000), `ns per call stays sane (${ns.toFixed(1)})`);
}

for (const n of TYPED) globalThis[n] = originals[n];
console.log('check-starfield-twinkle: OK');
