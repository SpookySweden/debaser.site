/**
 * CYCLICAL GL6 WORDS (app/lib/backdrops/cyclical/width-words.ts), no browser. Held:
 *   1. the claims: 61 billion light-years at f 0.25, 79 at 0.37, 93 at 0.6 (rounded to the billion), 31 at POINT B (f 0.85);
 *   2. the width in LY is widthAt (cosmology.ts) times 31e9, read at 400+ points (not the comoving value);
 *   3. the words: THE SPREAD / SPREADING OUT / AT ITS WIDEST (0.58 to 0.62) / DRAWING IN / POINT B / THE SHRINK, and they
 *      change only at f 0.08, 0.58, just past 0.62, 0.85, 0.92 (swept over 0..1 in steps of 0.0005, every change listed);
 *   4. no NaN or Infinity anywhere in 0..1 (ends, and odd inputs NaN, +-Infinity, out of range, are harmless), in the line too;
 *   5. width monotone up to f 0.6 and down after it (in LY, over the sweep);
 *   6. the line carries the word and the number where there is a size to give (`measuresAt`: to f 0.92) and is `WIDTH —` elsewhere, never "NaN"/"undefined"; the input is not touched; no clock and no random.
 * WIDTHWORDS_SRC names another source to test (Temp/cyclical/mutate-width-words.cjs's plants).
 * Modules are transpiled in memory. Run: node Temp/check-cyclical-width-words.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.WIDTHWORDS_SRC || path.join(REAL_DIR, 'width-words.ts');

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
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(SRC)), 'reads no clock and draws no random');

// The module is loaded from SRC; its relative imports resolve against the real folder (a plant's copy sits elsewhere).
const W = load(SRC, REAL_DIR);
const C = load(path.join(REAL_DIR, 'cosmology.ts'), REAL_DIR);
const POINT_B_LY = 31e9;

const bil = (f) => W.widthLy(f) / 1e9;
// 1. The claims.
assert.equal(Math.round(bil(0.25)), 61, 'f 0.25 is 61 billion');
assert.equal(Math.round(bil(0.37)), 79, 'f 0.37 is 79 billion');
assert.equal(Math.round(bil(0.6)), 93, 'f 0.6 is 93 billion');
assert.equal(Math.round(bil(0.85)), 31, 'POINT B is 31 billion');
assert.equal(Math.round(bil(0.9)), 31, 'held to the shrink');
assert.ok(W.widthLine(0.25).includes('61 BILLION'), `line at 0.25 says 61 BILLION: ${W.widthLine(0.25)}`);
assert.ok(W.widthLine(0.37).includes('79 BILLION'), `line at 0.37: ${W.widthLine(0.37)}`);
assert.ok(W.widthLine(0.6).includes('93 BILLION'), `line at 0.6: ${W.widthLine(0.6)}`);
assert.ok(W.widthLine(0.85).includes('31 BILLION'), `line at 0.85: ${W.widthLine(0.85)}`);

// 2. LY is widthAt times 31e9 everywhere; 3/4/5 over a sweep.
const STEP = 0.0005;
const N = Math.round(1 / STEP);
const changes = [];
let prevWord = null;
let prevLy = null;
for (let k = 0; k <= N; k += 1) {
  const f = k * STEP;
  const ly = W.widthLy(f);
  assert.ok(Number.isFinite(ly) && ly > 0, `width finite and positive at f ${f}: ${ly}`);
  if (f >= 0.004) assert.ok(Math.abs(ly - POINT_B_LY * C.widthAt(f)) <= 1e-6 * ly, `LY is 31e9 x widthAt at f ${f}: ${ly}`);
  else assert.ok(ly < POINT_B_LY * C.widthAt(f), `racing up to it through the flight out (f ${f}: ${ly})`);
  const word = W.widthWord(f);
  assert.ok(typeof word === 'string' && word.length > 0, `a word at f ${f}`);
  const line = W.widthLine(f);
  assert.ok(typeof line === 'string' && !/NaN|undefined|Infinity/.test(line) && (f < 0.92 - 1e-9 ? line.includes(word) : line === 'WIDTH —'), `line at f ${f}: ${line}`);
  if (word !== prevWord) changes.push([f, word]);
  prevWord = word;
  // 5. monotone: up to 0.6, down after (never the wrong way, to rounding).
  if (prevLy !== null) {
    if (f <= 0.6 + 1e-9) assert.ok(ly >= prevLy - 1e-3, `width rises to 0.6: f ${f} ${prevLy} -> ${ly}`);
    else assert.ok(ly <= prevLy + 1e-3, `width falls after 0.6: f ${f} ${prevLy} -> ${ly}`);
  }
  prevLy = ly;
}
// 3. The words, and where they change.
const expectChanges = [
  [0, 'THE SPREAD'],
  [0.08, 'SPREADING OUT'],
  [0.58, 'AT ITS WIDEST'],
  [0.6205, 'DRAWING IN'], // first sweep point past 0.62 (0.62 itself is inside the +-0.02)
  [0.85, 'POINT B'],
  [0.92, 'THE SHRINK'],
];
assert.equal(changes.length, expectChanges.length, `words change ${expectChanges.length - 1} times, saw ${JSON.stringify(changes)}`);
changes.forEach(([f, w], k) => {
  assert.equal(w, expectChanges[k][1], `word ${k}`);
  assert.ok(Math.abs(f - expectChanges[k][0]) < 0.0006, `${w} begins at ${expectChanges[k][0]}, began at ${f}`);
});
// Exact edges, with the floating point's last step on each side of a change.
const below = (x) => x - 1e-9;
assert.equal(W.widthWord(below(0.08)), 'THE SPREAD');
assert.equal(W.widthWord(0.08), 'SPREADING OUT');
assert.equal(W.widthWord(below(0.58)), 'SPREADING OUT');
assert.equal(W.widthWord(0.58), 'AT ITS WIDEST');
assert.equal(W.widthWord(0.6), 'AT ITS WIDEST');
assert.equal(W.widthWord(0.62), 'AT ITS WIDEST');
assert.equal(W.widthWord(0.62 + 1e-9), 'DRAWING IN');
assert.equal(W.widthWord(below(0.85)), 'DRAWING IN');
assert.equal(W.widthWord(0.85), 'POINT B');
assert.equal(W.widthWord(below(0.92)), 'POINT B');
assert.equal(W.widthWord(0.92), 'THE SHRINK');
assert.equal(W.widthWord(1), 'THE SHRINK');

// 4. Ends and odd inputs: never NaN.
for (const f of [0, 1, -0.5, 1.5, NaN, Infinity, -Infinity]) {
  const ly = W.widthLy(f);
  assert.ok(Number.isFinite(ly) && ly > 0, `width finite at odd input ${f}: ${ly}`);
  const line = W.widthLine(f);
  assert.ok(!/NaN|undefined|Infinity/.test(line), `line clean at ${f}: ${line}`);
  assert.ok(typeof W.widthWord(f) === 'string');
}
// A share that is not a number reads as the start of the cycle (not as whatever the comparisons fall through to).
assert.equal(W.widthWord(NaN), 'THE SPREAD');
assert.equal(W.widthLy(NaN), W.widthLy(0));
assert.equal(W.widthWord(-Infinity), 'THE SPREAD');
assert.equal(W.widthWord(Infinity), 'THE SPREAD'); // not finite: the start
assert.equal(W.widthWord(1.5), 'THE SHRINK'); // out of range: clamped
assert.equal(W.widthLy(0), 1, 'f 0 is one light-year');
assert.ok(Math.abs(W.widthLy(0.004 - 1e-12) / W.widthLy(0.004) - 1) < 1e-6 && Math.abs(bil(0.004) - 1.977) < 0.001, `the race ends, with no step, near 1/16 of POINT B (${bil(0.004)})`);
assert.deepEqual([1, 12, 4_321, 26_400, 3.96e6, 61.4e6, 3.1e9, 93e9].map(W.widthFigure), ['1', '12', '4,300', '26,000', '4.0 MILLION', '61 MILLION', '3.1 BILLION', '93 BILLION'], 'the figures');
assert.ok(Math.abs(bil(1) - 31 / 16) < 0.01, `f 1 is 1/16 of POINT B: ${bil(1)}`);

// 6. Widest really is at 0.6 (not 0.5) and nowhere wider.
let widest = 0;
let widestAt = 0;
for (let k = 0; k <= N; k += 1) if (W.widthLy(k * STEP) > widest) { widest = W.widthLy(k * STEP); widestAt = k * STEP; }
assert.ok(Math.abs(widestAt - 0.6) < 0.0006, `widest at 0.6, found ${widestAt}`);
assert.ok(bil(0.5) < bil(0.6) - 1, 'f 0.5 is not the widest');

console.log(`ok: claims 61/79/93/31 billion, words change at ${changes.map((c) => c[0]).join(', ')}, no NaN over ${N + 1} points, monotone, widest at ${widestAt}`);
