/*
 * One still of the fabric, moved by a law of place and minute. By formula, about ten seconds.
 *   node Temp/WHOLE/warped.cjs <out.png> --law <file.cjs> --minute 44 [--span 1] [--center 0.5:0.25] [--cells 600] [--by 3] [--look lived|woven] [--around 1] [--n 456] [--tall 0.5]
 * The law: `module.exports = (x, y, minute) => ({ x, y, there: 1, red: 0, dim: 1 })`. Places in map widths: the map is x 0 to 1, y 0 to 0.5; outside it the fabric goes on.
 * It gives where that piece of cloth stands now; `there`: how much of it is still seen (0 none); `red`: how far to red (0 to 1); `dim`: its light (1 as it is).
 * How bright it looks follows by itself: cloth drawn out is thinner, cloth drawn together is thicker. `--span`: how many map widths the picture is wide; `--around`: how many maps beyond its sides are asked too.
 * The scale of light is that of the still map at 27:00, so pictures of several minutes go together. What the live site's holes take is left out: only the law takes.
 */
'use strict';
const path = require('node:path');
const { lib, png } = require('../THE-VIEW/load.cjs');
const B = require('./fabric.cjs');
const P = require('./paint.cjs');
const F = lib('cyclical/fate.ts');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], minute = Number(opt('minute', 27)), n = Number(opt('n', 456)), span = Number(opt('span', 1)), [cx, cy] = opt('center', '0.5:0.25').split(':').map(Number), w = Number(opt('cells', 600)), h = Math.round(w * Number(opt('tall', 0.5))), look = opt('look', 'lived'), around = Number(opt('around', 1)), NX = Number(opt('dots', 1024)), NY = NX / 2;
const law = opt('law', '') ? require(path.resolve(opt('law', ''))) : (x, y) => ({ x, y });
const cycle = B.R.makeCycle(0, n); B.KNOT.on = false;
let fine = null; B.gather(cycle, { NX, steps: 16, when: [0.18], hairs: { only: true, more: 2.2, from: 25 }, stick: 8 }, (_, d) => { fine = { NX, NY, x: d.x, y: d.y }; });
/** The cloth at a minute: where each dot stands, and the life of what burns there (taken or not). */
function cloth(m) {
  const f = m / 60, dots = B.onTheMap(cycle, fine, 0.2 * (0.4 + 0.6 * B.C.growthAt(f))); B.drawTogether(dots);
  const { cols, rows } = cycle.matter, burn = B.reader(Float32Array.from(cycle.ignite, (v, i) => (f > v ? (F.burnAt((f - v) / cycle.tau[i]) * 0.05) / cycle.tau[i] : 0)), cols, rows), left = B.reader(Float32Array.from(cycle.ignite, (v, i) => (f > v ? F.leftAt((f - v) / cycle.tau[i]) : 1)), cols, rows), N = NX * NY, what = { there: new Float32Array(N).fill(1), light: new Float32Array(N), left: new Float32Array(N) };
  for (let i = 0; i < N; i += 1) { const u = ((i % NX) + 0.5) / NX, v = (((i / NX) | 0) + 0.5) / NY; what.light[i] = burn(u, v); what.left[i] = left(u, v); }
  return { dots, what };
}
const dressed = (m, open) => { m.gas = P.skirts(m, open).gas; m.about = P.soft(m.mass, m.w, m.h, Math.max(1, Math.round(m.w * 0.0045)), open); return m; };
const still = cloth(27), scale = P.scaleOf(P.cellsOf(dressed(B.lay(still.dots, still.what, 1200, 600), false), 600, 300));
const { dots, what } = minute === 27 ? still : cloth(minute), W = w * 2, H = h * 2, sum = { w: W, h: H, mass: new Float32Array(W * H), heat: new Float32Array(W * H), light: new Float32Array(W * H), left: new Float32Array(W * H) };
const half = span / 2, tall = (span * h) / w / 2, CX = NX + 1, CY = NY + 1, N = CX * CY;
for (let ty = Math.floor((cy - tall) / 0.5) - around; ty <= Math.floor((cy + tall) / 0.5) + around; ty += 1) for (let tx = Math.floor(cx - half) - around; tx <= Math.floor(cx + half) + around; tx += 1) {
  const d = { NX: CX, NY: CY, x: new Float64Array(N), y: new Float64Array(N), vx: new Float32Array(N), vy: new Float32Array(N), hot: new Float32Array(N) }, a = { there: new Float32Array(N), light: new Float32Array(N), left: new Float32Array(N) };
  for (let r = 0; r < CY; r += 1) for (let c = 0; c < CX; c += 1) {
    const i = r * CX + c, j = (r % NY) * NX + (c % NX), qx = (c + 0.5) / NX, qy = ((r + 0.5) / NY) * 0.5, x = qx + B.near(dots.x[j] - qx, 1) + tx, y = qy + B.near(dots.y[j] - qy, 0.5) + ty * 0.5, o = law(x, y, minute), dim = o.dim ?? 1;
    d.x[i] = o.x; d.y[i] = o.y; d.vx[i] = dots.vx[j]; d.vy[i] = dots.vy[j]; d.hot[i] = dots.hot[j]; a.there[i] = (o.there ?? 1) * dim; a.light[i] = what.light[j] * dim; a.left[i] = what.left[j] * (1 - (o.red ?? 0));
  }
  const one = B.lay(d, a, W, H, { cx, cy, span, side: CX / NX, sideY: (CY / NY) * 0.5, open: true, flat: true });
  for (let i = 0; i < sum.mass.length; i += 1) { const p = sum.mass[i], q = one.mass[i]; if (q > 0) sum.heat[i] = (sum.heat[i] * p + one.heat[i] * q) / (p + q); sum.mass[i] += q; sum.light[i] += one.light[i]; sum.left[i] += one.left[i]; }
}
png(out, P.paint(P.cellsOf(dressed(sum, true), w, h), look, P.GROUNDS.signal, { at: scale }), w, h, Number(opt('by', 3)));
console.log(out);
