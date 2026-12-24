/*
 * THE DRAWING IN: a few moments of the site's own web, drawn by its own engine (no browser), as PNGs.
 *   node Temp/drawing-in-fates/shot.cjs out-folder whole|rest|<zoom> [--n 430] [--at 40,42.5] [--off] [--x 0.5 --y 0.25] [--by 2] [--layer heat]
 */
'use strict';
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [CW, CH] = [600, 323];
const e = engine();
const { S, V, clock, palette, spreadAt } = e;
const law = e.lib('cyclical/drawing-in.ts');
Object.assign(law.DRAWN, { on: !process.argv.includes('--off'), from: 0 });
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const N = Number(opt('n', 420));
const out = process.argv[2];
const view = process.argv[3];
const values = e.values({ minutes: 60, ...(opt('layer', '') ? { layer: opt('layer') } : {}) });
for (const m of opt('at', '40,42,43,44,46,48').split(',').map(Number)) {
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground: GROUND };
  clock.now = e.moment(N, m / 60 - 40 / 216000, 60);
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(CW * CH);
  if (view !== 'rest') {
    const { root, rails } = state.cosmos;
    const z = view === 'whole' ? 1 / spreadAt(rails.f) : Number(view);
    root.cam = { x: Number(opt('x', 0.5)), y: Number(opt('y', 0.25)), z, lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
  }
  let ms = 0;
  for (let k = 0; k < 40; k += 1) {
    clock.now += 1000 / 60;
    V.surveyEngine.step(state, values, env);
    px.fill(0);
    const t = performance.now();
    V.surveyEngine.render(state, values, px, palette, env);
    if (k >= 20) ms += performance.now() - t;
  }
  const file = path.join(out, `${view}-${N}-${process.argv.includes('--off') ? 'off-' : ''}${String(m).replace('.', '_')}.png`);
  png(file, px, CW, CH, Number(opt('by', 1)), GROUND);
  console.log(file, (ms / 20).toFixed(1), 'ms a picture');
}
