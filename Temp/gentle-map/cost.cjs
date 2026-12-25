/*
 * THE MAP GATHERS GENTLY: what it costs, against a checkout of main: a cycle made, and a picture (step and render) of the whole view and the resting one.
 *   node Temp/gentle-map/cost.cjs <a checkout of main>      [--off] (the switch off: how far apart two equal things measure)    (run with nothing beside it: about a minute)
 * The two take turns, so a busy moment falls on both.
 */
'use strict';
const path = require('node:path');
const load = (root) => require(path.join(path.resolve(root), 'Temp/THE-VIEW/load.cjs'));
const { random } = load(path.join(__dirname, '..', '..'));
const [w, h] = [480, 270];
const mid = (list, q = 0.5) => list.slice().sort((a, b) => a - b)[Math.floor(q * list.length)];
const trees = [process.argv[2], path.join(__dirname, '..', '..')].map((root) => {
  const e = load(root).engine();
  const R = e.lib('cyclical/rails.ts');
  if (R.GENTLE) Object.assign(R.GENTLE, { on: !process.argv.includes('--off'), from: 0 });
  return { e, R, made: [] };
});
for (let n = 400; n < 436; n += 1) for (const t of n % 2 ? trees : [...trees].reverse()) {
  const from = performance.now();
  t.R.makeCycle(0, n);
  if (n > 405) t.made.push(performance.now() - from);
}
console.log(`a cycle made: main ${mid(trees[0].made).toFixed(0)} ms (90 in 100: ${mid(trees[0].made, 0.9).toFixed(0)}), gently ${mid(trees[1].made).toFixed(0)} (${mid(trees[1].made, 0.9).toFixed(0)})`);
for (const view of ['whole', 'rest']) for (const m of [10, 27, 42]) {
  const runs = trees.map(({ e }) => {
    const V = e.V.surveyEngine;
    const values = e.values({ minutes: 60 });
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
    e.clock.now = e.moment(460, m / 60, 60);
    const state = V.init(env, values);
    const px = new Uint32Array(w * h);
    const one = () => { e.clock.now += 33; V.step(state, values, env); px.fill(0); V.render(state, values, px, e.palette, env); };
    if (view === 'whole') V.action(state, 'survey', values, env);
    for (let k = 0; k < 90; k += 1) one();
    return { one, ms: [] };
  });
  for (let k = 0; k < 240; k += 1) for (const r of k % 2 ? runs : [...runs].reverse()) { const from = performance.now(); r.one(); r.ms.push(performance.now() - from); }
  console.log(`${view} at ${m}:00: main ${mid(runs[0].ms).toFixed(2)} ms (95: ${mid(runs[0].ms, 0.95).toFixed(2)}), gently ${mid(runs[1].ms).toFixed(2)} (95: ${mid(runs[1].ms, 0.95).toFixed(2)})`);
}
