/**
 * CYCLICAL OMEGA's galaxy recipe (app/lib/backdrops/cyclical/recipe.ts, "PORTABLE: RECIPE"), held from dots this check builds:
 *   1. deterministic: no Math.random in the code (comments stripped, then grepped; and called with Math.random made to throw);
 *   2. the same dot and cycle give the same recipe (frozen inputs, never mutated); a new cycle (same i) gives a new seed;
 *   3. seeds spread: no collisions over 100k dots (a run of i in one cycle, and one i over a run of cycles); chi-square of
 *      the low 8 bits over 100k mixed dots between 180 and 340 (255 degrees of freedom: mean 255, sd 22.6);
 *   4. mass maps to systems monotonically on average (ten log-mass bins between 0.3 and 40 each average more than the last);
 *   5. later phases give older galaxies (ten phase bins rise; phase 0 under 0.1, phase 1 over 0.9);
 *   6. 100k random and edge dots: systems <= 320, whole numbers, holes 0..24, age 0..1, seed a non-negative 32-bit integer
 *      (NaN mass is taken as the lightest, 0.3: a small galaxy, at most 40 systems);
 *   7. opts: defaults equal no opts; most is capped at 320; fewest/most are honoured; salt changes the seed.
 * The module is transpiled in memory. RECIPE_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-recipe.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = process.env.RECIPE_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'recipe.ts');
const text = fs.readFileSync(SRC, 'utf8');
const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const R = mod.exports;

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
const dot = (i, mass, cycle, phase) => ({ i, mass, cycle, phase });
const logMass = (u) => 0.3 * Math.pow(40 / 0.3, u);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

// 1. No Math.random: not in the code (comments stripped), and not called.
{
  const bare = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, removeComments: true } }).outputText;
  assert.ok(!/Math\s*\.\s*random|crypto|Date\s*\.\s*now|performance\s*\.\s*now/.test(bare), '1: no Math.random, crypto or clock in the code');
  assert.ok(!/\brequire\s*\(|\bimport\b/.test(bare), '1: imports nothing');
  const real = Math.random;
  Math.random = () => { throw new Error('Math.random called'); };
  try {
    R.galaxyRecipe(dot(5, 2, 3, 0.5));
  } finally {
    Math.random = real;
  }
}

// 2. Same dot, same recipe; a new cycle, a new seed; inputs untouched.
{
  const rand = rng(2);
  for (let k = 0; k < 20000; k += 1) {
    const d = Object.freeze(dot(Math.floor(rand() * 1e6), logMass(rand()), Math.floor(rand() * 1000), rand()));
    const o = Object.freeze({ fewest: 24, most: 320, salt: 0 });
    const a = R.galaxyRecipe(d);
    assert.deepEqual(R.galaxyRecipe({ ...d }), a, '2: the same dot gives the same recipe');
    assert.deepEqual(R.galaxyRecipe(d, o), a, '2: explicit defaults give the same recipe');
    assert.notEqual(R.galaxyRecipe({ ...d, cycle: d.cycle + 1 }).seed, a.seed, '2: a new cycle gives a new seed');
    assert.notEqual(R.galaxyRecipe({ ...d, i: d.i + 1 }).seed, a.seed, '2: a new dot gives a new seed');
    assert.deepEqual(d, dot(d.i, d.mass, d.cycle, d.phase), '2: input unchanged');
  }
  // Bits above 32 count too: a dot 2^32 on, or a cycle 2^32 on, is another galaxy.
  assert.notEqual(R.galaxyRecipe(dot(9, 1, 3, 0.5)).seed, R.galaxyRecipe(dot(9 + 2 ** 32, 1, 3, 0.5)).seed, '2: high bits of i count');
  assert.notEqual(R.galaxyRecipe(dot(9, 1, 3, 0.5)).seed, R.galaxyRecipe(dot(9, 1, 3 + 2 ** 32, 0.5)).seed, '2: high bits of cycle count');
  // The seed is the dot's and the cycle's alone (mass and phase don't move it): the galaxy of a dot is the same through a cycle.
  assert.equal(R.galaxyRecipe(dot(7, 0.5, 2, 0.1)).seed, R.galaxyRecipe(dot(7, 30, 2, 0.9)).seed, '2: seed ignores mass and phase');
}

// 3. Seeds spread.
{
  const seen = new Set();
  for (let i = 0; i < 100000; i += 1) seen.add(R.galaxyRecipe(dot(i, 1, 4, 0.5)).seed);
  assert.equal(seen.size, 100000, '3: 100k dots of one cycle: no seed twice');
  const byCycle = new Set();
  for (let c = 0; c < 100000; c += 1) byCycle.add(R.galaxyRecipe(dot(1234, 1, c, 0.5)).seed);
  assert.equal(byCycle.size, 100000, '3: one dot over 100k cycles: no seed twice');

  const rand = rng(3);
  const bins = new Array(256).fill(0);
  for (let k = 0; k < 100000; k += 1) bins[R.galaxyRecipe(dot(Math.floor(rand() * 2 ** 31), 1, Math.floor(rand() * 5000), 0.5)).seed & 255] += 1;
  const exp = 100000 / 256;
  const chi = bins.reduce((s, b) => s + ((b - exp) * (b - exp)) / exp, 0);
  console.log(`chi-square of the low 8 bits (255 df): ${chi.toFixed(1)}`);
  assert.ok(chi > 180 && chi < 340, `3: chi-square ${chi.toFixed(1)} outside 180..340`);
  // Sequential dots too: the low bits of the seed don't follow the low bits of i.
  const seq = new Array(256).fill(0);
  for (let i = 0; i < 100000; i += 1) seq[R.galaxyRecipe(dot(i, 1, 0, 0.5)).seed & 255] += 1;
  const chi2 = seq.reduce((s, b) => s + ((b - exp) * (b - exp)) / exp, 0);
  assert.ok(chi2 > 180 && chi2 < 340, `3: sequential chi-square ${chi2.toFixed(1)} outside 180..340`);
  // Sequential dots' seeds aren't sequential either: neighbours differ in about half their bits.
  let bits = 0;
  for (let i = 0; i < 20000; i += 1) {
    let x = (R.galaxyRecipe(dot(i, 1, 0, 0.5)).seed ^ R.galaxyRecipe(dot(i + 1, 1, 0, 0.5)).seed) >>> 0;
    while (x) { bits += x & 1; x >>>= 1; }
  }
  assert.ok(Math.abs(bits / 20000 - 16) < 0.5, `3: neighbouring seeds differ in ${(bits / 20000).toFixed(2)} bits on average (16 expected)`);
}

// 4. Mass -> systems (and holes), rising on average.
{
  const rand = rng(4);
  const sys = Array.from({ length: 10 }, () => []);
  const holes = Array.from({ length: 10 }, () => []);
  for (let k = 0; k < 100000; k += 1) {
    const u = rand();
    const r = R.galaxyRecipe(dot(k, logMass(u), k % 7, rand()));
    const b = Math.min(9, Math.floor(u * 10));
    sys[b].push(r.systems);
    holes[b].push(r.holes);
  }
  const ms = sys.map(mean);
  const mh = holes.map(mean);
  console.log(`mean systems by mass bin: ${ms.map((x) => x.toFixed(0)).join(' ')}`);
  console.log(`mean holes by mass bin: ${mh.map((x) => x.toFixed(1)).join(' ')}`);
  for (let b = 1; b < 10; b += 1) {
    assert.ok(ms[b] > ms[b - 1], `4: systems bin ${b} (${ms[b].toFixed(1)}) not above bin ${b - 1} (${ms[b - 1].toFixed(1)})`);
    assert.ok(mh[b] > mh[b - 1], `4: holes bin ${b} (${mh[b].toFixed(2)}) not above bin ${b - 1} (${mh[b - 1].toFixed(2)})`);
  }
  assert.ok(ms[9] - ms[0] > 150, `4: the heaviest dots have far more systems (${(ms[9] - ms[0]).toFixed(0)} more)`);
  assert.ok(R.galaxyRecipe(dot(1, 0.3, 0, 0.5)).systems < 80 && R.galaxyRecipe(dot(1, 40, 0, 0.5)).systems > 260, '4: the ends of the mass range');
}

// 5. Phase -> age, rising on average and at the ends.
{
  const rand = rng(5);
  const ages = Array.from({ length: 10 }, () => []);
  for (let k = 0; k < 100000; k += 1) {
    const p = rand();
    ages[Math.min(9, Math.floor(p * 10))].push(R.galaxyRecipe(dot(k, logMass(rand()), k % 9, p)).age);
  }
  const ma = ages.map(mean);
  console.log(`mean age by phase bin: ${ma.map((x) => x.toFixed(2)).join(' ')}`);
  for (let b = 1; b < 10; b += 1) assert.ok(ma[b] > ma[b - 1], `5: age bin ${b} (${ma[b].toFixed(3)}) not above bin ${b - 1}`);
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 5000; k += 1) {
    lo = Math.max(lo, R.galaxyRecipe(dot(k, 1, 0, 0)).age);
    hi = Math.min(hi, R.galaxyRecipe(dot(k, 1, 0, 1)).age);
  }
  assert.ok(lo < 0.1 + 1e-9, `5: phase 0 is young (the oldest is ${lo.toFixed(3)})`);
  assert.ok(hi > 0.9 - 1e-9, `5: phase 1 is spent (the youngest is ${hi.toFixed(3)})`);
}

// 6. Ranges, for random and edge dots.
{
  const edges = [0, -1, 1, 2 ** 31, 2 ** 32, 2 ** 32 + 1, 2 ** 53, Number.MAX_SAFE_INTEGER, 1e300, -1e300, 0.5, NaN, Infinity, -Infinity];
  const masses = [0, -5, 0.3, 40, 1e9, 1e300, Number.MIN_VALUE, NaN, Infinity, -Infinity];
  const phases = [0, 1, -3, 7, NaN, Infinity, -Infinity, 0.5];
  const all = [];
  for (const i of edges) for (const c of edges) for (const m of masses) for (const p of phases) all.push(dot(i, m, c, p));
  const rand = rng(6);
  for (let k = 0; k < 100000; k += 1) all.push(dot(Math.floor(rand() * 2 ** 40), logMass(rand() * 1.4 - 0.2), Math.floor(rand() * 2 ** 20), rand() * 1.2 - 0.1));
  let top = 0;
  for (const d of all) {
    const r = R.galaxyRecipe(Object.freeze({ ...d }));
    const tag = JSON.stringify(d);
    assert.ok(Number.isInteger(r.systems) && r.systems >= 1 && r.systems <= 320, `6: systems ${r.systems} for ${tag}`);
    assert.ok(Number.isInteger(r.holes) && r.holes >= 0 && r.holes <= 24, `6: holes ${r.holes} for ${tag}`);
    assert.ok(Number.isFinite(r.age) && r.age >= 0 && r.age <= 1, `6: age ${r.age} for ${tag}`);
    assert.ok(Number.isInteger(r.seed) && r.seed >= 0 && r.seed <= 0xffffffff, `6: seed ${r.seed} for ${tag}`);
    top = Math.max(top, r.systems);
  }
  assert.equal(top, 320, '6: the heaviest dot reaches the 320 cap, and no more');
  assert.equal(R.galaxyRecipe(dot(1, NaN, 0, 0.5)).systems, R.galaxyRecipe(dot(1, 0.3, 0, 0.5)).systems, '6: NaN mass gives what the lightest mass gives');
  assert.ok(R.galaxyRecipe(dot(1, NaN, 0, 0.5)).systems <= 40, '6: NaN mass gives a small galaxy');
  assert.equal(R.galaxyRecipe(dot(1, Infinity, 0, 0.5)).systems >= 300, true, '6: infinite mass gives the biggest');
  assert.equal(R.galaxyRecipe(dot(1, 1, 0, NaN)).age < 0.1, true, '6: NaN phase is young');
  console.log(`edge and random dots checked: ${all.length}`);
}

// 7. opts.
{
  const d = dot(11, 5, 2, 0.4);
  assert.deepEqual(R.galaxyRecipe(d, {}), R.galaxyRecipe(d), '7: empty opts are the defaults');
  assert.deepEqual(R.galaxyRecipe(d, { fewest: undefined, most: undefined, salt: undefined }), R.galaxyRecipe(d), '7: undefined opts are the defaults');
  const rand = rng(7);
  for (let k = 0; k < 5000; k += 1) {
    const x = dot(k, logMass(rand()), k % 5, rand());
    assert.ok(R.galaxyRecipe(x, { most: 5000 }).systems <= 320, '7: most never goes above 320');
    const r = R.galaxyRecipe(x, { fewest: 50, most: 100 });
    assert.ok(r.systems >= 50 && r.systems <= 100, `7: fewest/most honoured (${r.systems})`);
    assert.deepEqual([r.seed, r.holes, r.age], [R.galaxyRecipe(x, { salt: 0 }).seed, R.galaxyRecipe(x).holes, R.galaxyRecipe(x).age], '7: fewest/most change systems only');
  }
  assert.notEqual(R.galaxyRecipe(d, { salt: 1 }).seed, R.galaxyRecipe(d).seed, '7: salt changes the seed');
  assert.equal(R.galaxyRecipe(d, { salt: 1 }).seed, R.galaxyRecipe(d, { salt: 1 }).seed, '7: a salt is as repeatable as none');
}

console.log('check-cyclical-recipe: ok');
