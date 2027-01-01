/* Pictures side by side, enlarged by whole cells, a grey line between: node beside.cjs <out.png> <by> a.png b.png ... ; ACROSS=2 a row; DIFF=1 adds how far the second lies from the first (times 4) */
'use strict';
const { read, write } = require('./png.cjs'); const [out, by, ...files] = process.argv.slice(2); const all = files.map((f) => read(f)); const k = Number(by);
if (process.env.DIFF) { const [a, b] = all; all.push({ w: a.w, h: a.h, d: a.d.map((v, i) => Math.min(255, 4 * Math.abs(v - b.d[i]))) }); }
const across = Number(process.env.ACROSS) || all.length, down = Math.ceil(all.length / across), w = Math.max(...all.map((p) => p.w)), h = Math.max(...all.map((p) => p.h)), W = w * k * across + 6 * (across - 1), H = h * k * down + 6 * (down - 1), px = new Uint8Array(W * H * 3).fill(90);
all.forEach((p, n) => { const X = (n % across) * (w * k + 6), Y = Math.floor(n / across) * (h * k + 6); for (let y = 0; y < p.h * k; y += 1) for (let x = 0; x < p.w * k; x += 1) { const q = (Math.floor(y / k) * p.w + Math.floor(x / k)) * 3, o = ((Y + y) * W + X + x) * 3; px[o] = p.d[q]; px[o + 1] = p.d[q + 1]; px[o + 2] = p.d[q + 2]; } });
write(out, px, W, H, 1, 3);
