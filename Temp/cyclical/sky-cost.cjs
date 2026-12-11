// DIVE part 4's cost: a galaxy frame drawn with its sky and without (DIVE.md: under 0.2 ms).
const OUT = process.cwd() + '/Temp/cyclical-dive-out/backdrops';
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
S.AUTO.on = false;
let t = C.CYCLE_EPOCH + 24 * 3600000 + 0.3 * 3600000;
S.CYCLICAL_CLOCK.now = () => t;
const [W, H] = [480, 270];
const v = K.parseValues(CYCLICAL_DEF, {}), env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
const run = () => { t += 1000 / 60; e.step(s, v, env); e.render(s, v, px, {}, env); };
run();
const cam = S.camForDot(s.cosmos, 5822, 4, W * 0.5, H * 0.5, env);
s.cosmos.root.cam = { ...cam };
s.cosmos.root.camTo = { ...cam };
env.pointer = { x: W * 0.5, y: H * 0.5, down: false };
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) { e.action(s, 'wheel-in', v, env); for (let j = 0; j < 7; j += 1) run(); }
for (let j = 0; j < 240; j += 1) run();
const keep = s.sky;
s.galaxy.outer.p = 0.5;
const time = (n) => { const a = process.hrtime.bigint(); for (let i = 0; i < n; i += 1) e.render(s, v, px, {}, env); return Number(process.hrtime.bigint() - a) / 1e6 / n; };
const rows = [];
for (let r = 0; r < 9; r += 1) {
  s.sky = keep; const a = time(60);
  s.sky = null; const b = time(60);
  rows.push(a - b);
}
s.sky = keep;
rows.sort((x, y) => x - y);
console.log('rung', s.rung, 'sky', keep ? keep.length : null, 'shown', O.skyShown(s)?.length, 'cost per frame ms (median of 9):', rows[4].toFixed(3), 'all', rows.map((x) => x.toFixed(3)).join(' '));
