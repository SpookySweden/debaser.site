/*
 * NO BARS 2: WHOLE as OMEGA's own engine draws it (no browser), as PNGs at full size.
 *   node Temp/NO-BARS-2/still.cjs out-folder [--root folder] [--size 1920x1080,...] [--theme tigerbread-crumb,signal] [--at 0.3,0.6] [--n 460] [--minutes 60] [--bar 23] [--layer heat]
 * `--root`: another copy of the code (a `git archive` of main), for BEFORE. `--at`: shares of the cycle.
 */
'use strict';
const path = require('node:path');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const { engine, png, random } = require(path.join(path.resolve(opt('root', path.join(__dirname, '..', '..'))), 'Temp', 'THE-VIEW', 'load.cjs'));
const e = engine();
const { V, clock } = e;
const T = e.lib('theme.ts');
const values = { ...e.values({ minutes: Number(opt('minutes', 60)), detail: opt('detail', 'high') }), ...(opt('layer', '') ? { layer: opt('layer') } : {}) };
const CELL = Number(opt('cell', 4));
for (const size of opt('size', '1920x1080').split(',')) for (const theme of opt('theme', 'signal').split(',')) for (const f of opt('at', '0.5').split(',').map(Number)) {
  const [w, h] = size.split('x').map((v) => Math.ceil(Number(v) / CELL));
  const ground = T.themeGround(theme, true);
  const bar = Number(opt('bar', 0));
  const env = { w, h, pointer: null, solids: bar ? [{ x0: 0, y0: h - bar, x1: w, y1: h }] : [], random: random(7), ground };
  clock.now = e.moment(Number(opt('n', 460)), f, values.minutes) - 1700;
  const state = V.surveyEngine.init(env, values);
  const palette = T.themePalette(theme, 'cyclical', e.palette, true);
  const px = new Uint32Array(w * h);
  const run = (n) => { for (let k = 0; k < n; k += 1) { clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); } };
  run(3);
  V.surveyEngine.action(state, 'survey', values, env);
  for (let k = 0; k < 49; k += 1) { run(2); if (k > 28) { px.fill(0); V.surveyEngine.render(state, values, px, palette, env); } }
  const file = path.join(opt('out', process.argv[2]), `${size}-${theme}-${String(f).replace('.', '_')}.png`);
  png(file, px, w, h, Number(opt('by', CELL)), ground);
  console.log(file, V.charted(state) ? '' : 'NOT ON THE CHART');
}
