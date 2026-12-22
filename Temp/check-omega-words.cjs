/**
 * GALAXY MEANING M8, THE WORDS, the two-line hover (app/lib/backdrops/cyclical/words.ts, hooked into `galaxyLine` in sim.ts;
 * thinker's GALAXY-MEANING.md part M8, Luke 12-12 "build all five"). words.ts is pure, so it is transpiled in memory.
 * WORDS_SRC names another source to test (the mutate script's plants). Held:
 *   1. `leftWord`: a whole percent of what is left, clamped to 0..100;
 *   2. `shareWord`: the words for a share of the disc (a fifth, a quarter, a third, half, all);
 *   3. `anchorWords`, over 600 seeds of each kind: the count is the skeleton's own anchors; `UNCHARTED (CAUSE)` is there when
 *      the skeleton has an uncharted part and not otherwise, with its cause's own word; a wholly charted galaxy never says
 *      UNCHARTED; a wild dwarf says UNCHARTED with no share word;
 *   4. `secondLine` starts with the % LEFT, says VISITED last and only when visited;
 *   5. `skeletonFor` is the skeleton of the kind and seed, the same object twice, and the same words twice;
 *   6. the hover really carries it: sim.ts's `galaxyLine` calls `secondLine` after a line break, and the black hole's hover
 *      still starts BLACK HOLE (check-omega-rolls rule 6);
 *   7. nothing in words.ts names HOME or its seed.
 * Run: node Temp/check-omega-words.cjs
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops');
const load = (file, extra) => {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, extra ?? require);
  return mod.exports;
};
const U = load(path.join(DIR, 'starfieldplus', 'universe.ts'));
const viaU = (name) => (name.endsWith('starfieldplus/universe') ? U : require(name));
const L = load(path.join(DIR, 'cyclical', 'layout.ts'), viaU);
const K = load(path.join(DIR, 'cyclical', 'skeleton.ts'), (name) => (name.endsWith('/layout') ? L : viaU(name)));
const SRC = process.env.WORDS_SRC || path.join(DIR, 'cyclical', 'words.ts');
const text = fs.readFileSync(SRC, 'utf8');
const W = load(SRC, (name) => (name.endsWith('/skeleton') ? K : name.endsWith('/layout') ? L : viaU(name)));

// 1.
assert.equal(W.leftWord(0.6), '60% LEFT', 'a whole percent');
assert.equal(W.leftWord(0.604), '60% LEFT');
assert.equal(W.leftWord(0.606), '61% LEFT', 'rounded, not cut');
assert.equal(W.leftWord(1.7), '100% LEFT', 'clamped high');
assert.equal(W.leftWord(-2), '0% LEFT', 'clamped low');
assert.equal(W.leftWord(0), '0% LEFT');
// 2.
assert.equal(W.shareWord(0.2), 'A FIFTH');
assert.equal(W.shareWord(0.25), 'A QUARTER');
assert.equal(W.shareWord(0.33), 'A THIRD');
assert.equal(W.shareWord(0.5), 'HALF');
assert.equal(W.shareWord(1), 'ALL');
// 3.
let seen = { un: 0, whole: 0, wildDwarf: 0 };
for (const kind of ['dwarf', 'spiral', 'giant']) {
  for (let seed = 1; seed <= 600; seed += 1) {
    const sk = W.skeletonFor(kind, seed * 7919, false);
    const words = W.anchorWords(sk);
    const n = sk.anchors.length;
    assert.ok(n === 0 ? words.startsWith('NO ANCHORS') || words.startsWith('UNCHARTED') : words.startsWith(`${n} ${n === 1 ? 'ANCHOR' : 'ANCHORS'}`), `${kind} ${seed}: the count says the skeleton's ${n}: ${words}`);
    if (sk.uncharted === null) {
      seen.whole += 1;
      assert.ok(!words.includes('UNCHARTED'), `${kind} ${seed}: wholly charted says UNCHARTED: ${words}`);
    } else {
      seen.un += 1;
      assert.ok(words.includes(`UNCHARTED (${K.CAUSE_WORD[sk.cause]})`), `${kind} ${seed}: names its cause: ${words}`);
      if (sk.kind === 'dwarf' && sk.uncharted.shape === 'all') {
        seen.wildDwarf += 1;
        assert.ok(!/(FIFTH|QUARTER|THIRD|HALF|ALL) UNCHARTED/.test(words), `a wild dwarf has no share word: ${words}`);
      } else {
        assert.ok(/(A FIFTH|A QUARTER|A THIRD|HALF|ALL) UNCHARTED/.test(words), `${kind} ${seed}: a share word: ${words}`);
      }
    }
  }
}
assert.ok(seen.un > 100 && seen.whole > 100 && seen.wildDwarf > 5, `a spread of galaxies met: ${JSON.stringify(seen)}`);
// 4.
const sk0 = W.skeletonFor('spiral', 4242, false);
const plain = W.secondLine(sk0, 0.6, false);
const went = W.secondLine(sk0, 0.6, true);
assert.ok(plain.startsWith('60% LEFT · '), plain);
assert.ok(!plain.includes('VISITED'), 'not visited, not said');
assert.ok(went === `${plain} · VISITED`, `VISITED comes last: ${went}`);
// 5.
assert.equal(W.skeletonFor('giant', 99, false), W.skeletonFor('giant', 99, false), 'kept: the same object');
assert.equal(JSON.stringify(W.skeletonFor('giant', 99, false)), JSON.stringify(K.skeletonOf('giant', 99, L.RADIUS.giant, L.heartRadius('giant', 99))), "the skeleton of the kind and seed");
assert.equal(W.secondLine(W.skeletonFor('spiral', 5, false), 0.3, false), W.secondLine(W.skeletonFor('spiral', 5, false), 0.3, false));
assert.notEqual(W.skeletonFor('spiral', 5, false), W.skeletonFor('spiral', 5, true), 'HOME-sized heart kept apart from a seed-dealt one');
// 6.
const sim = fs.readFileSync(path.join(DIR, 'cyclical', 'sim.ts'), 'utf8');
assert.ok(/\\n\$\{second\}/.test(sim) && sim.includes('secondLine(skeletonFor('), "sim.ts's galaxyLine carries the second line after a line break");
assert.ok(sim.includes("`BLACK HOLE · "), 'the hole still says BLACK HOLE first');
// 7.
assert.ok(!/HOME_SEED|1998/.test(text), 'nothing names HOME or its seed');

console.log(`check-omega-words: OK (${seen.un} uncharted and ${seen.whole} wholly charted galaxies, ${seen.wildDwarf} wild dwarfs)`);
