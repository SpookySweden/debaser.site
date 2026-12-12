// check-cyclical-far-end (GRAND part 4 (a), OMEGA-STRUCTURE GRAND.md: "the galaxy's far end ... follows by itself
// (`portraitOf` reads the deepest zoom, not 48): 64 cells: the galaxy from its far end is a third of the screen's height").
// Held, from the code itself (loaded fresh, no browser):
//   1. the web's deepest zoom is 160;
//   2. at it, a spiral's and a giant's drawn oval is about 64 cells long in its long half (56 to 72), a dwarf's about 26 (22 to 30);
//   3. a galaxy's portrait (what OMEGA's far end is sized by) has the same long half as the oval the web draws, for every kind,
//      so the hand-over from the web to the galaxy is the same size on both sides.
// Plant: Temp/cyclical/far-end-plant.cjs (portraitOf's oval left at 48).
const path = require('node:path');
const assert = require('node:assert/strict');
const { loadTs } = require('./cyclical/ts-load.cjs');

const ROOT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const S = loadTs(path.join(ROOT, 'cyclical', 'sim.ts'));
const ST = loadTs(path.join(ROOT, 'cyclical', 'structure.ts'));

let claims = 0;
const ok = (yes, words) => {
  claims += 1;
  assert.ok(yes, words);
  console.log(`ok - ${words}`);
};

ok(S.ZOOM.most === 160, `1. the web's deepest zoom is 160 (${S.ZOOM.most})`);
const KINDS = { dwarf: [22, 30], spiral: [56, 72], giant: [56, 72] };
for (const [kind, [lo, hi]] of Object.entries(KINDS)) {
  const oval = ST.ovalOf(kind);
  const long = S.smudgeRadius(S.ZOOM.most, ['dwarf', 'spiral', 'giant'].indexOf(kind)) * (kind === 'spiral' ? S.longOf(S.ZOOM.most) : 1);
  ok(oval.cells >= lo && oval.cells <= hi, `2. a ${kind}'s oval at the deepest zoom is ${oval.cells.toFixed(1)} cells in its long half (${lo} to ${hi})`);
  const portrait = ST.portraitOf(kind, 12345, 1, 0.05);
  ok(Math.abs(portrait.endCells - long) < 0.01, `3. a ${kind}'s portrait ends at the size the web draws it (${portrait.endCells.toFixed(1)} and ${long.toFixed(1)} cells)`);
}
console.log(`check-cyclical-far-end: OK (${claims} claims: the deepest zoom 160; spiral and giant ovals 56 to 72 cells, a dwarf's 22 to 30; every portrait ends where the web's oval does)`);
