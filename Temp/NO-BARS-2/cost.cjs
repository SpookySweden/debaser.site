/*
 * NO BARS 2: what a picture of WHOLE costs, main's beside this one's, turn about in one process, so that both have the same machine and the same moment.
 *   node Temp/NO-BARS-2/cost.cjs <a copy of main's code> [--n 120]
 */
'use strict';
const path = require('node:path');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const COUNT = Number(opt('n', 120));
const sides = [path.resolve(process.argv[2]), path.join(__dirname, '..', '..')].map((root) => {
  const { engine, random } = require(path.join(root, 'Temp', 'THE-VIEW', 'load.cjs'));
  return { e: engine(), random };
});
const mid = (list) => list.slice().sort((a, b) => a - b)[list.length >> 1];
for (const [w, h] of opt('size', '480x270,600x323,860x360,250x350').split(',').map((s) => s.split('x').map(Number))) for (const f of opt('at', '0.01,0.15,0.5,0.78').split(',').map(Number)) {
  const runs = sides.map(({ e, random }) => {
    const values = e.values({ minutes: 60 });
    e.clock.now = e.moment(460, f, 60);
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: 0 };
    const state = e.V.surveyEngine.init(env, values);
    const px = new Uint32Array(w * h);
    const one = () => { e.clock.now += 33; e.V.surveyEngine.step(state, values, env); px.fill(0); const t = performance.now(); e.V.surveyEngine.render(state, values, px, e.palette, env); return performance.now() - t; };
    one();
    e.V.surveyEngine.action(state, 'survey', values, env);
    for (let k = 0; k < 100; k += 1) one();
    return { one, ms: [] };
  });
  for (let k = 0; k < COUNT; k += 1) for (const run of k % 2 ? runs : runs.slice().reverse()) run.ms.push(run.one());
  const [was, now] = runs.map((run) => mid(run.ms));
  console.log(`${w} by ${h}, f ${f}: main ${was.toFixed(2)} ms, new ${now.toFixed(2)} (${((now / was - 1) * 100).toFixed(0)} in 100)`);
}
