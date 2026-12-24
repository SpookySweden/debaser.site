/*
 * THE BLACK ENDING's rise, looked at: a still at each of some minutes, in some universes, and how many lights are up, beside how many the crunch begins with.
 *   node Temp/black-ending/rise.cjs <folder for the stills> [--n 420] [--view whole|rest] [--at 56,56.75,57.5,58.25]
 */
'use strict';
const path = require('node:path');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const { engine, random, png } = require('../THE-VIEW/load.cjs');
const [w, h] = [478, 270];
const e = engine();
Object.assign(e.lib('cyclical/drawing-in.ts').DRAWN, { on: true, from: 0 });
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const [n, view] = [Number(arg('n', 420)), arg('view', 'whole')];
const V = e.V.surveyEngine;
const values = e.values({ minutes: 60 });
const env = { w, h, pointer: null, solids: [{ x0: 0, x1: w, y0: 0, y1: 9 }, { x0: 0, x1: w, y0: h - 11, y1: h }], random: random(7), ground: GROUND };
e.clock.now = e.moment(n, 55 / 60, 60);
const state = V.init(env, values);
const px = new Uint32Array(w * h);
const steps = (k) => { for (let j = 0; j < k; j += 1) { e.clock.now += 1000 / 60; V.step(state, values, env); } };
if (view === 'whole') { V.action(state, 'survey', values, env); steps(120); }
for (const m of [...arg('at', '56,56.75,57.5,58.25').split(',').map(Number), 0.978 * 60 + 1e-6]) {
  e.clock.now = e.moment(n, m / 60, 60) - 50;
  steps(3);
  px.fill(0);
  V.render(state, values, px, e.palette, env);
  png(path.join(process.argv[2], `${n}-${view}-${m.toFixed(2).replace('.', '_')}.png`), px, w, h, 3, GROUND);
  console.log(n, view, m.toFixed(2), px.reduce((k, p) => k + (p !== 0 && p !== GROUND ? 1 : 0), 0), 'lit');
}
