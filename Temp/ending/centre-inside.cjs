/*
 * THE ONE CENTRE from inside a galaxy (`?ending=1`): the sky towards the dark and away from it, as it comes, by the site's own engine.
 *   node Temp/ending/centre-inside.cjs out-folder [--n 4100] [--goes 47] [--before 3,1.5,0.6,0.15] [--off] [--w 480 --h 270] [--by 2] [--zoom 0.05]
 * Takes a spiral the dark has at about minute `--goes`, goes into it as somebody does, stands by a sun far out in it, and looks so many minutes before its end: left the sky towards the centre, right the one away from it.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [CW, CH, N, GOES, ZOOM, MIN] = [Number(opt('w', 480)), Number(opt('h', 270)), Number(opt('n', 4100)), Number(opt('goes', 47)), Number(opt('zoom', 0.05)), 10];
const out = process.argv[2], on = !process.argv.includes('--off');
const e = engine(null, { watch: 'real' });
const { O, S, clock, palette } = e;
e.lib('cyclical/ending-switch.ts').ONE_CENTRE.on = on;
const [D, G, W] = [e.lib('cyclical/drawing-in.ts'), e.lib('cyclical/galaxies.ts'), e.lib('cyclical/sheet.ts')];
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const values = e.values({ minutes: MIN, detail: 'high' });
const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground: GROUND };
fs.mkdirSync(out, { recursive: true });
const before = opt('before', '3,1.5,0.6,0.15').split(',').map(Number);
clock.now = e.moment(N, (GOES - before[0] - 0.9) / 60, MIN);
const state = O.omegaEngine.init(env, values), { omegaEngine } = O;
const step = (ms = 1000 / 60) => { clock.now += ms; omegaEngine.step(state, values, env); };
step();
const { cycle, rails } = state.cosmos;
// (Where the centre is, and how far from it each galaxy; with the switch off the same place, for the comparison.)
const centre = () => { const was = e.lib('cyclical/ending-switch.ts').ONE_CENTRE; const keep = was.on; was.on = true; try { return D.darkAt(cycle, state.cosmos.rails.f); } finally { was.on = keep; } };
const c = centre();
if (c === null) throw new Error('nothing falls yet');
let dot = -1, least = Infinity;
for (let i = 0; i < cycle.matter.n; i += 1) {
  if (rails.matterIn[i] === 1) continue;
  const spec = G.specOfDot(cycle, cycle.matter, i, G.galaxySeed(state.cosmos.u, state.cosmos.n, cycle.matter, i));
  if (spec.kind !== 'spiral') continue;
  const off = Math.abs(cycle.swallow[i] * 60 - GOES);
  if (off < least) [least, dot] = [off, i];
}
if (dot < 0) throw new Error('no such galaxy');
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
omegaEngine.action(state, 'wheel-in', values, env);
for (let k = 0; k < 600 && state.rung !== 'galaxy'; k += 1) step(4);
if (state.rung !== 'galaxy') throw new Error('never reached the galaxy');
console.log(`galaxy ${dot} of universe ${N}, gone at ${(cycle.swallow[dot] * 60).toFixed(2)}; ${state.sky?.length ?? 0} neighbours in its sky`);
const g = state.galaxy, far = (q) => Math.hypot(q.x, q.z);
const k = g.systems.reduce((best, q, n) => (g.sb?.how?.[n] === 0 && far(q) > far(g.systems[best]) ? n : best), 0);
e.lib('starfieldplus/sim.ts').goTo?.(g, k, O.galaxyValues(state, values), -1);
for (let n = 0; n < 240; n += 1) step(2);
/** The way on the sky to a place of the map: the neighbour that lies most that way, seen from here. */
const wayTo = (sign) => {
  const [x, y] = [rails.matterX[dot], rails.matterY[dot]], to = [W.wayOn(c.x - x, 1) * sign, W.wayOn(c.y - y, 0.5) * sign], l = Math.hypot(...to);
  let best = null, most = -Infinity;
  for (const q of state.sky ?? []) { const v = [W.wayOn(rails.matterX[q.dot] - x, 1), W.wayOn(rails.matterY[q.dot] - y, 0.5)], m = Math.hypot(...v); if (m === 0) continue; const s = (v[0] * to[0] + v[1] * to[1]) / (l * m); if (s > most) [most, best] = [s, q]; }
  return best === null ? [0, 0] : [Math.atan2(best.x, best.z), Math.atan2(best.y, Math.hypot(best.x, best.z))];
};
const ways = [wayTo(1), wayTo(-1)];
for (const b of before) {
  const want = e.moment(N, (GOES - b) / 60, MIN);
  while (clock.now < want - 17) step();
  const wide = new Uint32Array((CW * 2 + 4) * CH).fill(0xff606060);
  const lit = [];
  ways.forEach(([yaw, pitch], side) => {
    if (state.galaxy?.visit) { Object.assign(state.galaxy.visit, { yaw, pitch, zoom: ZOOM, shown: ZOOM }); delete state.galaxy.visit.aside; }
    for (let n = 0; n < 3; n += 1) step(0.2);
    const px = new Uint32Array(CW * CH);
    omegaEngine.render(state, values, px, palette, env);
    let n = 0;
    for (let y = 0; y < CH; y += 1) for (let x = 0; x < CW; x += 1) { const p = px[y * CW + x]; wide[y * (CW * 2 + 4) + x + side * (CW + 4)] = p || GROUND; if ((p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255) > 60) n += 1; }
    lit.push(n);
  });
  const file = path.join(out, `inside${on ? '' : '-off'}-${N}-${String(b).replace('.', '_')}-before.png`);
  png(file, wide, CW * 2 + 4, CH, Number(opt('by', 2)), GROUND);
  console.log(`${path.basename(file)}: rung ${state.rung}, lit cells towards the centre ${lit[0]}, away ${lit[1]}`);
}
