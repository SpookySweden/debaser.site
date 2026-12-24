/* A look straight down on the maps, plain: node Temp/GALAXY/flat.cjs <maps.gz> <out.png> */
'use strict';
const { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs');
const m = read(process.argv[2]), M = m.M, W = M * 3, px = new Uint32Array(W * M * 1);
const show = (k, a, S, power) => { let s = Float32Array.from(a).sort(), top = s[Math.floor(s.length * 0.997)] || 1; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const v = Math.round(255 * Math.min(1, (a[Math.floor((y * S) / M) * S + Math.floor((x * S) / M)] / top) ** power)); px[y * W + k * M + x] = ((255 << 24) | (v << 16) | (v << 8) | v) >>> 0; } };
show(0, m.gas, M, 0.6); show(1, m.blue, M, 0.5); show(2, m.hair, m.H, 0.8);
png(process.argv[3], px, W, M, 1, 0);
