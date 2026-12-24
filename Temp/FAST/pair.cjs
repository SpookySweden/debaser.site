/* Pictures side by side (the site's own small png way, no library): node Temp/FAST/pair.cjs <out.png> <columns> <a.png> <b.png> ... */
'use strict';
const fs = require('node:fs'), zlib = require('node:zlib'), { png } = require('../THE-VIEW/load.cjs');
function read(file) {
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, type = 0, pal = null; const parts = [];
  while (p < b.length) { const n = b.readUInt32BE(p), k = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (k === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; } else if (k === 'PLTE') pal = d; else if (k === 'IDAT') parts.push(d); p += 12 + n; }
  const ch = { 0: 1, 2: 3, 3: 1, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(parts)), row = w * ch, px = new Uint32Array(w * h), was = Buffer.alloc(row), now = Buffer.alloc(row);
  for (let y = 0; y < h; y += 1) { const f = raw[y * (row + 1)]; raw.copy(now, 0, y * (row + 1) + 1, (y + 1) * (row + 1)); for (let i = 0; i < row; i += 1) { const a = i >= ch ? now[i - ch] : 0, u = was[i], c = i >= ch ? was[i - ch] : 0, q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); now[i] = (now[i] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : c) : 0)) & 255; }
    for (let x = 0; x < w; x += 1) { const [r, g, v] = type === 3 ? [pal[now[x] * 3], pal[now[x] * 3 + 1], pal[now[x] * 3 + 2]] : ch === 1 ? [now[x], now[x], now[x]] : [now[x * ch], now[x * ch + 1], now[x * ch + 2]]; px[y * w + x] = ((255 << 24) | (v << 16) | (g << 8) | r) >>> 0; } now.copy(was); }
  return { w, h, px };
}
const [, , out, cols, ...files] = process.argv, all = files.map(read), C = Number(cols), W = Math.max(...all.map((a) => a.w)), H = Math.max(...all.map((a) => a.h)), gap = 8, w = C * W + (C - 1) * gap, h = Math.ceil(all.length / C) * (H + gap) - gap, to = new Uint32Array(w * h).fill(0xff303030);
all.forEach((a, k) => { const x0 = (k % C) * (W + gap), y0 = Math.floor(k / C) * (H + gap); for (let y = 0; y < a.h; y += 1) to.set(a.px.subarray(y * a.w, (y + 1) * a.w), (y0 + y) * w + x0); });
png(out, to, w, h, 1);
