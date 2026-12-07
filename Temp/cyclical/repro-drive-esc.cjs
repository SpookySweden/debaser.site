// Push 2b: the drive's ESC step in Node: dive into a dot (home or not), NEAREST, FOLLOW, 24 zoom-ins, then 'wide' twice; prints
// the visit after each (planet followed, zoom, the meter's words). Usage: node Temp/cyclical/repro-drive-esc.cjs [home]
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const engine = O.omegaEngine;
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const w = 456;
const h = 256;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const state = engine.init(env, v);
engine.step(state, v, env);
const c = state.cosmos;
const wantHome = process.argv.includes('home');
let dot = -1;
for (let i = 0; i < c.cycle.matter.n && dot < 0; i += 1) {
  if (c.rails.matterIn[i] === 1) continue;
  const home = G.galaxySeed(c.u, c.n, c.cycle.matter, i) === G.HOME_SEED;
  if (home === wantHome) dot = i;
}
O.dive(state, dot, v, env);
const run = (n) => {
  for (let k = 0; k < n; k += 1) engine.step(state, v, env);
};
run(120);
const say = (label) => {
  const g = state.galaxy;
  const visit = g && g.visit;
  const words = (engine.meters?.(state, v) ?? []).map((m) => `${m.label ?? m.id} ${m.text ?? m.value}`).join(' | ');
  console.log(label, 'rung', state.rung, 'visit', visit === null || visit === undefined ? null : { planet: visit.planet, zoom: +visit.zoom.toFixed(3), shown: +visit.shown.toFixed(3) }, words.slice(0, 160));
};
say('in');
engine.action(state, 'nearest', v, env);
run(300);
engine.action(state, 'follow', v, env);
run(240);
say('follow');
for (let k = 0; k < 24; k += 1) {
  engine.action(state, 'zoom-in', v, env);
  run(9);
}
run(300);
say('air');
engine.action(state, 'wide', v, env);
run(300);
say('esc 1');
engine.action(state, 'wide', v, env);
run(180);
say('esc 2');
