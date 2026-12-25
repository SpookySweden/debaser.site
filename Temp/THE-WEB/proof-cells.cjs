/* TWO SETS OF FINISHED PICTURES, CELL FOR CELL (for REPORT-PROOF.md): every PNG of one folder against the one of the same name in the other.
   node Temp/THE-WEB/proof-cells.cjs <folder> <folder> [--by 2: dots to a cell] [--rows: a line for each picture] [--skip beside]
   Of each: how many cells differ at all, how many by more than 24 of 256 in light (what `leaps` calls a change), the most, and the light of all together. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { read } = require('../WEAVE-A/png.cjs'), [a, b] = process.argv.slice(2, 4), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, by = Number(opt('by', 1)), skip = opt('skip', 'beside');
const names = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.png') && !f.includes(skip)).sort(), [A, B] = [names(a), names(b)], both = A.filter((f) => B.includes(f)); if (both.length === 0) throw new Error('no picture is in both');
let [same, worst, all, off] = [0, [0, '-'], 0, 0]; const rows = [];
for (const f of both) {
  const [p, q] = [read(path.join(a, f)), read(path.join(b, f))]; if (p.w !== q.w || p.h !== q.h) throw new Error(`${f}: not the same size`);
  let [n, far, most, la, lb, cells] = [0, 0, 0, 0, 0, 0]; const g = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  for (let y = 0; y < p.h; y += by) for (let x = 0; x < p.w; x += by) { const i = (y * p.w + x) * 3; cells += 1; const [u, v] = [g(p.d, i), g(q.d, i)]; la += u; lb += v; if (p.d[i] !== q.d[i] || p.d[i + 1] !== q.d[i + 1] || p.d[i + 2] !== q.d[i + 2]) { n += 1; const e = Math.abs(u - v); if (e > 24) far += 1; if (e > most) most = e; } }
  if (n === 0) same += 1; if (n / cells > worst[0]) worst = [n / cells, f]; all += cells; off += n; rows.push(`${f}: ${n} of ${cells} cells differ (${((100 * n) / cells).toFixed(2)} in 100), ${far} by more than 24 (the most ${most.toFixed(0)}), light ${(la / cells).toFixed(2)} | ${(lb / cells).toFixed(2)}`);
}
if (process.argv.includes('--rows')) console.log(rows.join('\n'));
console.log(`${both.length} pictures in both${A.length !== B.length ? ` (${A.length} and ${B.length} there)` : ''}: ${same} the same to the last cell; ${off} of ${all} cells differ; the most ${(100 * worst[0]).toFixed(2)} in 100 (${worst[1]})`);
process.exit(off === 0 ? 0 : 1);
