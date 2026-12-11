// Measures (asserts nothing): the hand-over's frames (into a galaxy and out of it) and the galaxy's at its far end, with HEART's
// bend of the sky (lensing.ts `bendRim`) and without it, turn about, in one process. Needs Temp/cyclical/cap-out (bench-omega-cap.cjs).
const path = require('node:path');
const os = require('node:os');
os.setPriority(0, os.constants.priority.PRIORITY_ABOVE_NORMAL);
const OUT = path.join(__dirname, 'cap-out', 'backdrops');
const L = require(path.join(OUT, 'starfieldplus/lensing.js'));
const bend = L.bendRim;
let bending = true;
let bends = 0;
L.bendRim = (...args) => {
  bends += 1;
  return bending ? bend(...args) : 0;
};
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const G = require(path.join(OUT, 'cyclical/galaxies.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, {});
const W = 455;
const H = 256;
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const pixels = new Uint32Array(W * H);
const engine = O.omegaEngine;
const state = engine.init(env, v);
engine.step(state, v, env);
const { cosmos } = state;
const n = cosmos.cycle.matter.n;
const first = (ok) => {
  for (let i = Math.floor(n / 5); i < n; i += 1) if (cosmos.rails.matterIn[i] !== 1 && ok(i)) return i;
  return -1;
};
const dots = [first(() => true), first((i) => G.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i) === G.HOME_SEED)];
const kept = { on: { over: [], far: [] }, off: { over: [], far: [] } };
const frame = (list) => {
  const t = performance.now();
  engine.step(state, v, env);
  engine.render(state, v, pixels, palette, env);
  list.push(performance.now() - t);
};
const ROUNDS = Number(process.argv[2] ?? 16);
for (let round = -4; round < ROUNDS; round += 1) {
  bending = (round & 1) === 0;
  const to = round < 0 ? { over: [], far: [] } : kept[bending ? 'on' : 'off'];
  S.centreOnDot(cosmos, dots[(round >> 1) & 1] < 0 ? dots[0] : dots[(round >> 1) & 1], S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 300 && state.rung === 'in'; k += 1) frame(to.over);
  for (let k = 0; k < 90; k += 1) frame(to.far);
  for (let k = 0; k < 60 && state.rung === 'galaxy'; k += 1) engine.action(state, 'wheel-out', v, env);
  for (let k = 0; k < 300 && state.rung === 'out'; k += 1) frame(to.over);
}
const say = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return `median ${s[s.length >> 1]?.toFixed(2)}, 95th ${s[Math.floor(s.length * 0.95)]?.toFixed(2)} (${s.length} frames)`;
};
console.log(`HEART A/B (${bends} bends): hand-over with it ${say(kept.on.over)}; without ${say(kept.off.over)}`);
console.log(`HEART A/B: far end with it ${say(kept.on.far)}; without ${say(kept.off.far)}`);
