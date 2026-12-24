/*
 * The sheet named SCALE: 46:00 at four widths of view, and under each how wide the view is and how wide the dark is.
 *   node Temp/GREAT-HORIZON/scale.cjs <out.png> [--n 420] [--at 46]
 */
'use strict';
const fs = require('node:fs');
const { side, SKY, HERE, clock, shown } = require('./side.cjs');
const { inside } = require('./inside.cjs');
const { letter } = require('./still.cjs');
const arg = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [OUT] = process.argv.slice(2);
const [n, m] = [Number(arg('n', 420)), Number(arg('at', 46))];
const f = m / 60;
const run = (s, cam) => { for (let k = 45; k >= 0; k -= 1) s.at(f - k / 9000, cam, k === 45 ? 4 : 2); return Uint32Array.from(shown(s.px)); };
const whole = side(HERE, { n, view: 'whole', from: f - 0.01 });
const pictures = [run(whole, null)];
// Nearer: on the edge itself, half way up the map; then on a spiral just ahead of it.
const web = side(HERE, { n, view: 'rest', from: f - 0.01 });
const { D, state, e } = web;
const cycle = state.cosmos.cycle;
const { bandAt } = e.lib('cyclical/rim-look.ts');
const P = e.lib('cyclical/places.ts');
const places = P.placesOf(cycle);
web.at(f, null);
const band = bandAt(cycle, f);
const r = state.cosmos.rails;
let [dot, best] = [-1, Infinity];
for (let i = 0; i < cycle.matter.n; i += 1) {
  if (r.matterIn[i] === 1 || cycle.by[i] !== 1 || !(f > band.from[i])) continue;
  if (P.KIND_IDS[places.kind[P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i])]] !== 'spiral') continue;
  // (Half way through its going, near the middle row.)
  const off = Math.abs((cycle.swallow[i] - f) / (cycle.swallow[i] - band.from[i]) - 0.75) + 2 * Math.abs(r.matterY[i] - 0.25);
  if (off < best) [dot, best] = [i, off];
}
const { dotAt, spreadOf } = e.S;
const over = (z) => (st) => { const c = st.cosmos; const by = D.slideOf(c.cycle, c.rails.f); return { x: (((c.rails.matterX[dot] + by[0]) % 1) + 1) % 1, y: (((c.rails.matterY[dot] + by[1]) % 0.5) + 0.5) % 0.5, z, lift: e.lib('cyclical/lift.ts').liftsOf(c.cycle).lift[dot] }; };
const LY = 93e9;
const wide = [LY];
for (const z of [8, 48]) {
  pictures.push(run(web, over(z)));
  wide.push(LY / z);
}
pictures.push(run(inside(HERE, { n, from: f - 0.01 }), null));
const say = (ly) => (ly >= 1e9 ? `${Math.round(ly / 1e9)} BILLION LIGHT-YEARS` : `${Math.round(ly / 1e7) * 10} MILLION LIGHT-YEARS`);
const titles = [
  ['THE WHOLE MAP', `THE VIEW: ${say(wide[0])} WIDE`],
  ['ZOOM 8', `THE VIEW: ${say(wide[1])} WIDE`],
  ['ZOOM 48: NO EDGE, ALL OF IT DIMS', `THE VIEW: ${say(wide[2])} WIDE`],
  ['INSIDE A SPIRAL, TOWARD THE DARK', 'THE VIEW: 84 DEGREES OF THE SKY'],
];
const [w, h, GAP, by] = [SKY.w, SKY.tall, 6, 2];
const FOOT = 72;
const row = 2 * w + GAP;
const tall = 2 * (h + FOOT);
const all = new Uint32Array(row * tall).fill(0xff202020);
const words = [[`SCALE   ${clock(f)}`, '(w-tw)/2', 14, 72, '0xFFD82C']];
pictures.forEach((px, k) => {
  const [x0, y0] = [(k % 2) * (w + GAP), Math.floor(k / 2) * (h + FOOT)];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) all[(y0 + y) * row + x0 + x] = px[y * w + x] || whole.GROUND;
  const [tx, ty] = [x0 * by + 14, 104 + (y0 + h) * by];
  words.push([titles[k][0], tx, ty + 8, 34, 'white'], [titles[k][1], tx, ty + 52, 32, 'white'], ['THE DARK: MORE THAN 3 MAPS WIDE', tx, ty + 96, 34, '0xFFD82C']);
});
whole.png(`${OUT}.tmp.png`, all, row, tall, by);
letter(`${OUT}.tmp.png`, OUT, words, 104);
fs.rmSync(`${OUT}.tmp.png`);
console.log('spiral', dot, 'lit', pictures.map((p) => p.reduce((q, c) => q + (c !== 0 && c !== whole.GROUND ? 1 : 0), 0)).join(' '), 'drawn at', JSON.stringify(dotAt(state.cosmos, dot, web.env)));
