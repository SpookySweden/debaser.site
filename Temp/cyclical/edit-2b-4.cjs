// Push 2b: the dive check holds a galaxy of its own per dot (section 7), the atlas per galaxy (section 4), and its plants.
const fs = require('node:fs');
const swapIn = (file, pairs) => {
  let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const [from, to] of pairs) {
    if (!s.includes(from)) throw new Error(file + ': not found: ' + from.slice(0, 70));
    if (s.indexOf(from) !== s.lastIndexOf(from)) throw new Error(file + ': twice: ' + from.slice(0, 70));
    s = s.replace(from, () => to);
  }
  fs.writeFileSync(file, s);
};
const CHECK = 'Temp/check-cyclical-dive.cjs';
swapIn(CHECK, [
  [` *   6. the thread runs the wrapper (a dive happens there as on the page, picture for picture).`,
   ` *   6. the thread runs the wrapper (a dive happens there as on the page, picture for picture);
 *   7. a galaxy of its own per dot (push 2b): named by where the dot started (the same galaxy at every DETAIL, so on every
 *      machine; a pinned seed), new each cycle, two dots of two patches two galaxies; the dot the universe's middle starts in
 *      holds the HOME galaxy, STARFIELDPLUS's own universe; a galaxy dived into again comes from the keep, not made again.`],
  [`const OA = require(path.join(OUT, 'cyclical/omega-atlas.js'));`, `const OA = require(path.join(OUT, 'cyclical/omega-atlas.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));`],
  [`  state.galaxy = ST.newStars(env.w, env.h, { atlas: OA.OMEGA_ATLAS.current });`, `  state.galaxy = ST.newStars(env.w, env.h, { atlas: OA.OMEGA_ATLAS.of('home') });`],
  [`const settled = (state, values, env, most = 200) => {`, `/** A dot of the web, not swallowed, that started in the HOME patch (it holds the HOME galaxy). */
function homeDot(cosmos) {
  for (let i = 0; i < cosmos.cycle.matter.n; i += 1)
    if (cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED) return i;
  return -1;
}
const settled = (state, values, env, most = 200) => {`],
  ['`in the HOME galaxy (at ${state.galaxy.systems[visit.system].name})`', '`in the dot\'s galaxy (at ${state.galaxy.systems[visit.system].name})`'],
  // Section 4: every galaxy's atlas is OMEGA's, each under its own key.
  [`  const wasMine = OA.OMEGA_ATLAS.current;
  A.atlasStore.current = theirs;
  OA.OMEGA_ATLAS.current = mine;`, `  const wasMine = OA.OMEGA_ATLAS.of;
  const keys = [];
  A.atlasStore.current = theirs;
  OA.OMEGA_ATLAS.of = (key) => {
    keys.push(key);
    return mine;
  };`],
  [`    ok(mine.loads === 1 && theirs.loads === 0, "the galaxy's atlas is asked of OMEGA's store, never STARFIELDPLUS's");`,
   `    ok(mine.loads === 1 && theirs.loads === 0, "the galaxy's atlas is asked of OMEGA's store, never STARFIELDPLUS's");
    ok(keys.length === 1 && keys[0] === \`g\${state.seed}\`, \`under the galaxy's own key (\${keys.join(', ')})\`);`],
  [`    ok(A.atlasStore.current === theirs, 'and its store in place after it all');
  } finally {
    A.atlasStore.current = wasTheirs;
    OA.OMEGA_ATLAS.current = wasMine;
  }`, `    ok(A.atlasStore.current === theirs, 'and its store in place after it all');
    // The HOME galaxy's too: OMEGA's store, under \`home\` (STARFIELDPLUS's own universe, never STARFIELDPLUS's own atlas).
    const home = engine.init(env, v);
    O.dive(home, homeDot(home.cosmos), v, env);
    ok(home.seed === G.HOME_SEED && keys.at(-1) === 'home' && mine.loads === 2, \`the HOME galaxy's atlas is OMEGA's too, under home (\${keys.at(-1)})\`);
    ok(theirs.loads === 0 && theirs.saves.length === 0, "and STARFIELDPLUS's still never read nor written");
  } finally {
    A.atlasStore.current = wasTheirs;
    OA.OMEGA_ATLAS.of = wasMine;
  }`],
  // Section 7, before the thread's.
  [`/* ------------------------------------------------------------------ 6. the thread runs the wrapper */`, `/* ------------------------------------------------------------------ 7. a galaxy of its own per dot */
{
  const v = omegaValues({});
  const env = envOf({ pointer: centre });
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const cosmos = state.cosmos;
  const matter = cosmos.cycle.matter;
  const { u, n } = cosmos;
  const seedOf = (i) => G.galaxySeed(u, n, matter, i);
  // Named by where the dot started: the same galaxy at every DETAIL. LOW's dot (r, c) starts inside patch (c, r) (its jitter
  // stays inside its own cell), so each of these HIGH dots has a LOW dot that started in its patch.
  const low = R.makeCycle(u, n, { detail: 'low' }).matter;
  ok(cosmos.detail === 'high' && matter.n > low.n, \`the web at HIGH (\${matter.n} dots) and at LOW (\${low.n})\`);
  let same = 0;
  for (let i = 0; i < matter.n; i += 37) {
    const [c, r] = G.patchOf(matter.qx[i], matter.qy[i]);
    const j = r * G.PATCHES[0] + c;
    assert.deepEqual(G.patchOf(low.qx[j], low.qy[j]), [c, r], \`LOW's dot \${j} started in patch \${c}, \${r}\`);
    assert.equal(G.galaxySeed(u, n, low, j), seedOf(i), \`HIGH's dot \${i} and LOW's dot \${j} hold one galaxy\`);
    same += 1;
  }
  ok(same > 100, \`the same dot holds the same galaxy at HIGH and at LOW (\${same} dots)\`);
  // On every machine: the seed is a pure hash, pinned.
  ok(G.patchSeed(0, 24, 10, 7) === PINNED_SEED, \`patch 10, 7 of cycle 24 holds galaxy \${G.patchSeed(0, 24, 10, 7)} on every machine\`);
  ok(G.patchSeed(0, 25, 10, 7) !== G.patchSeed(0, 24, 10, 7), 'and the next cycle holds a new one there');
  const seeds = new Set();
  for (let i = 0; i < matter.n; i += 1) seeds.add(seedOf(i));
  ok(seeds.size > 4000, \`the web's dots hold \${seeds.size} galaxies (\${G.PATCHES[0] * G.PATCHES[1]} patches)\`);
  // Home.
  const homeAt = homeDot(cosmos);
  ok(homeAt >= 0 && G.HOME_SEED === 1998, \`a dot of the web holds the HOME galaxy (dot \${homeAt})\`);
  O.dive(state, homeAt, v, env);
  const universe = ST.newStars(env.w, env.h).systems;
  ok(state.seed === 1998 && state.galaxy.systems === universe, "the HOME galaxy is STARFIELDPLUS's own universe (its 320 systems, made once for the page)");
  settled(state, v, env);
  engine.action(state, 'wheel-out', v, env);
  settled(state, v, env);
  // Two dots of two patches: two galaxies; the same dot again: the same galaxy, from the keep.
  const a = aDot(cosmos);
  let b = -1;
  for (let i = a + 1; i < matter.n && b < 0; i += 1) if (cosmos.rails.matterIn[i] !== 1 && seedOf(i) !== seedOf(a) && seedOf(i) !== G.HOME_SEED) b = i;
  ok(a >= 0 && b >= 0 && seedOf(a) !== G.HOME_SEED, \`two dots of two patches (\${a}, \${b})\`);
  const visit = (dot) => {
    O.dive(state, dot, v, env);
    settled(state, v, env);
    const out = { seed: state.seed, systems: state.galaxy.systems, made: G.MADE.count };
    engine.action(state, 'wheel-out', v, env);
    settled(state, v, env);
    return out;
  };
  const made0 = G.MADE.count;
  const first = visit(a);
  const other = visit(b);
  const again = visit(a);
  const sameAs = (x, y) => JSON.stringify(x.slice(0, 8)) === JSON.stringify(y.slice(0, 8));
  ok(first.seed === seedOf(a) && first.systems !== universe && !sameAs(first.systems, universe), \`dot \${a} holds a galaxy of its own (seed \${first.seed}), not the HOME galaxy\`);
  ok(other.seed !== first.seed && !sameAs(other.systems, first.systems), \`dot \${b} another (seed \${other.seed})\`);
  ok(first.systems.length === 320 && sameAs(first.systems, ST.newStars(env.w, env.h, { systems: require(path.join(OUT, 'starfieldplus/universe.js')).makeUniverse(first.seed) }).systems), "and it is STARFIELDPLUS's universe maker's, at that seed");
  ok(again.seed === first.seed && again.systems === first.systems, 'the same dot again: the same galaxy');
  ok(again.made === other.made && other.made - made0 <= 2, \`and kept: diving back made nothing (\${G.MADE.count - made0} made for three dives)\`);
  ok(gatesNow() === SHIPPED, 'no switch of STARFIELDPLUS touched');
}

/* ------------------------------------------------------------------ 6. the thread runs the wrapper */`],
  [`const gatesNow = () => JSON.stringify(GATES);`, `const gatesNow = () => JSON.stringify(GATES);
// Patch 10, 7 of universe 0's cycle 24 (section 7): the galaxy there on every machine.
const PINNED_SEED = Number(process.env.CYCLICAL_PIN_SEED ?? 0);`],
]);
swapIn('Temp/cyclical/mutate-dive.cjs', [
  [`const WORKER = 'backdrops/backdrop.worker.js';`, `const WORKER = 'backdrops/backdrop.worker.js';
const GALAXIES = 'backdrops/cyclical/galaxies.js';`],
  [`  { name: "the galaxy's atlas goes to STARFIELDPLUS's store (made without OMEGA's)", file: DIVE, from: /\\{ atlas: \\w+\\.OMEGA_ATLAS\\.current \\}/, to: '{}' },
  { name: 'the galaxy made with no atlas at all', file: DIVE, from: /\\{ atlas: \\w+\\.OMEGA_ATLAS\\.current \\}/, to: '{ atlas: null }' },`,
   `  { name: "the HOME galaxy's atlas goes to STARFIELDPLUS's store (made without OMEGA's)", file: DIVE, from: /\\{ atlas: \\w+\\.OMEGA_ATLAS\\.of\\('home'\\) \\}/, to: '{}' },
  { name: 'a galaxy made with no atlas at all', file: DIVE, from: /atlas: \\w+\\.OMEGA_ATLAS\\.of\\(\`g\\$\\{seed\\}\`\\)/, to: 'atlas: null' },
  // Push 2b: a galaxy of its own per dot (the SPEC's "red first: wrong seed").
  { name: 'wrong seed: the dot\\'s index, not where it started', file: GALAXIES, from: /const \\[c, r\\] = patchOf\\(matter\\.qx\\[i\\], matter\\.qy\\[i\\]\\);\\s*return patchSeed\\(u, n, c, r\\);/, to: 'return patchSeed(u, n, i % 94, 0);' },
  { name: 'wrong seed: the cycle left out', file: GALAXIES, from: 'CYCLICAL_SEED, 12, u, n, c, r)', to: 'CYCLICAL_SEED, 12, u, 0, c, r)' },
  { name: 'wrong seed: another hash', file: GALAXIES, from: 'CYCLICAL_SEED, 12, u, n, c, r)', to: 'CYCLICAL_SEED, 14, u, n, c, r)' },
  { name: 'home is not STARFIELDPLUS\\'s own universe', file: DIVE, from: /if \\(seed === \\w+\\.HOME_SEED\\)/, to: 'if (false)' },
  { name: 'every galaxy is the HOME galaxy (push 2a\\'s)', file: GALAXIES, from: 'function patchSeed(u, n, c, r) {', to: 'function patchSeed(u, n, c, r) {\\n    return exports.HOME_SEED;' },
  { name: 'one atlas for every galaxy', file: DIVE, from: /OMEGA_ATLAS\\.of\\(\`g\\$\\{seed\\}\`\\)/, to: "OMEGA_ATLAS.of('home')" },
  { name: 'nothing kept: every dive makes its galaxy again', file: GALAXIES, from: /if \\(kept !== undefined\\)\\s*return kept;/, to: '' },`],
]);
console.log('ok');
