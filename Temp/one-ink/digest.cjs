// The looks of the 4 km shots, gathered: in every cell of 8 x 8, one mean look for each matter (and whether the map has woods there), with how many it stands for. Small enough to keep beside the check, so that it needs no bench.
//   node Temp/one-ink/digest.cjs      writes kept.bin.gz from the looks
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), FILE = path.join(__dirname, 'kept.bin.gz');
exports.make = (d, from = 160) => {
  const W = d.W * d.ss, G = d.ground.at, M = d.map.at, out = { sun: d.sun, ground: { eye: d.ground.eye, rows: [], many: [], cell: [], told: [] }, map: { eye: d.map.eye, rows: [], many: [], cell: [] } }; let cell = 0;
  for (let y = from; y + 8 <= d.H; y += 8) for (let x = 0; x + 8 <= d.W; x += 8) {
    const by = { ground: new Map(), map: new Map() }; let n = 0;
    for (let j = y * d.ss; j < (y + 8) * d.ss; j += 1) for (let i = x * d.ss; i < (x + 8) * d.ss; i += 1) {
      const k = j * W + i, g = k * 12, m = k * 14; if (G[g] < 0 || M[m] < 0) continue; n += 1;
      const near = Math.abs(M[m + 4] / G[g + 9] - 1) < 0.03, told = near && [4, 5, 8].includes(M[m]) ? M[m] : -1;
      for (const [page, A, at, step, key] of [['ground', G, g, 12, `${G[g]}:${told}`], ['map', M, m, 14, `${M[m]}:${M[m + 8] >= 0}`]]) { let b = by[page].get(key); if (!b) by[page].set(key, (b = { s: new Float64Array(step), n: 0, told })); b.n += 1; for (let c = 0; c < step; c += 1) b.s[c] += A[at + c]; }
    }
    if (n < 32 * d.ss * d.ss) continue;
    for (const page of ['ground', 'map']) for (const b of by[page].values()) { out[page].rows.push(...Array.from(b.s, (v) => v / b.n)); out[page].many.push(b.n); out[page].cell.push(cell); if (page === 'ground') out[page].told.push(b.told); }
    cell += 1;
  }
  out.cells = cell; return out;
};
exports.write = (all) => { const head = {}, parts = []; let at = 0; for (const [name, d] of Object.entries(all)) { head[name] = { sun: d.sun, cells: d.cells }; for (const p of ['ground', 'map']) { const h = (head[name][p] = { eye: d[p].eye }); for (const f of ['rows', 'many', 'cell', 'told']) if (d[p][f]) { const a = Float32Array.from(d[p][f], (v) => (f === 'rows' ? Number(v.toPrecision(4)) : v)); h[f] = [at, a.length]; at += a.length; parts.push(Buffer.from(a.buffer)); } } } const t = Buffer.from(JSON.stringify(head)), l = Buffer.alloc(4); l.writeUInt32LE(t.length); fs.writeFileSync(FILE, zlib.gzipSync(Buffer.concat([l, t, ...parts]), { level: 9 })); };
exports.read = () => { const b = zlib.gunzipSync(fs.readFileSync(FILE)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString()), F = new Float32Array(Uint8Array.from(b.subarray(4 + n)).buffer); for (const d of Object.values(head)) { d.ss = 1; d.H = 1; for (const p of ['ground', 'map']) { const h = d[p]; for (const f of ['rows', 'many', 'cell', 'told']) if (h[f]) h[f] = F.subarray(h[f][0], h[f][0] + h[f][1]); h.at = h.rows; h.count = h.many.length; } } return head; };
/** The two pages laid on and set side by side, cell by cell. */
exports.apart = (d, a, b) => { const S = [a, b].map((L, n) => { const h = d[n ? 'map' : 'ground'], s = new Float64Array(d.cells * 4); for (let i = 0; i < h.count; i += 1) { const c = h.cell[i] * 4, w = h.many[i]; s[c + 3] += w; for (let q = 0; q < 3; q += 1) s[c + q] += L[i * 3 + q] * w; } return s; }), off = [], mean = [0, 0, 0, 0, 0, 0]; for (let c = 0; c < d.cells; c += 1) { let t = 0; for (let q = 0; q < 3; q += 1) { const u = S[0][c * 4 + q] / S[0][c * 4 + 3], v = S[1][c * 4 + q] / S[1][c * 4 + 3]; t += (u - v) ** 2; mean[q] += u / d.cells; mean[q + 3] += v / d.cells; } off.push(Math.sqrt(t)); } off.sort((p, q) => p - q); return { middle: +off[off.length >> 1].toFixed(1), one_in_20: +off[Math.floor(off.length * 0.95)].toFixed(1), ground: mean.slice(0, 3).map(Math.round), map: mean.slice(3).map(Math.round) }; };
if (require.main === module) { const { read } = require('./dumps.cjs'); exports.write(Object.fromEntries(['noon', 'low'].map((s) => [s, exports.make(read(`home-four-${s}`))]))); console.log(fs.statSync(FILE).size, 'bytes'); }
