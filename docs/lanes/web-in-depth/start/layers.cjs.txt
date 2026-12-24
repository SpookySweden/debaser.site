/*
 * What a PICTURE costs once the web stands ready in layers one behind another: each layer a sheet (how much, how warm), read at its own scale and place, added up, inked from a table, dithered.
 *   node Temp/FAST/layers.cjs [--size 384x216]      Times only: the sheets are noise, the sums are the real ones.
 */
'use strict';
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, [w, h] = opt('size', '384x216').split('x').map(Number), SW = 1024, SH = 512;
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => (v + 0.5) / 16), px = new Uint32Array(w * h), mass = new Float32Array(w * h), warm = new Float32Array(w * h), INK = Uint32Array.from({ length: 64 * 21 }, (_, i) => (0xff000000 | (i * 12345)) >>> 0), TONE = new Uint8Array(4096), sheets = Array.from({ length: 10 }, (_, k) => Float32Array.from({ length: SW * SH * 2 }, (_, i) => ((i * 7919 + k * 104729) % 1000) / 900));
for (let i = 0; i < 4096; i += 1) TONE[i] = Math.min(20, Math.log2(1 + i / 24) * 2.9);
function layer(a, scale, u0, v0, soft) {
  for (let y = 0, i = 0; y < h; y += 1) { const v = v0 + y * scale, iy = Math.floor(v), fy = v - iy, r = (iy & (SH - 1)) * SW, q = ((iy + 1) & (SH - 1)) * SW;
    if (soft) for (let x = 0, u = u0; x < w; x += 1, i += 1, u += scale) { const ix = u | 0, fx = u - ix, p = (ix & (SW - 1)) * 2, s = ((ix + 1) & (SW - 1)) * 2, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), C = (1 - fx) * fy, D = fx * fy, rr = r * 2, qq = q * 2; mass[i] += a[rr + p] * A + a[rr + s] * B + a[qq + p] * C + a[qq + s] * D; warm[i] += a[rr + p + 1] * A + a[rr + s + 1] * B + a[qq + p + 1] * C + a[qq + s + 1] * D; }
    else for (let x = 0, u = u0; x < w; x += 1, i += 1, u += scale) { const p = (r + ((u | 0) & (SW - 1))) * 2; mass[i] += a[p]; warm[i] += a[p + 1]; } }
}
function ink() { for (let y = 0, i = 0; y < h; y += 1) { const b = (y & 3) * 4; for (let x = 0; x < w; x += 1, i += 1) { const m = mass[i], t = TONE[Math.min(4095, m * 200) | 0] + BAYER[b + (x & 3)]; px[i] = INK[(Math.min(63, (warm[i] / (m + 1e-6)) * 40) | 0) * 21 + Math.min(20, t | 0)]; } } }
const say = []; for (const soft of [false, true]) for (const n of [6, 8, 10]) { const t = []; for (let k = 0; k < 160; k += 1) { const a = performance.now(); mass.fill(0); warm.fill(0); for (let l = 0; l < n; l += 1) layer(sheets[l], 1.3 - 0.07 * l, 40 + k * (0.9 - 0.07 * l), 20 + k * 0.3, soft); ink(); t.push(performance.now() - a); } t.splice(0, 40); t.sort((a, b) => a - b); say.push(`${n} layers ${soft ? 'softly' : 'nearest'} ${t[60].toFixed(1)} / ${t[114].toFixed(1)}`); }
console.log(`LAYERS ${w} x ${h}, ms a picture, middle / one in twenty: ${say.join(' · ')} (${require('node:os').cpus()[0].model.trim()})`);
