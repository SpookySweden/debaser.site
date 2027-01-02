/*
 * THE ENDING OF 26 DECEMBER (`MASS` with `ONE_HOLE`), moments of it as PNGs by whichever state of the site this file lies in (it asks for nothing that came later), so that an old state and today's can be held side by side.
 *   node Temp/ending/as-december.cjs <out> <name> --n 456 --at 46,47.46667,47.8,50.2 [--w 480 --h 270 --by 4] [--view rest|whole] [--frames 30] [--minutes 10]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [out, name] = process.argv.slice(2);
const [W, H, N, MIN, frames] = [Number(opt('w', 480)), Number(opt('h', 270)), Number(opt('n', 456)), Number(opt('minutes', 10)), Number(opt('frames', 30))];
const e = engine(null, { watch: 'real' });
const law = e.lib('cyclical/drawing-in.ts');
law.DRAWN.from = 0;
law.MASS.on = true;
e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
const ground = e.lib('theme.ts').themeGround('signal', true);
fs.mkdirSync(out, { recursive: true });
const values = e.values({ minutes: MIN });
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground };
for (const m of opt('at', '46,47.46667,47.8,50.2').split(',').map(Number)) {
  e.clock.now = e.moment(N, m / 60, MIN) - frames * (1000 / 60);
  const state = e.V.surveyEngine.init(env, values);
  if (opt('view', 'rest') === 'whole') e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const px = new Uint32Array(W * H);
  const spent = [];
  for (let k = 0; k < frames; k += 1) {
    e.clock.now += 1000 / 60;
    const t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    spent.push(performance.now() - t);
  }
  const at = Math.round(m * 60);
  const file = `${name}-${N}-${Math.floor(at / 60)}-${String(at % 60).padStart(2, '0')}.png`;
  png(path.join(out, file), px, W, H, Number(opt('by', 4)), ground);
  spent.sort((a, b) => a - b);
  console.log(file, `${spent[spent.length >> 1].toFixed(1)} ms a picture (middle of ${frames}, no helper threads)`);
}
