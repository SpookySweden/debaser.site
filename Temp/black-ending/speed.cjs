/*
 * THE BLACK ENDING: how long a step and a picture take in the black and in the rise, against the branch before (a pointer only: the laptop is the judge).
 * TO TIME 57:30 IN WHOLE ON A LAPTOP: this same line there; read its row 57.5 (WHOLE, a 60-minute cycle; "first" is the one picture that gathers the lights).
 *   node Temp/black-ending/speed.cjs <a checkout of the branch before>
 */
'use strict';
const path = require('node:path');
const [w, h] = [600, 323];
const dirs = [path.resolve(process.argv[2]), path.join(__dirname, '..', '..')];
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1].toFixed(1);
const skies = dirs.map((dir) => {
  const { engine, random } = require(path.join(dir, 'Temp/THE-VIEW/load.cjs'));
  const e = engine();
  Object.assign(e.lib('cyclical/drawing-in.ts').DRAWN, { on: true, from: 0 });
  return (m) => {
    const values = e.values({ minutes: 60 });
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
    e.clock.now = e.moment(460, m / 60, 60);
    const V = e.V.surveyEngine;
    const state = V.init(env, values);
    V.action(state, 'survey', values, env);
    const px = new Uint32Array(w * h);
    const times = [];
    for (let k = 0; k < 220; k += 1) {
      e.clock.now += 1000 / 60;
      const t = process.hrtime.bigint();
      V.step(state, values, env);
      px.fill(0);
      V.render(state, values, px, e.palette, env);
      if (k >= 120) times.push(Number(process.hrtime.bigint() - t) / 1e6);
    }
    // (And with the lights to be gathered anew, as the first picture of the rise and every one after a move has them.)
    const first = [];
    for (let k = 0; k < 20; k += 1) {
      state.cosmos.rise = undefined;
      px.fill(0);
      const t = process.hrtime.bigint();
      V.render(state, values, px, e.palette, env);
      first.push(Number(process.hrtime.bigint() - t) / 1e6);
    }
    return { times, first };
  };
});
for (const m of [53, 55.9, 57.5, 58.4, 58.75]) {
  const sums = [[], []];
  const firsts = [[], []];
  for (let turn = 0; turn < 2; turn += 1) skies.forEach((sky, j) => { const { times, first } = sky(m); sums[j].push(...times); firsts[j].push(...first); });
  console.log(`${m}: before ${middle(sums[0])} ms, now ${middle(sums[1])} ms (first ${middle(firsts[1])} ms)`);
}
