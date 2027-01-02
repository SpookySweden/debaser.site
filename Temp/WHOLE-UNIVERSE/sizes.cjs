/* How small can a universe's file be? Counted from a file there is: coarser numbers, fewer moments, a better guess of each number, and a better packer than gzip (numbers sorted by how wrong the guesses beside them were; the cost counted, not written).
   node Temp/WHOLE-UNIVERSE/sizes.cjs --file x.whole */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), { site, opt, say } = require('../TRUE-WEB/kit.cjs'), P = site('whole-points');
const raw = zlib.gunzipSync(fs.readFileSync(opt('file', 'Temp/WHOLE-UNIVERSE/out/674.whole'))), T = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), L = T.side, N = T.count;
// Which dots, in which order, and the three before each.
const order = [], back = new Int32Array(N * 3).fill(-1), at = (x, y, z) => (x < 0 || y < 0 || z < 0 ? -1 : T.which[(z * L + y) * L + x]);
for (let z = 0; z < L; z++) for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const i = at(x, y, z); if (i < 0) continue; order.push(i); back[i * 3] = at(x - 1, y, z); back[i * 3 + 1] = at(x, y - 1, z); back[i * 3 + 2] = at(x, y, z - 1); }
const CTX = 24;
function cost(list, wrongs) { const tables = Array.from({ length: CTX }, () => new Map()), sums = new Float64Array(CTX); for (let n = 0; n < list.length; n++) { const c = Math.min(CTX - 1, Math.floor(Math.log2(1 + wrongs[n]) * 2.5)), v = Math.max(-127, Math.min(127, list[n])); tables[c].set(v, (tables[c].get(v) ?? 0) + 1); sums[c]++; } let bits = 0; tables.forEach((t, c) => { for (const k of t.values()) bits += k * Math.log2(sums[c] / k); bits += t.size * 10; }); return bits / 8000; }
function sizeOf(unit, moments, scaled) { let all = 0, gz = 0; const q = (v) => Math.round((v * unit) / T.unit), parts = [];
  moments.forEach((k, j) => { const g = j ? (scaled ? T.grow[k] / T.grow[moments[j - 1]] : 1) : 0; for (let c = 0; c < 3; c++) { const r = new Int32Array(N), wrong = new Float32Array(N), list = new Int32Array(N), w = new Float32Array(N);
      for (let n = 0; n < N; n++) { const i = order[n], was = j ? Math.round(q(T.gone[moments[j - 1]][i * 3 + c]) * g) : 0; r[i] = q(T.gone[k][i * 3 + c]) - was; let s = 0, m = 0, e = 0; for (let b = 0; b < 3; b++) { const o = back[i * 3 + b]; if (o >= 0) { s += r[o]; e += wrong[o]; m++; } } const d = r[i] - (m ? Math.round(s / m) : 0); list[n] = d; w[n] = m ? e / m : 8; wrong[i] = Math.abs(d); }
      all += cost(list, w); const low = Buffer.alloc(N); for (let n = 0; n < N; n++) low[n] = ((list[n] << 1) ^ (list[n] >> 31)) & 255; gz += zlib.gzipSync(low).length / 1000; } parts.push(Math.round(all)); }); return `gzip ${Math.round(gz)} kB, better packer ${Math.round(all)} kB (adding up: ${parts.join(', ')})`; }
for (const unit of [1024, 512, 256]) for (const [name, m] of [['four moments', [0, 1, 2, 3]], ['three', [0, 1, 3]], ['two', [1, 3]], ['the last alone', [3]]]) say(`1/${unit} of a map, ${name}: as now ${sizeOf(unit, m, false)} · guessed by the growth ${sizeOf(unit, m, true)}`);
