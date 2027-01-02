/* THE SAND OF A PICTURE THAT MOVES, a trial on what the cells had gathered (stills.cjs --cells 1), light work: with few points a hollow holds one here and there, and each stands out as a grain. A thread is a row of them.
   So each cell is asked along four lines through it, five cells long: the most any of them holds on the mean. A thread keeps its light, and a gap in it is closed; a grain alone is left with a fifth. Nothing is made wider than it is.
   node Temp/WHOLE-CARD/sand.cjs --in x.cells --out a.png --wide 1 [--by 1: so much of it] [--long 2: cells to either side] [--way line|round|none] */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), { site, opt } = require('../TRUE-WEB/kit.cjs'), I = site('whole-ink'), G = site('whole-grains');
const raw = zlib.gunzipSync(fs.readFileSync(opt('in'))), all = new Uint32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), [w, h] = all, n = w * h, sums = all.slice(2, 2 + n * 4), dots = all.slice(2 + n * 4, 2 + n * 7), sheet = all.slice(2 + n * 7, 2 + n * 11);
const by = +opt('by', 1), R = +opt('long', 2), way = opt('way', 'line'), to = new Uint32Array(n * 4), WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]];
// (How many points a cell holds isn't in these files: most lit cells hold one, so the middle one of them is taken for a point's light. --sure: so many points and half of a cell's light is sure.)
const lit = []; for (let i = 0; i < n; i++) if (sums[i * 4] > 0) lit.push(sums[i * 4]); lit.sort((p, q) => p - q); const one = lit[lit.length >> 1], sure = +opt('sure', 3), gives = new Float32Array(n); for (let i = 0; i < n; i++) gives[i] = sums[i * 4] > 0 ? by * (sure / (sums[i * 4] / one + sure)) : 0;
for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
  let best = -1, got = [0, 0, 0, 0];
  const mean = (cells) => { const s = [0, 0, 0, 0]; let many = 0; for (const [a, b] of cells) { many++; if (a < 0 || b < 0 || a >= w || b >= h) continue; const j = b * w + a; for (let c = 0; c < 4; c++) s[c] += sums[j * 4 + c] * gives[j]; } return s.map((v) => v / many); };
  const square = () => mean(Array.from({ length: (2 * R + 1) ** 2 }, (_, k) => [x + (k % (2 * R + 1)) - R, y + Math.floor(k / (2 * R + 1)) - R]));
  if (way === 'line') for (const [dx, dy] of WAYS) { const m = mean(Array.from({ length: 2 * R + 1 }, (_, k) => [x + dx * (k - R), y + dy * (k - R)])); if (m[0] > best) [best, got] = [m[0], m]; }
  // (both: along the best line only what it holds over the square about it: a row of points, not a chance one.)
  if (way === 'round') got = square();
  if (way === 'both') { const flat = square(); for (const [dx, dy] of WAYS) { const m = mean(Array.from({ length: 2 * R + 1 }, (_, k) => [x + dx * (k - R), y + dy * (k - R)])); if (m[0] > best) [best, got] = [m[0], m]; } const over = Math.max(0, Math.min(1, (best / Math.max(1e-6, flat[0]) - 1.8) / 1.6)); got = got.map((v, c) => flat[c] + (v - flat[c]) * over); }
  for (let c = 0; c < 4; c++) to[i * 4 + c] = way === 'none' ? sums[i * 4 + c] : Math.round(sums[i * 4 + c] * (1 - gives[i]) + got[c]);
}
const px = G.inkGrains({ sums: to, dots, sheet, points: 0, galaxies: 0 }, { w, h, lit: 1, left: 0.6, ground: [3, 7, 5], gain: I.usedTo(+opt('wide', 1)) }), K = 2, rows = Buffer.alloc((w * K * 3 + 1) * h * K);
for (let y = 0; y < h * K; y++) for (let x = 0; x < w * K; x++) { const v = px[Math.floor(y / K) * w + Math.floor(x / K)], o = y * (w * K * 3 + 1) + 1 + x * 3; rows[o] = v & 255; rows[o + 1] = (v >>> 8) & 255; rows[o + 2] = (v >>> 16) & 255; }
const part = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w * K, 0); head.writeUInt32BE(h * K, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(opt('out'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))])); console.log(opt('out'));
