/* The oldest light, from the same ripples: warm and cool mottling at every size: node Temp/WHOLE/first-light.cjs <out.png> [cells] [by] */
'use strict';
const B = require('./fabric.cjs');
const { png } = require('../THE-VIEW/load.cjs');
const { hex } = require('./paint.cjs');
const [, , out, cells = '600', by = '3'] = process.argv, w = Number(cells), h = w / 2, NX = 1024, cycle = B.R.makeCycle(0, 456), { re, im } = B.finerRipples(cycle, NX, NX / 2, { more: 1.8, from: 25 });
// (What one sees of a ripple is smoothed over the light's own way through the fog, and the widest ones show a little less than the middling: so says the measured sky.)
for (let i = 0; i < re.length; i += 1) { const [kx, ky] = B.waves(NX, NX / 2, i), k = Math.hypot(kx, ky) / (2 * Math.PI), g = Math.exp(-((k / 70) ** 2)) * (k / (k + 7)); re[i] *= g; im[i] *= g; }
B.fft(re, im, NX, NX / 2, true);
const read = B.reader(re, NX, NX / 2), a = Float32Array.from({ length: w * h }, (_, i) => read(((i % w) + 0.5) / w, (((i / w) | 0) + 0.5) / h)), sd = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
const scale = [hex('royal-blue'), hex('light-blue'), hex('vellum'), hex('tangerine'), hex('deep-red')], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const px = Uint32Array.from(a, (v, i) => { const t = Math.max(0, Math.min(0.9999, 0.5 - v / (5.2 * sd))) * 12, k = Math.min(12, Math.floor(t + (BAYER[(((i / w) | 0) & 3) * 4 + (i % w & 3)] + 0.5) / 16)) / 12 * 4, j = Math.min(3, Math.floor(k)), c = scale[j].map((p, q) => Math.round((p + (scale[j + 1][q] - p) * (k - j)) * 0.82)); return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; });
png(out, px, w, h, Number(by));
