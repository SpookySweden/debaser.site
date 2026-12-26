/**
 * GALAXY MEANING M3's hook-up (structure.ts buildSteps calls sortSystems between the universe's systems and the layout). Run:
 * node Temp/check-omega-sorts-hookup.cjs after
 *   npx tsc app/lib/backdrops/cyclical/structure.ts --outDir Temp/sorts-hookup-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * (SORTS_HOOKUP_OUT names a planted compile: Temp/OMEGA-ISLANDS/mutate-sorts-hookup.cjs). Held, building real galaxies (spirals 1 to 6,
 * giants 1 to 3, dwarfs 1 to 3) and HOME:
 *   1. a galaxy built comes back sorted: its systems carry `sort`, a spiral's or giant's court chief (place 0) is an ANCHOR, and some systems are re-made
 *      (`made` set to how many planets the universe made; a kept planet carries `made` too);
 *   2. most suns are poor: of the dealt systems (not odd places, not anchors) at least 55% are dim, barren or giants-only;
 *   3. a swapped system carries `from` (its place as made) and an unswapped one does not; some are swapped;
 *   4. HOME is not sorted: no `sort`, `made` or `from` on any of its systems, and it is the same twice;
 *   5. the same galaxy built twice is the same (sorts and places).
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = require('./cyclical/out-dir.cjs').outDir(process.env.SORTS_HOOKUP_OUT || path.join(__dirname, 'sorts-hookup-out'));
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const facts = [];
const ODD = [0, 3, 7, 14, 29];
const build = (spec, seed) => ST.finishBuild(ST.buildSteps(seed, spec));

let anchors0 = 0;
let remade = 0;
let keptMade = 0;
let swapped = 0;
let dealt = 0;
let poor = 0;
let total = 0;
const jobs = [];
for (let s = 1; s <= 6; s += 1) jobs.push(['spiral', s]);
for (let s = 1; s <= 3; s += 1) jobs.push(['giant', s]);
for (let s = 1; s <= 3; s += 1) jobs.push(['dwarf', s]);
for (const [kind, seed] of jobs) {
  const built = build({ kind, heart: null }, seed);
  const again = build({ kind, heart: null }, seed);
  assert.equal(JSON.stringify(built.systems.map((s) => [s.sort, s.made, s.from, s.x])), JSON.stringify(again.systems.map((s) => [s.sort, s.made, s.from, s.x])), `5: ${kind} ${seed} is not the same twice`);
  const core = built.systems;
  if (kind === 'dwarf' || core[0].sort === 'anchor') anchors0 += 1;
  for (let i = 0; i < Math.min(core.length, 200); i += 1) {
    const s = core[i];
    if (s.sort === undefined) continue;
    total += 1;
    if (s.made !== undefined) {
      remade += 1;
      if (s.planets.some((p) => p.made !== undefined)) keptMade += 1;
    }
    if (s.from !== undefined) {
      swapped += 1;
      assert.notEqual(s.from, i, `3: ${kind} ${seed} place ${i} carries from = its own place`);
    }
    if (!ODD.includes(i) && s.sort !== 'anchor') {
      dealt += 1;
      if (s.sort === 'dim' || s.sort === 'barren' || s.sort === 'giants') poor += 1;
    }
  }
}
assert.ok(total > 500, `1: only ${total} sorted systems seen`);
assert.equal(anchors0, jobs.length, `1: the court chief (spirals and giants; a dwarf has none) is an anchor in ${anchors0} of ${jobs.length} galaxies`);
assert.ok(remade > 100 && keptMade > 20, `1: ${remade} systems re-made, ${keptMade} keeping a planet with its place`);
assert.ok(swapped > 5, `3: only ${swapped} swapped systems carry from`);
assert.ok(poor / dealt >= 0.55, `2: only ${((100 * poor) / dealt).toFixed(0)}% of the dealt suns are poor`);
facts.push(`1-3, 5: ${jobs.length} galaxies, ${total} sorted systems; court chief an anchor in ${anchors0}; ${remade} re-made (${keptMade} keep a numbered planet), ${swapped} swapped; ${((100 * poor) / dealt).toFixed(0)}% of the dealt suns poor; same twice`);

const home = build({ kind: 'spiral', heart: null, home: true }, 1998);
assert.ok(home.systems.every((s) => s.sort === undefined && s.made === undefined && s.from === undefined), '4: HOME has sorted systems');
const home2 = build({ kind: 'spiral', heart: null, home: true }, 1998);
assert.equal(JSON.stringify(home.systems.map((s) => s.x)), JSON.stringify(home2.systems.map((s) => s.x)), '4: HOME is not the same twice');
facts.push(`4: HOME (${home.systems.length} systems) is not sorted and is the same twice`);
console.log(facts.join('\n'));
console.log('SORTS HOOKUP CHECK PASSED');
