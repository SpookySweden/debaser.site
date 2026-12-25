/* The door tried in plain node, before a whole build of the site is spent on it (GitHub, after page-door.cjs): does it get to both worlds, and how do the suns stand and go there?   node Temp/SECOND-SUNS/page-door-try.cjs 0|1 */
'use strict';
const { loader } = require('../NEBULAE/loader.cjs'), { ROOT } = require('../NEBULAE/fly.cjs'), P = [{ sys: 180, world: 1, ups: [9, 7], toward: 1, within: 60 }, { sys: 264, world: 1, ups: [9], toward: 0, within: 0 }][Number(process.argv[2])];
const L = loader(ROOT), E = L.of('engine.ts'), C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), DEF = L.of('cyclical/def.ts').CYCLICAL_DEF, engine = L.of('cyclical/dive.ts').omegaEngine, v = L.of('knobs.ts').parseValues(DEF, { ...DEF.defaults, minutes: 60, detail: 'high', cell: 4 });
let ms = 0; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 200.3 * 3_600_000 + ms;
const env = { w: 480, h: 270, pointer: null, solids: [], random: Math.random, ground: E.pixel(3, 7, 5) }, state = engine.init(env, v), step = (n) => { for (let k = 0; k < n; k += 1) { ms += 1000 / 60; L.tick(1000 / 60); engine.step(state, v, env); } };
globalThis.__debaserStage = { dot: 11, ...P, away: false, tilt: 0.12, serial: 0 };
const says = () => JSON.stringify(globalThis.__debaserStageSays ?? null); let n = 0; for (; n < 9000 && globalThis.__debaserStageSays?.serial !== 0; n += 60) step(60);
console.log(`DOOR after ${n} steps: ${says()}`); for (let k = 0; k < 6; k += 1) { step(600); console.log(`DOOR 10 s on: ${says()}`); } process.exit(0);
