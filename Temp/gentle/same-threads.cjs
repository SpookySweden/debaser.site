/*
 * THE MAP GATHERS GENTLY: the dust threads' slide (`cyclical/darkmatter.ts` drawTween) was written out to be quicker. The same cells, on the map as it was: every picture of 420, whole and resting, at
 * three hours of the cycle, a checkout of main beside this copy.
 *   node Temp/gentle/same-threads.cjs <a checkout of main>     [--plant] (a slide a hundredth short, which must be seen)
 */
'use strict';
const path = require('node:path');
const load = (root) => require(path.join(path.resolve(root), 'Temp/THE-VIEW/load.cjs'));
const { random } = load(path.join(__dirname, '..', '..'));
const [w, h] = [384, 216];
const plant = process.argv.includes('--plant');
const sides = [process.argv[2], path.join(__dirname, '..', '..')].map((root, n) => {
  const e = load(root).engine(n === 1 && plant ? (file, source) => source.replace('X = X0 + dx * e;', 'X = X0 + dx * e * 0.99;') : null);
  const { GENTLE } = e.lib('cyclical/rails.ts');
  if (GENTLE) GENTLE.on = false;
  return e;
});
let [cells, wrong, slid] = [0, 0, 0];
for (const view of ['whole', 'rest']) for (const minute of [9, 27, 41]) {
  const runs = sides.map((e) => {
    const V = e.V.surveyEngine;
    const values = e.values({ minutes: 60 });
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
    let now = (e.clock.now = e.moment(460, minute / 60, 60));
    const state = V.init(env, values);
    const px = new Uint32Array(w * h);
    if (view === 'whole') V.action(state, 'survey', values, env);
    return () => { e.clock.now = now += 1000 / 60; px.fill(0); V.step(state, values, env); V.render(state, values, px, e.palette, env); return px; };
  });
  let was = null;
  for (let k = 0; k < 420; k += 1) {
    const [a, b] = runs.map((one) => one());
    let off = 0;
    for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) off += 1;
    if (was !== null && was.some((c, i) => c !== a[i])) slid += 1;
    was = a.slice();
    cells += a.length;
    wrong += off;
  }
}
console.log(`${wrong === 0 && slid > 500 ? 'ok ' : 'RED'} ${cells} cells of 2520 pictures (${slid} unlike the one before): ${wrong} differ`);
process.exit(wrong === 0 && slid > 500 ? 0 : 1);
