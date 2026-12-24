/* NO BARS 2: what a picture of WHOLE costs, main's and this one's, turn about in one process each. node Temp/NO-BARS-2/cost.cjs [--root folder] */
'use strict';
const path = require('node:path');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const { engine, random } = require(path.join(path.resolve(opt('root', path.join(__dirname, '..', '..'))), 'Temp', 'THE-VIEW', 'load.cjs'));
const e = engine();
const { V, clock, palette } = e;
for (const [w, h] of [[480, 270], [860, 360]]) for (const f of [0.01, 0.5, 0.78]) {
  const values = e.values({ minutes: 60 });
  clock.now = e.moment(460, f, 60);
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: 0 };
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const one = () => { clock.now += 33; V.surveyEngine.step(state, values, env); px.fill(0); const t = performance.now(); V.surveyEngine.render(state, values, px, palette, env); return performance.now() - t; };
  for (let k = 0; k < 4; k += 1) one();
  V.surveyEngine.action(state, 'survey', values, env);
  const way = Array.from({ length: 40 }, one);
  const ms = Array.from({ length: 80 }, one).sort((a, b) => a - b);
  console.log(`${w} by ${h}, f ${f}: ${ms[40].toFixed(1)} ms a picture, 95th ${ms[76].toFixed(1)}; the way's worst ${Math.max(...way).toFixed(0)}`);
}
