/** RED GLOW 2: every picture drawn at the real pace (60 a second) for some seconds inside a spiral: the light that changes from each to the next, and which had the age read. `node jump.cjs <minute> <seconds> [zoom]` */
const path = require('node:path');
const { load } = require('./kit.cjs');
const [from = '21', secs = '4', zoom = '3'] = process.argv.slice(2);
const K = load(undefined, 'now');
const { S, C, D, R, P, palette, ground } = K;
const values = { ...require(path.join(K.OUT, 'cyclical', 'looks.js')).OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', twinkle: 0, moments: 0 };
const [w, h, N] = [600, 323, 2520];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, still: false };
let now = C.CYCLE_EPOCH + (N + Number(from) / 60) * 600_000;
S.CYCLICAL_CLOCK.now = () => now;
const cycle = R.makeCycle(0, N, { detail: 'high' });
const state = D.omegaEngine.init(env, values);
D.omegaEngine.step(state, values, env);
D.dive(state, 23, values, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) { now += 1; D.omegaEngine.step(state, values, env); }
state.galaxy.visit.zoom = Number(zoom);
for (let k = 0; k < 300; k += 1) D.omegaEngine.step(state, values, env);
const light = (p) => { const out = []; for (let y = 0; y + 8 <= h; y += 8) for (let x = 0; x + 8 <= w; x += 8) { const t = [0, 0, 0]; for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { const q = p[(y + j) * w + x + i]; for (let c = 0; c < 3; c += 1) t[c] += ((q >>> (8 * c)) & 255) / 64; } out.push(t); } return out; };
const px = new Uint32Array(w * h);
let last = null;
const row = [];
for (let k = 0; k < 40 + Number(secs) * 60; k += 1) {
  now += 1000 / 60;
  const [age, holes, laid] = [state.phase.age, state.galaxy.holes, state.phase.laid];
  D.omegaEngine.step(state, values, env);
  px.fill(0);
  const t0 = performance.now();
  D.omegaEngine.render(state, values, px, palette, env);
  const ms = performance.now() - t0;
  const now8 = light(px);
  if (last !== null && k >= 40) { let sum = 0; for (let i = 0; i < now8.length; i += 1) sum += (Math.abs(now8[i][0] - last[i][0]) + Math.abs(now8[i][1] - last[i][1]) + Math.abs(now8[i][2] - last[i][2])) / 3; row.push(`${(sum / now8.length).toFixed(1)}${state.phase.age !== age ? 'A' : state.phase.laid !== laid ? 'r' : ''}${ms > 14 ? `(${ms.toFixed(0)}ms)` : ''}`); }
  last = now8;
}
console.log(row.join(' '));
