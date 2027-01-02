/* THE WHOLE beside the map: how far the run's own dots of the map's sheet stand from where the map's table (`true-map.ts`) has them, and the smooth part of that, by which the body is laid onto the map near its sheet. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), K = require('../TRUE-WEB/kit.cjs'), { site, at } = K, T = site('true-map'), M = require('../TRUE-WEB/make.cjs');
const own = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
/** For each moment the way from the run's dot to the table's, on the lattice of the run (64 by 32 pieces to the map at 128 dots), run together over \`wide\` dots each way; and what is left. */
function offs(dir, n, wide = 1) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8')), p = meta.p, D = meta.side / p, table = T.readTable(M.open(fs.readFileSync(path.join(K.REPO, 'public/truemap', `${n}.tmap`)))), nx = p / 2, ny = p / 4, all = [];
  const X = [], Y = [], I = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { X.push((x + 0.25) * D); Y.push((y + 0.25) * D); I.push(((p / 2) * p + y + (p * 3) / 8) * p + x + p / 4); }
  const ways = T.waysOf(table, X, Y, 1), m = X.length;
  for (let k = 0; k < 8; k++) { const sheet = new Int16Array(own(fs.readFileSync(path.join(dir, `${n}-${k}.sheet`)))), raw = [0, 1].map((c) => Float32Array.from({ length: m }, (_, i) => (ways[k * m * 2 + i * 2 + c] - sheet[I[i] * 3 + c]) / 65536));
    const smooth = raw.map((r) => { let now = r; for (let t = 0; t < 2 * wide; t++) { const b = new Float32Array(m); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += now[((y + j + ny) % ny) * nx + ((x + i + nx) % nx)] * (i ? 1 : 2) * (j ? 1 : 2); b[y * nx + x] = s / 16; } now = b; } return now; });
    all.push({ raw, smooth, to: [0, 1].map((c) => Float32Array.from({ length: m }, (_, i) => ways[k * m * 2 + i * 2 + c] / 65536)) }); }
  return { all, nx, ny, D, p };
}
function beside(dir, n, say = console.log) {
  if (!fs.existsSync(path.join(K.REPO, 'public/truemap', `${n}.tmap`))) return;
  const { all } = offs(dir, n), q = (l) => `${(at(l, 0.5) * 480).toFixed(1)} ${(at(l, 0.9) * 480).toFixed(1)}`;
  for (const k of [1, 3, 5, 7]) { const { raw, smooth } = all[k], a = [], b = []; for (let i = 0; i < raw[0].length; i++) { a.push(Math.hypot(raw[0][i], raw[1][i])); b.push(Math.hypot(raw[0][i] - smooth[0][i], raw[1][i] - smooth[1][i])); } say(`moment ${k}: the map in the whole against its own table, cells of 480 (middle, nine in ten): ${q(a)} · less the smooth part: ${q(b)}`); }
}
module.exports = { offs, beside };
if (require.main === module) beside(process.argv[2], process.argv[3] ?? '674');
