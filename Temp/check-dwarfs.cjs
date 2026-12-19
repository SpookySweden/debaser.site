/**
 * UV1b DWARFS, TWO WAYS (cyclical/dwarfs.ts). Pure, transpiled in memory (DWARFS_SRC names a planted copy). Run: node Temp/check-dwarfs.cjs. Held:
 *   1. SAME FOR TWO VISITORS: the same dot at the same moment gives the same ink, called in any order, twice;
 *   2. A SPENT DWARF NEVER SPARKLES: below `spentBelow` the ink is one steady value over a whole hour of moments;
 *   3. REDUCED MOTION IS STEADY: `calm` gives one value for a burning dwarf over an hour;
 *   4. IT DOES SPARKLE: a burning dwarf is lit (blue goes up) at some moments and at rest at others, and the share of lit
 *      moments rises with the burn;
 *   5. CALM: the field never flickers as a whole: across 2000 dwarfs the lit share at one moment stays near the chance,
 *      and one dwarf's light moves by at most a small step in 100 ms;
 *   6. VOIDS ARE FAINTER: a void dwarf's brightest is under a knot dwarf's; a non-dwarf (class 0) is returned untouched;
 *   7. COST: 1,000,000 ink calls well under a second.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const pixel = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const engine = {
  pixel,
  mix(from, to, part) {
    const t = Math.min(1, Math.max(0, part));
    const c = (s) => Math.round(((from >>> s) & 255) + ((((to >>> s) & 255) - ((from >>> s) & 255)) * t));
    return pixel(c(0), c(8), c(16));
  },
  shade(colour, by) {
    const l = (v) => Math.min(255, Math.max(0, Math.round(v * by)));
    return pixel(l(colour & 255), l((colour >>> 8) & 255), l((colour >>> 16) & 255));
  },
};
function hash(...parts) {
  let h = 0x811c9dc5;
  for (const part of parts) {
    h = Math.imul(h ^ (part | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return h >>> 0;
}
const src = process.env.DWARFS_SRC || path.join(DIR, 'dwarfs.ts');
const js = ts.transpileModule(fs.readFileSync(src, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec === '../engine' ? engine : spec === './rails' ? { hash } : spec === './places' ? { patchIndexOf: () => 0, placesOf: () => ({}) } : {}));
const D = mod.exports;
const ink = pixel(230, 150, 90);
const HOUR = 3600 * 1000;
const at = (klass, dot, pot, burn, t, calm = false) => D.dwarfInk(ink, klass, dot, pot, burn, t, calm);
const blue = (c) => (c >>> 16) & 255;

// 1
for (let t = 0; t < HOUR; t += 97311) assert.equal(at(2, 5, 0.8, 0.7, t), at(2, 5, 0.8, 0.7, t), 'same moment, same ink');
const a = [];
for (let t = 0; t < HOUR; t += 50000) a.push(at(2, 9, 0.8, 0.7, t));
const b = [];
for (let k = a.length - 1; k >= 0; k -= 1) b[k] = at(2, 9, 0.8, 0.7, k * 50000);
assert.deepEqual(a, b, 'order does not matter');
// 2
const spent = new Set();
for (let t = 0; t < HOUR; t += 1000) spent.add(at(2, 3, 0.1, 0.9, t));
assert.equal(spent.size, 1, 'a spent dwarf is steady');
assert.notEqual([...spent][0], ink, 'and dimmed');
// 3
const still = new Set();
for (let t = 0; t < HOUR; t += 1000) still.add(at(2, 3, 0.8, 0.9, t, true));
assert.equal(still.size, 1, 'calm is steady');
// 4
const share = (burn) => {
  let lit = 0;
  let n = 0;
  for (let dot = 0; dot < 200; dot += 1) for (let t = 0; t < 300000; t += 7000) { n += 1; if (blue(at(2, dot, 0.8, burn, t)) > blue(ink) * 0.9) lit += 1; }
  return lit / n;
};
const low = share(0.1);
const high = share(0.95);
assert.ok(high > low + 0.15 && high > 0.3 && low < 0.45, `lit share rises with burn: ${low.toFixed(2)} -> ${high.toFixed(2)}`);
// 5
let lit = 0;
for (let dot = 0; dot < 2000; dot += 1) if (blue(at(2, dot, 0.8, 0.5, 123456)) > blue(ink) * 0.9) lit += 1;
const frac = lit / 2000;
assert.ok(frac > 0.1 && frac < 0.6, `field not all on or off: ${frac}`);
let jump = 0;
for (let dot = 0; dot < 500; dot += 1) for (let t = 0; t < 60000; t += 100) jump = Math.max(jump, Math.abs(D.litAt(dot, 0.6, t) - D.litAt(dot, 0.6, t + 100)));
assert.ok(jump < 0.2, `no flicker: biggest step in 100 ms ${jump.toFixed(3)}`);
// 6
let vmax = 0;
let kmax = 0;
for (let t = 0; t < 600000; t += 500) { vmax = Math.max(vmax, blue(at(1, 4, 0.8, 1, t))); kmax = Math.max(kmax, blue(at(2, 4, 0.8, 1, t))); }
assert.ok(vmax < kmax, `void fainter ${vmax} < ${kmax}`);
assert.equal(at(0, 4, 0.8, 1, 777), ink, 'not a dwarf: untouched');
// 7
const t0 = process.hrtime.bigint();
let sink = 0;
for (let n = 0; n < 1000000; n += 1) sink ^= at(2, n & 4095, 0.8, 0.6, n * 37);
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
assert.ok(ms < 1000, `cost ${ms.toFixed(0)} ms for a million`);
console.log(`check-dwarfs: ok (lit share ${low.toFixed(2)} -> ${high.toFixed(2)}, field ${frac.toFixed(2)}, 100ms step ${jump.toFixed(3)}, ${ms.toFixed(0)} ms per million, ${sink & 1})`);
