/** RED GLOW 2: what the picture after an ageing step costs over an ordinary one, in turns: the age moved, the holes' size alone, the suns' cooling alone. `node tick.cjs [zoom] [minute]` */
const path = require('node:path');
const { load } = require('./kit.cjs');
const [zoom = '3', from = '21'] = process.argv.slice(2);
const K = load(undefined, 'now');
const { S, C, D, palette, ground } = K;
const St = require(path.join(K.OUT, 'starfieldplus', 'sim.js'));
const values = { ...require(path.join(K.OUT, 'cyclical', 'looks.js')).OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', twinkle: 0, moments: 0 };
const [w, h, N] = [600, 323, 2520];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
let now = C.CYCLE_EPOCH + (N + Number(from) / 60) * 600_000;
S.CYCLICAL_CLOCK.now = () => now;
const state = D.omegaEngine.init(env, values);
D.omegaEngine.step(state, values, env);
D.dive(state, 23, values, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) { now += 1; D.omegaEngine.step(state, values, env); }
const g = state.galaxy;
g.visit.zoom = Number(zoom);
const px = new Uint32Array(w * h);
const frame = () => { D.omegaEngine.step(state, values, env); px.fill(0); const t = performance.now(); D.omegaEngine.render(state, values, px, palette, env); return performance.now() - t; };
for (let k = 0; k < 200; k += 1) D.omegaEngine.step(state, values, env);
for (let k = 0; k < 60; k += 1) frame();
const got = { ordinary: [], aged: [], holes: [], cooled: [] };
let age = g.age ?? 0;
for (let turn = 0; turn < 24; turn += 1) for (const what of Object.keys(got)) {
  frame(); frame();
  if (what === 'aged') St.ageStars(g, (age += 0.004));
  if (what === 'holes') g.holes = g.holes.map((o) => ({ ...o, r: o.r * 1.0005 }));
  if (what === 'cooled') g.age += 0.0001;
  got[what].push(frame());
}
for (const [what, ms] of Object.entries(got)) { ms.sort((a, b) => a - b); console.log(`${what}: median ${ms[12].toFixed(1)} ms, least ${ms[0].toFixed(1)}`); }
