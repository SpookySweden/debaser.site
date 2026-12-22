/**
 * CYCLICAL GAS DRAW (cyclical/gasdraw.ts: `gassinessOf(kind, seed, f)`, how gassy a galaxy is, 0..1, for its web dot from afar):
 *   1. agrees in rank with field.ts's mean gas over an INDEPENDENT sampled volume (random points, 6,000, not the module's
 *      golden-angle 1,200) for 50 galaxies (30 spirals, 10 dwarfs, 10 giants): Spearman >= 0.8 (the value is printed); and
 *      among the 30 spirals alone, >= 0.6 (printed);
 *   2. kinds ordered as LIVING-SKY.md's gas line says ("Times the kind (spiral 1, dwarf 1.2, giant 0.12)": a giant has the
 *      least, "a giant's gas never over 0.15"; "none in a giant or the bulge"): mean giant < mean spiral and < mean dwarf, and
 *      the giant's mean at most a third of the spiral's;
 *   3. along the galaxy's life: never rises with f; young > spent by at least 4x; smooth in f (no step over a named size: the
 *      stage turns 0.25, 0.6, 1.0; no jump above 0.005 per 0.001 of f anywhere, and across each turn);
 *   4. deterministic (the same on a second call, in reverse order, and for a fresh copy of the module);
 *   5. no NaN, always 0..1, whatever the kind, seed (0, negative, huge) or f (0, NaN, +-Infinity, negative, over 1);
 *   6. seeds differ (spirals' values spread by at least 0.02) and the kinds differ; inputs never changed (frozen args);
 *   7. cheap: warm, nanoseconds per call (printed; must stay under 2,000 ns on this machine); no random, no clock in the source.
 * Modules are transpiled in memory (no files written); relative imports resolve against the real source folder.
 * GASDRAW_SRC names another source to test (Temp/cyclical/mutate-gasdraw.cjs's plants). Run: node Temp/check-cyclical-gasdraw.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const GASDRAW = process.env.GASDRAW_SRC || path.join(REAL_DIR, 'gasdraw.ts');

function makeLoader() {
  const cache = new Map();
  const load = (file, dir) => {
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
  };
  return load;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(GASDRAW)), 'gasdraw reads no clock and draws no random');

const load = makeLoader();
const G = load(GASDRAW, REAL_DIR);
const FIELD = load(path.join(REAL_DIR, 'field.ts'), REAL_DIR);
const LAYOUT = load(path.join(REAL_DIR, 'layout.ts'), REAL_DIR);
const { gassinessOf } = G;
const { RADIUS } = LAYOUT;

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
const ranks = (xs) => {
  const idx = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j += 1;
    for (let k = i; k <= j; k += 1) r[idx[k][1]] = (i + j) / 2;
    i = j + 1;
  }
  return r;
};
const spearman = (a, b) => {
  const ra = ranks(a);
  const rb = ranks(b);
  const n = a.length;
  const ma = ra.reduce((s, v) => s + v, 0) / n;
  const mb = rb.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i += 1) {
    sab += (ra[i] - ma) * (rb[i] - mb);
    saa += (ra[i] - ma) ** 2;
    sbb += (rb[i] - mb) ** 2;
  }
  return sab / Math.sqrt(saa * sbb);
};

// The independent truth: field.ts's gas (young: the whole), the mean over random points through the volume (disc to 1.15 R, 300 up and down).
function truthMean(kind, seed) {
  const R = RADIUS[kind];
  const field = FIELD.fieldFor(kind, seed, R, 'young');
  const random = rng((seed * 2654435761) ^ 0x1234567);
  const out = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  let sum = 0;
  const N = 6000;
  for (let n = 0; n < N; n += 1) {
    const r = R * 1.15 * Math.sqrt(random());
    const th = random() * Math.PI * 2;
    sum += field.at(r * Math.cos(th), (random() * 2 - 1) * 300, r * Math.sin(th), out).gas;
  }
  return sum / N;
}

const GALAXIES = [];
for (let i = 0; i < 30; i += 1) GALAXIES.push(['spiral', 1000 + i * 7919]);
for (let i = 0; i < 10; i += 1) GALAXIES.push(['dwarf', 5000 + i * 104729]);
for (let i = 0; i < 10; i += 1) GALAXIES.push(['giant', 9000 + i * 1299709]);

// 1. rank agreement.
const truth = GALAXIES.map(([k, s]) => truthMean(k, s));
const mine = GALAXIES.map(([k, s]) => gassinessOf(k, s, 0));
const rho = spearman(mine, truth);
const rhoSpiral = spearman(mine.slice(0, 30), truth.slice(0, 30));
console.log(`1. Spearman over 50 galaxies (30 spiral, 10 dwarf, 10 giant): ${rho.toFixed(3)}; spirals alone: ${rhoSpiral.toFixed(3)}`);
assert.ok(rho >= 0.8, `rank agreement with the field's mean gas over 50 galaxies is ${rho.toFixed(3)}, under 0.8`);
assert.ok(rhoSpiral >= 0.6, `rank agreement among the 30 spirals is ${rhoSpiral.toFixed(3)}, under 0.6`);

// 2. kinds.
const meanOf = (kind, from, to) => mine.slice(from, to).reduce((s, v) => s + v, 0) / (to - from);
const mSpiral = meanOf('spiral', 0, 30);
const mDwarf = meanOf('dwarf', 30, 40);
const mGiant = meanOf('giant', 40, 50);
console.log(`2. mean gassiness at f 0: spiral ${mSpiral.toFixed(3)}, dwarf ${mDwarf.toFixed(3)}, giant ${mGiant.toFixed(3)}`);
assert.ok(mGiant < mSpiral && mGiant < mDwarf, 'a giant is the least gassy kind (LIVING-SKY.md: giant 0.12 of a spiral\'s gas)');
assert.ok(mGiant <= mSpiral / 3, `a giant's ${mGiant.toFixed(3)} is more than a third of a spiral's ${mSpiral.toFixed(3)}`);

// 3. along life.
for (const [kind, seed] of [GALAXIES[0], GALAXIES[3], GALAXIES[31], GALAXIES[45]]) {
  let prev = Infinity;
  let worst = 0;
  for (let i = 0; i <= 1000; i += 1) {
    const v = gassinessOf(kind, seed, i / 1000);
    assert.ok(v <= prev + 1e-12, `${kind} ${seed}: rises with f at ${i / 1000}`);
    if (i > 0) worst = Math.max(worst, Math.abs(prev - v));
    prev = v;
  }
  assert.ok(worst <= 0.005, `${kind} ${seed}: a step of ${worst} between f and f + 0.001`);
  for (const turn of [0.25, 0.6, 1]) {
    const a = gassinessOf(kind, seed, turn - 1e-6);
    const b = gassinessOf(kind, seed, turn + 1e-6);
    assert.ok(Math.abs(a - b) < 1e-4, `${kind} ${seed}: a jump over f ${turn}: ${a} to ${b}`);
  }
  const young = gassinessOf(kind, seed, 0);
  const spent = gassinessOf(kind, seed, 1);
  assert.ok(young > 0 && young >= spent * 4, `${kind} ${seed}: young ${young} not 4x spent ${spent}`);
}
console.log('3. never rises with f, no step over 0.005 per 0.001, none across 0.25 / 0.6 / 1; young >= 4x spent: ok');

// 4. deterministic.
const first = GALAXIES.map(([k, s]) => gassinessOf(k, s, 0.37));
const reversed = GALAXIES.slice().reverse().map(([k, s]) => gassinessOf(k, s, 0.37)).reverse();
assert.deepEqual(first, reversed, 'order of asking changes an answer');
const fresh = makeLoader()(GASDRAW, REAL_DIR);
assert.deepEqual(first, GALAXIES.map(([k, s]) => fresh.gassinessOf(k, s, 0.37)), 'a fresh copy of the module answers differently');
console.log('4. deterministic (second call, reverse order, fresh module): ok');

// 5. no NaN, 0..1.
const odd = [0, -0, NaN, Infinity, -Infinity, -1, 1.5, 1e9, 0.25, 0.6, 1, 1e-300];
for (const kind of ['spiral', 'dwarf', 'giant']) {
  for (const seed of [0, 1, -1, 7, 2 ** 31, 2 ** 32 - 1, 123456789]) {
    for (const f of odd) {
      const v = gassinessOf(kind, seed, f);
      assert.ok(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1, `${kind} ${seed} f=${f} gives ${v}`);
    }
  }
}
for (const [kind, seed] of GALAXIES.slice(0, 5)) {
  assert.equal(gassinessOf(kind, seed, NaN), gassinessOf(kind, seed, 0), `${kind} ${seed}: a NaN f is read as young (f 0)`);
  assert.equal(gassinessOf(kind, seed, Infinity), gassinessOf(kind, seed, 1), `${kind} ${seed}: an infinite f is read as spent (f 1)`);
  assert.equal(gassinessOf(kind, seed, -5), gassinessOf(kind, seed, 0), `${kind} ${seed}: a negative f is read as young`);
}
console.log('5. no NaN, always 0..1 over 3 kinds x 7 seeds x 12 odd f: ok');

// 6. variety, frozen inputs.
const spirals = mine.slice(0, 30);
assert.ok(Math.max(...spirals) - Math.min(...spirals) >= 0.02, 'seeds do not change a spiral\'s gassiness');
assert.ok(new Set(mine.map((v) => v.toFixed(4))).size >= 20, 'too many galaxies share one value');
Object.freeze(odd);
assert.ok(Number.isFinite(gassinessOf(Object.freeze('spiral'), 4242, odd[7])));
console.log(`6. spirals span ${Math.min(...spirals).toFixed(3)} .. ${Math.max(...spirals).toFixed(3)}; ${new Set(mine.map((v) => v.toFixed(4))).size} distinct values of 50: ok`);

// 7. cost.
// A short run first, so a version that samples the field on every call fails in a second, not after a million calls.
{
  const s0 = process.hrtime.bigint();
  for (let i = 0; i < 2000; i += 1) {
    const g = GALAXIES[i % 50];
    gassinessOf(g[0], g[1], (i % 1000) / 1000);
  }
  const quick = Number(process.hrtime.bigint() - s0) / 2000;
  assert.ok(inTime(quick < 20000), `${quick.toFixed(0)} ns per call over 2,000 warm calls is not cheap`);
}
const t0 = process.hrtime.bigint();
let sink = 0;
const N = 1_000_000;
for (let i = 0; i < N; i += 1) {
  const g = GALAXIES[i % 50];
  sink += gassinessOf(g[0], g[1], (i % 1000) / 1000);
}
const ns = Number(process.hrtime.bigint() - t0) / N;
const c0 = process.hrtime.bigint();
for (let i = 0; i < 5; i += 1) gassinessOf('spiral', 777000 + i, 0);
const coldMs = Number(process.hrtime.bigint() - c0) / 5e6;
console.log(`7. ${ns.toFixed(0)} ns per warm call (1,000,000 calls over 50 galaxies; sink ${sink.toFixed(1)}); first call of a new spiral ${coldMs.toFixed(2)} ms`);
assert.ok(inTime(ns < 2000), `${ns.toFixed(0)} ns per call is not cheap`);
console.log('check-cyclical-gasdraw: all green');
