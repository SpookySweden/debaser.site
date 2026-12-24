/*
 * Does the grid show? Which way the threads run, over several cycles, weighed by how strong they are; and the ripples' own strength by direction.
 *   node Temp/WHOLE/grain.cjs <map.gz> ...      (0: level, 90: upright; an even spread gives 1.00 in every bin)
 */
'use strict';
const P = require('./paint.cjs');
const B = require('./fabric.cjs');
/** The map turned by `deg` and read a little softly: a true lean of the threads turns with it, a fault of the measure does not. */
const turned = (map, deg) => {
  const w = 500, h = 500, t = new Float32Array(w * h), a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a), M = map.mass, W = map.w, H = map.h;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { let m = 0; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) { const u = (x - 250 + i * 0.8) * 1.2, v = (y - 250 + j * 0.8) * 1.2, X = Math.floor(W / 2 + u * co - v * si), Y = Math.floor(H / 2 + u * si + v * co); m += M[(((Y % H) + H) % H) * W + (((X % W) + W) % W)] * Math.exp(-(i * i + j * j) / 4); } t[y * w + x] = Math.log2(m / 10 + 0.05); }
  return { w, h, t };
};
const bins = 12, add = (map, all, deg = 0) => {
  const { w, h, t } = turned(map, deg), at = (x, y) => t[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    // The way a thread runs: along the least curved way of the brightness about it.
    let xx = 0, yy = 0, xy = 0;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) { const gx = at(x + i + 1, y + j) - at(x + i - 1, y + j), gy = at(x + i, y + j + 1) - at(x + i, y + j - 1); xx += gx * gx; yy += gy * gy; xy += gx * gy; }
    const spread = Math.hypot(xx - yy, 2 * xy), sure = spread / (xx + yy + 1e-6), bright = Math.max(0, at(x, y));
    if (sure < 0.5 || bright <= 0) continue;
    const way = ((0.5 * Math.atan2(2 * xy, xx - yy) * 180) / Math.PI + 90 + 360) % 180;
    all[Math.floor(((way + 90 / bins) % 180) / (180 / bins))] += sure * bright;
  }
};
const say = (name, a) => { const sum = a.reduce((p, q) => p + q, 0) / bins; console.log(`${name.padEnd(28)} ${a.map((v, i) => `${(i * 180) / bins}: ${(v / sum).toFixed(2)}`).join('  ')}`); };
const maps = process.argv.slice(2).map((f) => P.read(f)), seen = {};
for (const deg of [0, 15, 30, 45, 60, 75]) { const one = new Array(bins).fill(0); maps.forEach((m) => add(m, one, deg)); say(`turned by ${deg}`, one); seen[deg] = one; }
// Free of the measure's own fault: each way of the universe is read at every turning, each time against that bin's mean over the turnings.
const true_ = new Array(bins).fill(0), mean = new Array(bins).fill(0); for (const deg in seen) seen[deg].forEach((v, i) => (mean[i] += v / 6));
for (const deg in seen) seen[deg].forEach((v, i) => { true_[(i + Number(deg) / 15) % bins] += v / mean[i] / 6; });
say('THE THREADS THEMSELVES', true_);
// The ripples: strength by the way a wave runs, waves of 3 to 40 across, mean of 40 cycles, against the law's for its length.
const way = new Array(6).fill(0), much = new Array(6).fill(0), low = new Array(6).fill(0), lowN = new Array(6).fill(0);
for (let n = 440; n < 480; n += 1) { const c = B.R.makeCycle(0, n, { detail: 'low' }), re = new Float64Array(c.ripples), im = new Float64Array(re.length); B.fft(re, im, B.R.GW, B.R.GH); for (let i = 1; i < re.length; i += 1) { const [kx, ky] = B.waves(B.R.GW, B.R.GH, i), k = Math.hypot(kx, ky) / (2 * Math.PI); if (k < 1 || k > 40) continue; const b = Math.min(5, Math.floor(Math.abs(Math.atan2(ky, kx) / Math.PI * 180 % 180 > 90 ? 180 - Math.abs(Math.atan2(ky, kx) / Math.PI * 180) : Math.abs(Math.atan2(ky, kx) / Math.PI * 180)) > 90 ? 0 : (Math.abs(Math.atan2(Math.abs(ky), Math.abs(kx))) / Math.PI * 180) / 15.001)), p = (re[i] ** 2 + im[i] ** 2) / B.R.power(k * 2 * Math.PI); if (k > 4) { way[b] += p; much[b] += 1; } else { low[b] += p; lowN[b] += 1; } } }
const show = (name, a, m) => { const v = a.map((x, i) => (m[i] ? x / m[i] : 0)), e = v.reduce((p, q) => p + q, 0) / v.length; console.log(`${name}: ${v.map((x, i) => `${i * 15}-${i * 15 + 15}: ${(x / e).toFixed(2)} (${m[i] / 40} waves)`).join('  ')}`); };
show('ripples, 4 to 40 across, by the way the wave runs', way, much); show('ripples, 1 to 4 across', low, lowN);
