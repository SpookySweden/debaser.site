/*
 * THE MAP GATHERS GENTLY, for the gaming PC: a picture (step and render) of the map as it was and as it is, in turns, the whole universe (W) and the resting view, at 27:00. About a minute.
 *   node Temp/gentle/laptop.cjs      (nothing else running)      [--cycle 505] [--minute 27] [--screen 480x270] [--same] (the old map twice: how far apart two equal things measure here)
 * For each view, three rounds, each on a sky of its own, the two taking turns picture by picture. ms: the middle picture / one in twenty is slower / one in a hundred / the worst; then the slowest
 * twentieth by what the picture did beside its usual work. It judges nothing. The switch is set here, whatever the site has.
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [w, h] = arg('--screen', '480x270').split('x').map(Number);
const [cycle, minute] = [Number(arg('--cycle', 505)), Number(arg('--minute', 27))];
const [ROUNDS, PICTURES, WARM] = [3, 330, 120];
const at = (list, q) => list[Math.min(list.length - 1, Math.floor(q * list.length))];

// An engine each, so neither's lists or code are the other's.
const sides = [['as it was', false], ['gathering gently', !process.argv.includes('--same')]].map(([name, on]) => {
  const e = engine();
  Object.assign(e.lib('cyclical/rails.ts').GENTLE, { on, from: 0 });
  return { name, e };
});
/** A sky at the moment, warm; `one()`: the next picture, its ms, and which slice of the web it moved. */
function sky({ e }, view, seed) {
  const V = e.V.surveyEngine;
  const values = e.values({ minutes: 60 });
  const env = { w, h, pointer: null, solids: [], random: random(seed), ground: e.lib('theme.ts').themeGround('signal', true) };
  e.clock.now = e.moment(cycle, minute / 60, 60);
  const state = V.init(env, values);
  const px = new Uint32Array(w * h);
  if (view === 'whole') V.action(state, 'survey', values, env);
  let now = e.clock.now;
  const one = () => {
    e.clock.now = now += 1000 / 60;
    px.fill(0);
    const from = performance.now();
    V.step(state, values, env);
    const mid = performance.now();
    V.render(state, values, px, e.palette, env);
    return { ms: performance.now() - from, step: mid - from };
  };
  for (let k = 0; k < WARM; k += 1) one();
  return one;
}
for (const view of ['whole', 'rest']) {
  const all = sides.map(() => []);
  for (let round = 0; round < ROUNDS; round += 1) {
    const skies = sides.map((side) => sky(side, view, 7 + round));
    for (let k = 0; k < PICTURES; k += 1) for (const n of k % 2 ? [0, 1] : [1, 0]) all[n].push({ ...skies[n](), k });
  }
  console.log(`\n${view === 'whole' ? 'THE WHOLE UNIVERSE' : 'AT REST'}, ${minute}:00 of hour ${cycle}, ${w} by ${h}      middle     95 in 100     99 in 100     worst   (of which moving the web, middle)`);
  const figures = all.map((list) => { const ms = list.map((p) => p.ms).sort((a, b) => a - b); return [at(ms, 0.5), at(ms, 0.95), at(ms, 0.99), ms[ms.length - 1], at(list.map((p) => p.step).sort((a, b) => a - b), 0.5)]; });
  sides.forEach((side, n) => console.log(`  ${side.name.padEnd(40)}${figures[n].map((v) => v.toFixed(2).padStart(11)).join('  ')}`));
  console.log(`  ${'more, in 100'.padEnd(40)}${figures[0].map((v, k) => (100 * (figures[1][k] / v - 1)).toFixed(0).padStart(11)).join('  ')}`);
}
