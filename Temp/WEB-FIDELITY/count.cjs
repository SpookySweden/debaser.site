/*
 * The brief's numbers for pictures beside their originals. node Temp/WEB-FIDELITY/count.cjs <3-0.png as depth 3> ... : pairs `depth=file`; without any, the originals alone.
 * Grey: the mean of red, green, blue of a cell. Point: a cell no neighbour outshines, over 192. Black: under 8 (the page's own ground is 5). Dim web: 20 to 60. Then the grey at each tenth of the cells.
 */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), path = require('node:path');
/** A PNG of 8 bits, RGB or RGBA, as cells of `by` dots. */
function cells(file, w = 384) {
  const b = fs.readFileSync(file), parts = []; let at = 8, W = 0, H = 0, n = 3; while (at < b.length) { const l = b.readUInt32BE(at), k = b.toString('latin1', at + 4, at + 8); if (k === 'IHDR') { W = b.readUInt32BE(at + 8); H = b.readUInt32BE(at + 12); n = b[at + 17] === 6 ? 4 : 3; } if (k === 'IDAT') parts.push(b.subarray(at + 8, at + 8 + l)); at += 12 + l; }
  const raw = zlib.inflateSync(Buffer.concat(parts)), s = W * n, px = new Uint8Array(s * H);
  for (let y = 0, o = 0; y < H; y += 1) { const f = raw[o++]; for (let i = 0; i < s; i += 1, o += 1) { const a = i >= n ? px[y * s + i - n] : 0, u = y ? px[(y - 1) * s + i] : 0, c = y && i >= n ? px[(y - 1) * s + i - n] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); px[y * s + i] = raw[o] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } }
  const by = W / w, h = Math.round(H / by), out = new Float32Array(w * h * 3), m = by >> 1; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let c = 0; c < 3; c += 1) out[(y * w + x) * 3 + c] = px[(y * by + m) * s + (x * by + m) * n + c]; return { w, h, rgb: out };
}
function count({ w, h, rgb }) {
  const n = w * h, g = Float32Array.from({ length: n }, (_, i) => (rgb[i * 3] + rgb[i * 3 + 1] + rgb[i * 3 + 2]) / 3); let points = 0, black = 0, dim = 0;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const v = g[y * w + x]; black += v < 8; dim += v >= 20 && v < 60; if (v < 192) continue; let top = true; for (let j = -1; j < 2; j += 1) for (let i = -1; i < 2; i += 1) if (x + i >= 0 && y + j >= 0 && x + i < w && y + j < h && g[(y + j) * w + x + i] > v) top = false; points += top; }
  const s = g.sort(); return { points: Math.round((points * 82944) / n), black: +((100 * black) / n).toFixed(1), dim: Math.round((100 * dim) / n), tenths: Array.from({ length: 9 }, (_, i) => Math.round(s[Math.floor((n * (i + 1)) / 10)])) };
}
const target = (k) => cells(path.join(__dirname, `../../docs/lanes/web-fidelity/target/fall-${k}.png`));
module.exports = { cells, count, target };
if (require.main === module) {
  const show = (name, c) => console.log(`${name.padEnd(9)} points ${String(c.points).padStart(5)}  black ${String(c.black).padStart(5)}  dim ${String(c.dim).padStart(3)}  light by tenths ${c.tenths.map((v) => String(v).padStart(3)).join(' ')}`), its = process.argv.slice(2).map((v) => v.split('=')); let red = 0;
  for (const [k, file] of its.length ? its : [1, 2, 3, 4, 5].map((v) => [v])) { const a = count(target(k)); show(`target ${k}`, a); if (!file) continue; const b = count(cells(file)); show(`now ${k}`, b);
    const far = []; if (Math.abs(b.points - a.points) > Math.max(12, a.points / 4)) far.push('points'); if (Math.abs(b.black - a.black) > Math.max(2, a.black / 4)) far.push('black'); if (Math.abs(b.dim - a.dim) > a.dim / 4) far.push('dim web'); b.tenths.forEach((v, i) => { if (Math.abs(v - a.tenths[i]) > Math.max(3, a.tenths[i] / 4)) far.push(`tenth ${i + 1}`); }); if (far.length) red += 1; console.log(`          ${far.length ? `RED: ${far.join(', ')}` : 'within a quarter'}`); }
  process.exitCode = red ? 1 : 0;
}
