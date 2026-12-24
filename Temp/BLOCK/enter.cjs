/*
 * Into a galaxy from a turned cut, and back, in plain node: one that is not on the map (`--own`: one that is). Says what is where at each step.
 *   node Temp/BLOCK/enter.cjs [--angle 45] [--own] [--name enter]
 */
'use strict';
const { block, png, sky } = require('./run.cjs');
const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const [CW, CH, FOOT] = [600, 323, 23];
const e = block();
const { B, BLOCK, S, V, O } = e;
const G = e.lib('cyclical/galaxies.ts');
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const own = process.argv.includes('--own');
const run = sky(e, { f: 0.45, n: 463, w: CW, h: CH, ground: GROUND, solids: [{ x0: 0, y0: CH - FOOT, x1: CW, y1: CH }] });
let n = 0;
const { state } = run;
const seedNow = () => (state.dot >= 0 ? G.galaxySeed(state.cosmos.u, state.cosmos.n, state.cosmos.cycle.matter, state.dot) : 0);
const shot = (what) => {
  png(`Temp/shots/${opt('name', 'enter')}-${(n += 1)}-${what}.png`, run.draw(), CW, CH, 2, GROUND);
  const b = B.blockOf(state);
  console.log(`${n} ${what}: rung ${state.rung}, dot ${state.dot}, seed ${state.seed} (its own ${seedNow()}), angle ${b.angle.toFixed(1)}, off ${b.off.toFixed(2)}, cut ${b.cut !== null}, whole ${V.surveying(state)}, zoom ${state.cosmos.root.cam.z.toFixed(2)}`);
};
run.step(2);
run.act(BLOCK.on);
run.step(110);
const b = B.blockOf(state);
run.act(BLOCK.turn);
for (let k = 0; k < 2000 && Math.abs(b.angle) < Number(opt('angle', 45)) - 3; k += 1) run.step(1, 4);
run.act(BLOCK.turnStop);
for (let k = 0; k < 200 && !(b.cut !== null && b.off <= 0); k += 1) run.step(1, 4);
run.step(10, 4);
shot('rest');
// The galaxy nearest the chart's middle that is (or is not) the map's own.
const { cosmos } = state;
const { rails, cycle } = cosmos;
const { cells } = b.cut.map;
let [best, near] = [-1, Infinity];
for (let i = 0; i < cycle.matter.n; i += 1) {
  if (rails.matterIn[i] === 1 || (cells[i] >= 0) === own || cycle.ignite[i] > 0.4) continue;
  const d = Math.hypot(rails.matterX[i] - 0.45, rails.matterY[i] - 0.22);
  if (d < near) [best, near] = [i, d];
}
const seed = G.galaxySeed(cosmos.u, cosmos.n, cycle.matter, best);
const { x0, y0 } = V.fitBox(CW, CH, run.env.solids);
const at = S.dotAt(cosmos, best, { ...run.env, ...(({ bw, bh }) => ({ w: bw, h: bh }))(V.fitBox(CW, CH, run.env.solids)), solids: [] });
console.log(`galaxy ${best}, box ${cells[best]}, seed ${seed}, at cell ${(at.x + x0).toFixed(1)}, ${(at.y + y0).toFixed(1)}; words: ${JSON.stringify(e.B.blockEngine.probe(state, Math.floor(at.x + x0), Math.floor(at.y + y0), run.values, run.env))?.slice(0, 260)}`);
run.env.pointer = { x: at.x + x0, y: at.y + y0, down: false };
run.act('wheel-in');
run.step(12, 4);
shot('rolled-once');
// On the web: straight at it, and in.
const env = run.env;
for (let k = 0; k < 40 && state.rung === 'cosmos'; k += 1) {
  const p = S.dotAt(state.cosmos, best, env);
  env.pointer = { x: p.x, y: p.y, down: false };
  run.act('wheel-in');
  run.step(6, 4);
  if (k === 8) shot('nearer');
  if (k === 14) shot('near');
}
shot('at-the-galaxy');
env.pointer = null;
run.step(90, 4);
shot('inside');
console.log(state.seed === seed ? `IN ${seed}` : `WRONG GALAXY ${state.seed} for ${seed}`);
run.act('survey');
run.step(100, 4);
shot('whole-from-inside');
run.act('survey');
run.step(100, 4);
shot('back-inside');
for (let k = 0; k < 6 && state.rung !== 'cosmos'; k += 1) {
  run.act('wide');
  run.step(200, 4);
}
shot('out');
if (!V.surveying(state)) run.act('survey');
run.step(120, 4);
shot('whole');
run.act(BLOCK.map);
run.step(420, 4);
shot('home');
console.log(b.cut === null && b.angle === 0 && state.cosmos.cycle.matter.seeds === undefined ? 'HOME, on the universe\'s own map' : 'NOT HOME');
