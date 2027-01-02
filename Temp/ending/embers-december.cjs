/* HOW THE HOLES STILL IN SIGHT EAT, late in the ending: node Temp/ending/embers-december.cjs --n 456 --at 46,48,49,50,50.2,50.5. Each hole by its weight: how well it eats (0 to 1, `feastOf`), its light by that (`litOf`), and how many galaxies fell into it in the last 2.7 minutes of the hour. */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [W, H, N] = [480, 270, Number(opt('n', 456))];
const e = engine(null, { watch: 'real' });
const law = e.lib('cyclical/drawing-in.ts');
law.MASS.on = true;
const O = e.lib('cyclical/one-hole.ts');
O.ONE_HOLE.on = true;
const M = e.lib('cyclical/one-hole-map.ts');
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
const values = e.values({ minutes: 10 });
const px = new Uint32Array(W * H);
for (const m of opt('at', '46,48,49,50,50.2,50.5').split(',').map(Number)) {
  e.clock.now = e.moment(N, m / 60, 10) - 200;
  const state = e.V.surveyEngine.init(env, values);
  for (let k = 0; k < 12; k += 1) { e.clock.now += 1000 / 60; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); }
  const { cycle } = state.cosmos;
  const f = m / 60;
  const seen = M.LAST.shown.flatMap((one) => one.rings.map(({ hole, body }) => ({ one, hole, body }))).filter(({ hole: { x, y, r } }) => x > -r && x < W + r && y > -r && y < H + r);
  console.log(`EMBERS ${N} ${m}: ${seen.length} holes in sight: ${seen.sort((a, b) => b.hole.r - a.hole.r).map(({ hole, body }) => {
    let [late, edge] = [0, 0];
    for (let i = 0; i < cycle.matter.n; i += 1) if (body.holes.includes(cycle.owner[i]) && cycle.swallow[i] > f - 0.045 && cycle.swallow[i] <= f) { if (cycle.by[i] === law.BY_HOLE) late += 1; else edge += 1; }
    return `${hole.r.toFixed(0)} cells eats ${(hole.feast ?? NaN).toFixed(2)} light ${O.litOf(hole.feast ?? 0.7).toFixed(2)} (fell in ${late}, the edge had ${edge})`;
  }).join(' · ')}`);
}
