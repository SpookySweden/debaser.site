/*
 * THE DRAWING IN: how long a step and a picture of the web take, the law off and on by turns, on whatever machine this is (a pointer only: the laptop is the judge).
 *   node Temp/drawing-in-fates/speed.cjs
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const e = engine();
const { DRAWN } = e.lib('cyclical/drawing-in.ts');
const R = e.lib('cyclical/rails.ts');
const [w, h] = [600, 323];
const ground = e.lib('theme.ts').themeGround('signal', true);
const values = e.values({ minutes: 60 });
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1].toFixed(1);
const at = (on, m) => {
  Object.assign(DRAWN, { on, from: 0 });
  const env = { w, h, pointer: null, solids: [], random: random(7), ground };
  e.clock.now = e.moment(436, m / 60, 60);
  const state = e.V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const times = [];
  for (let k = 0; k < 160; k += 1) {
    e.clock.now += 1000 / 60;
    const t = performance.now();
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    if (k >= 60) times.push(performance.now() - t);
  }
  return times;
};
at(false, 32); at(true, 40);
for (const m of [32, 36, 40, 44, 46]) {
  const got = { false: [], true: [] };
  for (let turn = 0; turn < 3; turn += 1) for (const on of [false, true]) got[on].push(...at(on, m));
  console.log(`minute ${m}: off ${middle(got.false)} ms, on ${middle(got.true)} ms`);
}
const made = { false: [], true: [] };
for (let n = 500; n < 512; n += 1) for (const on of [false, true]) {
  Object.assign(DRAWN, { on, from: 0 });
  const t = performance.now();
  R.makeCycle(0, n, { detail: 'high' });
  made[on].push(performance.now() - t);
}
console.log(`a universe made: off ${middle(made.false)} ms, on ${middle(made.true)} ms`);
