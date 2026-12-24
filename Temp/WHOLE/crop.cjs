/* A window of a kept map, untouched but for a long tone curve, to see what a thread is made of: node Temp/WHOLE/crop.cjs <map.gz> <out.png> x y w h (shares) [by] */
'use strict';
const P = require('./paint.cjs'); const { png } = require('../THE-VIEW/load.cjs');
const [, , f, out, x, y, w, h, by = '4'] = process.argv, m = P.read(f), W = Math.round(w * m.w), H = Math.round(h * m.h), X = Math.round(x * m.w), Y = Math.round(y * m.h), px = new Uint32Array(W * H);
let top = 0; for (const v of m.mass) top = Math.max(top, v);
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const v = Math.max(0, Math.min(255, Math.round(255 * (Math.log2(m.mass[(Y + j) * m.w + X + i] + 0.05) + 2) / (Math.log2(top) + 2)))); px[j * W + i] = ((255 << 24) | (v << 16) | (v << 8) | v) >>> 0; }
png(out, px, W, H, Number(by)); console.log('most in a square, against even:', top.toFixed(0));
