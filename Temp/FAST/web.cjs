/*
 * PROOF 1, the web of the whole: gravity in steps (THE WHOLE's `gather`), the formula it means to go live with (`onTheMap`), and the hull (`hull.cjs`), from the same ripples.
 *   node Temp/FAST/web.cjs <out folder> [--dots 1024] [--sides steps,formula,hull] [--steps 40] [--keep 0.12] [--times 3] [--w 1200] [--cells 432]
 * Times are the middle of `--times` runs, each side in turns. Pictures: one tone scale, the steps' own.
 */
'use strict';
const fs = require('node:fs');
const B = require('../WHOLE/fabric.cjs'), P = require('../WHOLE/paint.cjs');
const { png } = require('../THE-VIEW/load.cjs');
const { gatherAtOnce } = require('./hull.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), NX = Number(opt('dots', 1024)), NY = NX / 2, w = Number(opt('w', 1200)), cells = Number(opt('cells', 432)), times = Number(opt('times', 3));
const minute = Number(opt('minute', 27)), f = minute / 60, growth = Number(opt('gain', 0.2)) * (0.4 + 0.6 * B.C.growthAt(f)), sides = opt('sides', 'steps,formula,hull').split(',');
const more = Number(opt('more', 2.2)), hairs = { more, from: 25 }, steps = Number(opt('steps', 40)), keep = Number(opt('keep', 0.12));
fs.mkdirSync(out, { recursive: true });
const now = () => performance.now(), cycle = B.R.makeCycle(0, n), amp = B.R.AMP.base * cycle.constants.gravity;
const what = B.carried(cycle, f, NX, NY), took = {}, clock = (side, part, from) => { (took[`${side}: ${part}`] ??= []).push(now() - from); };

/** The hull's side whole: ripples to potential (one transform back), the hull, places. */
function hullOf() {
  let t = now(); const F = B.finerRipples(cycle, NX, NY, hairs); clock('hull', 'its ripples (once a cycle)', t);
  t = now(); const { re, im } = F;
  for (let y = 0; y < NY; y += 1) { const ky = (2 * Math.PI * (y < NY / 2 ? y : y - NY)) / B.H; for (let x = 0; x < NX; x += 1) { const kx = 2 * Math.PI * (x < NX / 2 ? x : x - NX), i = y * NX + x, k2 = kx * kx + ky * ky, q = k2 === 0 || x === NX / 2 || y === NY / 2 ? 0 : 1 / k2; re[i] *= q; im[i] *= q; } }
  B.fft(re, im, NX, NY, true); clock('hull', 'their potential (once a cycle)', t);
  t = now(); const by = growth * amp * NX * NX, T = new Float64Array(NX * NY); for (let i = 0; i < T.length; i += 1) T[i] = by * re[i];
  const g = gatherAtOnce(T, NX, NY, { R: 64, keep }), x = new Float32Array(T.length), y = new Float32Array(T.length), vx = new Float32Array(T.length), vy = new Float32Array(T.length), hot = new Float32Array(T.length), back = 1 / (NX * growth);
  for (let i = 0; i < x.length; i += 1) { x[i] = B.fold(((i % NX) + 0.5 + g.dx[i]) / NX, 1); y[i] = B.fold((((i / NX) | 0) + 0.5 + g.dy[i]) / NX, B.H); vx[i] = g.dx[i] * back; vy[i] = g.dy[i] * back; hot[i] = g.hot[i] * back * back; }
  clock('hull', 'every place at one moment', t);
  return { NX, NY, x, y, vx, vy, hot };
}
function stepsOf() { let got = null; const t = now(); B.gather(cycle, { NX, when: [growth], hairs, steps, stick: 8 }, (_, d) => { got = d; }); clock('steps', `every place at one moment, ${steps} steps`, t); return got; }
function formulaOf() {
  let fine = null, t = now(); B.gather(cycle, { NX, when: [0.18], steps: 16, hairs: { only: true, more, from: 25 }, stick: 4 }, (_, d) => { fine = { NX, NY: d.NY, x: d.x, y: d.y }; }); clock('formula', 'the finest gather, 16 steps (once a cycle)', t);
  t = now(); const d = B.onTheMap(cycle, fine, growth); B.drawTogether(d); clock('formula', 'every place at one moment', t); return d;
}
const made = {}, run = { steps: stepsOf, formula: formulaOf, hull: hullOf };
for (let k = 0; k < times; k += 1) for (const s of sides) { if (s === 'steps' && k > 0 && process.argv.includes('--once')) continue; made[s] = run[s](); }
/* How far the map's own dots would go to stand on the hull's threads: by the map's gentle law (nothing drawn together), against the hull, in hundredths of the width. */
if (made.hull) { const even = { NX, NY, x: Float32Array.from({ length: NX * NY }, (_, i) => ((i % NX) + 0.5) / NX), y: Float32Array.from({ length: NX * NY }, (_, i) => ((((i / NX) | 0) + 0.5) / NY) * 0.5) }, m = B.onTheMap(cycle, even, growth), a = []; for (let i = 0; i < NX * NY; i += 7) a.push(100 * Math.hypot(B.near(m.x[i] - made.hull.x[i], 1), B.near(m.y[i] - made.hull.y[i], 0.5))); a.sort((p, q) => p - q); console.log(`the map's law to the hull: half within ${a[a.length >> 1].toFixed(2)}, nine in ten ${a[(a.length * 0.9) | 0].toFixed(2)}, 99 in 100 ${a[(a.length * 0.99) | 0].toFixed(2)} hundredths of the width; more than 0.8: ${((100 * a.filter((v) => v > 0.8).length) / a.length).toFixed(1)} in 100`); }
const maps = {};
for (const s of sides) { const t = now(); maps[s] = B.lay(made[s], what, w, w / 2); clock(s, `laid on ${w} x ${w / 2}`, t); }
for (const [k, v] of Object.entries(took)) { const s = [...v].sort((a, b) => a - b); console.log(`${k}: ${s[s.length >> 1].toFixed(1)} ms (${s.map((q) => q.toFixed(0)).join(' ')})`); }

/* How like: the thickness on the drawn cells, by its log, moved about by as much as fits best (threads may lie a hair aside). */
const seen = {};
for (const s of sides) { const m = maps[s]; m.gas = P.skirts(m).gas; m.about = P.soft(m.mass, m.w, m.h, Math.round(m.w * 0.0045)); seen[s] = P.cellsOf(m, cells, cells / 2); }
const first = sides[0], scale = P.scaleOf(seen[first]);
const like = (a, b, r) => { const A = P.soft(a.mass, cells, cells / 2, r).map((v) => Math.log2(v + 0.05)), C = P.soft(b.mass, cells, cells / 2, r).map((v) => Math.log2(v + 0.05)); let sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; const N = A.length; for (let i = 0; i < N; i += 1) { sa += A[i]; sb += C[i]; aa += A[i] ** 2; bb += C[i] ** 2; ab += A[i] * C[i]; } return (ab - (sa * sb) / N) / Math.sqrt((aa - (sa * sa) / N) * (bb - (sb * sb) / N)); };
const spread = (c) => { const s = Float32Array.from(c.mass).sort(); return [0.1, 0.5, 0.9, 0.99, 0.999].map((q) => s[Math.floor(q * s.length)].toFixed(2)).join(' '); };
for (const s of sides) { console.log(`${s}: like the ${first} ${like(seen[first], seen[s], 0).toFixed(3)} cell by cell, ${like(seen[first], seen[s], 2).toFixed(3)} over five cells; thickness at 10, 50, 90, 99, 99.9 of 100: ${spread(seen[s])}`); for (const look of ['woven', 'lived']) { png(`${out}/web-${look}-${s}.png`, P.paint(seen[s], look, P.GROUNDS.signal, { at: scale }), cells, cells / 2, 3); if (process.argv.includes('--own')) png(`${out}/web-${look}-${s}-own.png`, P.paint(seen[s], look, P.GROUNDS.signal), cells, cells / 2, 3); } }
