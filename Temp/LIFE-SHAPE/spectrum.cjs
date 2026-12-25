/* The ripples read on the skin beside the web's own box: their slope and how it bends, over ever wider steps (map widths). They must be alike. */
'use strict';
const { bench, opt, say } = require('./kit.cjs'), b = bench({ n: Number(opt('n', 480)), set: JSON.parse(opt('set', '{}')) }), R = b.lib('web-ripples.ts');
const box = b.kept('box', () => { const r = R.makeRipples(b.lib('rails.ts').makeCycle(0, Number(opt('n', 480)), { detail: 'low' })); return { a: r.at[0], amp: r.amp }; });
const r = b.P.makeRound({ u: 0, n: Number(opt('n', 480)), amp: box.amp }, b.P.ROUND.radius * b.P.CELL_AT), phi = new Float32Array(r.kernel.memory.buffer, b.C.readChart(r, 1, b.C.CHART.wide).at, 256 ** 3), n = 256, cell = 2 * b.C.CHART.wide / n * b.P.ROUND.radius * 2;
const read = (f, x, y, z) => { const a = Math.floor(x), c = Math.floor(y), d = Math.floor(z), u = x - a, v = y - c, w = z - d; let s = 0; for (let q = 0; q < 8; q += 1) s += (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w) * f[(((d + (q >> 2)) & 255) * n + ((c + ((q >> 1) & 1)) & 255)) * n + ((a + (q & 1)) & 255)]; return s; };
const dice = b.e ? require('../THE-VIEW/load.cjs').random(5) : null;
for (const step of [0.012, 0.024, 0.05, 0.1, 0.2]) { const row = [];
  for (const [f, c, about] of [[box.a, 2 / 256, 256], [phi, cell, 46]]) { let g = 0, k = 0; const s = step / c, m = 30000; for (let i = 0; i < m; i += 1) { const p = [0, 1, 2].map(() => 128 + (dice() - 0.5) * about), o = read(f, ...p), a = read(f, p[0] + s, p[1], p[2]), d = read(f, p[0] - s, p[1], p[2]); g += ((a - d) / (2 * step)) ** 2; k += ((a + d - 2 * o) / step ** 2) ** 2; } row.push([Math.sqrt(g / m), Math.sqrt(k / m)]); }
  console.log(`over ${step}: slope, box ${row[0][0].toExponential(2)} round ${row[1][0].toExponential(2)} (${(row[1][0] / row[0][0]).toFixed(2)}); bend, box ${row[0][1].toExponential(2)} round ${row[1][1].toExponential(2)} (${(row[1][1] / row[0][1]).toFixed(2)})`); }
say('');
