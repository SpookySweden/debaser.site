/**
 * CYCLICAL OMEGA's cast (places.ts `castOf`, OMEGA GRAND part 9). Held:
 *   1. the same patch, the same cast; every `at` 0 to 1; widths spiral 0.35, dwarf 0.2, giant 0.25; HOME the whole wheel (1);
 *   2. two galaxies 2% of the cosmos apart have casts within 0.2 (nine in ten pairs, 0.3 for all), and two half the cosmos
 *      apart differ by more than 0.2 as often as not (at least 40%);
 *   3. the province field is not one colour: over the patches the casts spread across at least 0.7 of the wheel;
 *   4. giants sit nearer gold than spirals do, on average.
 * PLACES_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-cast.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const load = (file, extra) => {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, extra ?? require);
  return mod.exports;
};
const dir = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const R = load(path.join(dir, 'rails.ts'), (n) => (n.startsWith('.') ? {} : require(n)));
const HOME = load(path.join(dir, 'home-switch.ts')); // (HOME's one switch, 2026-12-22, as shipped: no cast reads it)
const TRUE_MAP = load(path.join(dir, 'true-map.ts')); // (THE TRUE MAP, as shipped: off, and no cast reads it)
const P = load(process.env.PLACES_SRC || path.join(dir, 'places.ts'), (n) => (n === './rails' ? R : n === './home-switch' ? HOME : n === './true-map' ? TRUE_MAP : require(n)));

const [cols, rows] = P.PATCHES_HIGH;
const idx = (c, r) => r * cols + c;
const gap = (a, b) => {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
};

// 1
for (const kind of ['dwarf', 'spiral', 'giant']) {
  for (let p = 0; p < cols * rows; p += 97) {
    const a = P.castOf(kind, p);
    assert.deepEqual(a, P.castOf(kind, p), 'same patch, same cast');
    assert.ok(a.at >= 0 && a.at < 1, `at in range (${a.at})`);
    assert.equal(a.wide, { dwarf: 0.2, spiral: 0.35, giant: 0.25 }[kind], `${kind}'s width`);
  }
}
assert.equal(P.castOf('spiral', 5, true).wide, 1, 'HOME spans the whole wheel');

// 2
let near = 0, nearWorst = 0, far = 0, farBig = 0, pairs = 0;
for (let r = 0; r < rows; r += 3) {
  for (let c = 0; c < cols; c += 2) {
    const a = P.castOf('spiral', idx(c, r)).at;
    const b = P.castOf('spiral', idx((c + Math.round(cols * 0.02)) % cols, r)).at; // 2% of the width
    const f = P.castOf('spiral', idx((c + cols / 2) % cols, r)).at; // half the cosmos
    pairs += 1;
    nearWorst = Math.max(nearWorst, gap(a, b));
    if (gap(a, b) <= 0.2) near += 1;
    far += 1;
    if (gap(a, f) > 0.2) farBig += 1;
  }
}
assert.ok(near / pairs >= 0.9, `2% apart within 0.2 in nine of ten (${near}/${pairs})`);
assert.ok(nearWorst <= 0.3, `2% apart within 0.3 always (worst ${nearWorst.toFixed(3)})`);
assert.ok(farBig / far >= 0.4, `half the cosmos apart differ by over 0.2 as often as not (${farBig}/${far})`);

// 3
const ats = [];
for (let p = 0; p < cols * rows; p += 7) ats.push(P.castOf('spiral', p).at);
ats.sort((x, y) => x - y);
let widest = 1 - (ats[ats.length - 1] - ats[0]);
for (let i = 1; i < ats.length; i += 1) widest = Math.max(widest, ats[i] - ats[i - 1]);
assert.ok(1 - widest >= 0.7, `casts spread over the wheel (${(1 - widest).toFixed(2)})`);

// 4
const mean = (kind) => {
  let s = 0, n = 0;
  for (let p = 0; p < cols * rows; p += 11) { s += gap(P.castOf(kind, p).at, P.CAST_GOLD); n += 1; }
  return s / n;
};
assert.ok(mean('giant') < mean('spiral') - 0.03, `giants nearer gold (${mean('giant').toFixed(3)} vs ${mean('spiral').toFixed(3)})`);
console.log('cast: ok', { near: `${near}/${pairs}`, far: `${farBig}/${far}` });
