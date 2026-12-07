// Push 2b: for every planet of THE universe and of a few other galaxies (makeUniverse(seed)), followed in STARFIELDPLUS's own
// engine, rolled all the way into its air: do two ESCs ('wide') leave the visit? Counts the planets where they do not.
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const { STARFIELD_PLUS_DEF } = require(path.join(OUT, 'starfieldplus/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const engine = ST.starfieldplusEngine;
const v = K.parseValues(STARFIELD_PLUS_DEF, { twinkle: 0 });
const w = 456;
const h = 256;
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const seeds = [1998, ...process.argv.slice(2).map(Number)];
for (const seed of seeds) {
  const systems = seed === 1998 ? null : U.makeUniverse(seed);
  const holes = systems === null ? null : U.makeHoles(systems, seed + 7);
  let planets = 0;
  const stuck = [];
  const count = systems === null ? ST.newStars(w, h, {}).systems.length : systems.length;
  for (let k = 0; k < count; k += 8) {
    const state = systems === null ? ST.newStars(w, h, {}) : ST.newStars(w, h, { systems, holes });
    const n = state.systems[k].planets.length;
    for (let p = 0; p < n; p += 1) {
      planets += 1;
      ST.goTo(state, k, v, p);
      for (let s = 0; s < 30; s += 1) engine.step(state, v, env);
      for (let z = 0; z < 40; z += 1) engine.action(state, 'zoom-in', v, env);
      for (let s = 0; s < 30; s += 1) engine.step(state, v, process.env.WINDOWS ? { ...env, solids: [{ x0: 0, y0: 0, x1: 120, y1: 256 }] } : env);
      engine.action(state, 'wide', v, env);
      for (let s = 0; s < 30; s += 1) engine.step(state, v, process.env.WINDOWS ? { ...env, solids: [{ x0: 0, y0: 0, x1: 300, y1: 256 }] } : env);
      engine.action(state, 'wide', v, env);
      for (let s = 0; s < 10; s += 1) engine.step(state, v, env);
      if (state.visit !== null) stuck.push(`${state.systems[k].name} ${p + 1} (r ${state.systems[k].planets[p].radius.toFixed(3)}, zoom ${state.visit.zoom.toFixed(3)})`);
      ST.leaveVisit(state);
    }
  }
  console.log(`seed ${seed}: ${stuck.length} of ${planets} planets kept the visit after two ESCs${stuck.length ? `: ${stuck.slice(0, 6).join('; ')}` : ''}`);
}
