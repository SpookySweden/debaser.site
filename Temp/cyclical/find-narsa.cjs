// Push 2b: which galaxy of cycles 49 and 50 holds NARSA with ZETEL CYTEL (the planet the drive's ESC stuck on), and then
// whether two ESCs leave ZETEL CYTEL's visit in STARFIELDPLUS's own engine (rolled all the way into its air).
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops');
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const [P, Q] = G.PATCHES;
let found = null;
for (const n of [49, 50, 48]) {
  for (let r = 0; r < Q && found === null; r += 1)
    for (let c = 0; c < P && found === null; c += 1) {
      const seed = G.patchSeed(0, n, c, r);
      const systems = U.makeUniverse(seed);
      const k = systems.findIndex((s) => s.name === 'ZETEL CYTEL');
      if (k >= 0) found = { n, c, r, seed, k, systems };
    }
  if (found !== null) break;
  console.log(`not in cycle ${n}`);
}
if (found === null) process.exit(1);
const { seed, k, systems } = found;
const p = 0;
console.log(`cycle ${found.n} patch ${found.c},${found.r} seed ${seed}: system ${k} NARSA, planet ${p + 1} ZETEL CYTEL`, JSON.stringify(systems[k].planets[p]).slice(0, 300));
const engine = ST.starfieldplusEngine;
const v = K.parseValues(STARFIELD_PLUS_DEF, { twinkle: 0 });
const env = { w: 456, h: 256, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const state = ST.newStars(456, 256, { systems, holes: U.makeHoles(systems) });
ST.goTo(state, k, v, p);
const run = (n) => {
  for (let s = 0; s < n; s += 1) engine.step(state, v, env);
};
run(60);
for (let z = 0; z < 40; z += 1) engine.action(state, 'zoom-in', v, env);
run(60);
console.log('air zoom', state.visit.zoom);
engine.action(state, 'wide', v, env);
console.log('esc 1 zoom', state.visit.zoom);
run(60);
console.log('after steps zoom', state.visit && state.visit.zoom);
engine.action(state, 'wide', v, env);
run(10);
console.log('esc 2:', state.visit === null ? 'left the visit' : `STILL ON IT, zoom ${state.visit.zoom}`);
