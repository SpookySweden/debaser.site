/*
 * NO BARS 2: what must not have changed, main's code beside this one's, cell for cell: the web at rest and closer in, all hours and ways of seeing; WHOLE in the crunch.
 *   node Temp/NO-BARS-2/same.cjs <a copy of main's code> [--part 1/4]: a quarter of it, for four at once
 */
'use strict';
const path = require('node:path');
const sides = [path.resolve(process.argv[2]), path.join(__dirname, '..', '..')].map((root) => {
  const { engine, random } = require(path.join(root, 'Temp', 'THE-VIEW', 'load.cjs'));
  const e = engine();
  // (WEIGHT lays its sheet by the machine's own clock, so many ms a picture: here whole at once, or no two runs are alike.)
  e.lib('seeing/weigh-web.ts').SLICE.now = () => 0;
  return { e, random };
});
let [pictures, wrong, turn] = [0, 0, 0];
const [mine, of] = (process.argv.includes('--part') ? process.argv[process.argv.indexOf('--part') + 1] : '1/1').split('/').map(Number);
const both = (name, shoot) => {
  if ((turn += 1) % of !== mine % of) return;
  const [a, b] = sides.map(shoot);
  a.forEach((was, k) => {
    pictures += 1;
    const off = was.reduce((n, c, i) => n + (c === b[k][i] ? 0 : 1), 0);
    if (off > 0) { wrong += 1; console.log(`${name}, picture ${k}: ${off} cells differ`); }
  });
};
const run = ({ e, random }, { f, w, h, layer, cam, whole, calm }) => {
  const values = { ...e.values({ minutes: 60, detail: 'medium' }), ...(layer ? { layer } : {}) };
  e.clock.now = e.moment(460, f, 60);
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.E.pixelFromHex('#2f1405'), still: calm === true };
  const state = e.V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const out = [];
  if (cam) Object.assign(state.cosmos.root, { roamed: true, cam: { ...cam }, camTo: { ...cam } });
  if (whole) e.V.surveyEngine.action(state, 'survey', values, env);
  for (let k = 0; k < (whole ? 100 : 12); k += 1) {
    e.clock.now += 33;
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    if (k % 4 === 3 && (!whole || k > 92)) out.push(px.slice());
  }
  return out;
};
const HOURS = [0.0015, 0.0035, 0.012, 0.03, 0.055, 0.07, 0.15, 0.5, 0.65, 0.78, 0.86, 0.95];
for (const f of HOURS) for (const [w, h] of [[480, 270], [250, 350]]) {
  both(`at rest, f ${f}, ${w} by ${h}`, (side) => run(side, { f, w, h }));
  for (const z of [1.6, 7, 30]) both(`closer (${z}), f ${f}, ${w} by ${h}`, (side) => run(side, { f, w, h, cam: { x: 0.07, y: 0.02, z, lift: 0 } }));
}
for (const layer of ['heat', 'gases', 'weight']) for (const f of [0.012, 0.15, 0.65]) both(`${layer}, f ${f}`, (side) => run(side, { f, w: 480, h: 270, layer }));
for (const calm of [false, true]) for (const f of [0.99, 0.998]) for (const [w, h] of [[480, 270], [600, 323]]) both(`WHOLE in the crunch, f ${f}, ${w} by ${h}`, (side) => run(side, { f, w, h, whole: true, calm }));
console.log(`${pictures} pictures, ${wrong} not the same`);
process.exit(wrong > 0 ? 1 : 0);
