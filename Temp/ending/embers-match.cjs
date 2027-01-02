/*
 * THE EMBERS beside the film: how bright the rings of the holes in sight are, by this state of the site and by the one the film was made with.
 *   node Temp/ending/embers-match.cjs <folder> now [--lights 0,0.3,0.5,0.7,1]   (writes which holes there are, and the pictures)
 *   node Temp/ending/embers-match.cjs <folder> was                              (the same holes, by the state this file lies in)
 * A ring: what of the picture lies from 1.05 to 4 half widths off a hole's middle and is redder than it is blue. Its light: the sum of it over the ring's cells.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [out, who] = process.argv.slice(2);
const [W, H, N] = [480, 270, Number(opt('n', 456))];
fs.mkdirSync(out, { recursive: true });
const e = engine(null, { watch: 'real' });
const law = e.lib('cyclical/drawing-in.ts');
law.DRAWN.from = 0;
law.MASS.on = true;
const O = e.lib('cyclical/one-hole.ts');
O.ONE_HOLE.on = true;
const M = e.lib('cyclical/one-hole-map.ts');
const ground = e.lib('theme.ts').themeGround('signal', true);
const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground };
const values = e.values({ minutes: 10 });
const px = new Uint32Array(W * H);
const file = path.join(out, `holes-${N}.json`);
const list = who === 'now' ? {} : JSON.parse(fs.readFileSync(file, 'utf8'));
const draw = (m) => {
  e.clock.now = e.moment(N, m / 60, 10) - 200;
  const state = e.V.surveyEngine.init(env, values);
  for (let k = 0; k < 12; k += 1) { e.clock.now += 1000 / 60; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); }
};
const light = ({ x, y, r }) => {
  let sum = 0;
  for (let b = Math.max(0, Math.floor(y - 4 * r)); b < Math.min(H, y + 4 * r); b += 1) for (let a = Math.max(0, Math.floor(x - 4 * r)); a < Math.min(W, x + 4 * r); a += 1) {
    const d = Math.hypot(a + 0.5 - x, b + 0.5 - y) / r;
    const c = px[b * W + a];
    const [red, green, blue] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    if (d >= 1.05 && d <= 4 && red > 30 && red > 1.5 * blue) sum += 0.3 * red + 0.59 * green + 0.11 * blue;
  }
  return sum / 1000;
};
for (const m of opt('at', '46,47.8,49,50.2').split(',').map(Number)) for (const of of who === 'now' ? opt('lights', '0,0.3,0.5,0.7,1').split(',').map(Number) : [-1]) {
  if (of >= 0 && O.EMBER !== undefined) O.EMBER.light = of;
  draw(m);
  if (who === 'now') list[m] = M.LAST.shown.flatMap((one) => one.rings.map(({ hole: { x, y, r, tide } }) => ({ x, y, r, tide }))).filter(({ x, y, r }) => r > 4 && x > 0 && x < W && y > 0 && y < H);
  const all = list[m].map(light);
  console.log(`EMBER ${who}${of >= 0 ? ` ${of}` : ''} ${N} ${m}: all ${all.reduce((a, b) => a + b, 0).toFixed(0)} | ${all.map((v, k) => `${v.toFixed(1)}${list[m][k].tide === undefined ? '' : `(${list[m][k].tide.toFixed(2)})`}`).join(' ')}`);
  png(path.join(out, `${who}${of >= 0 ? `-${of}` : ''}-${N}-${String(m).replace('.', '_')}.png`), px, W, H, 4, ground);
}
if (who === 'now') fs.writeFileSync(file, JSON.stringify(list));
