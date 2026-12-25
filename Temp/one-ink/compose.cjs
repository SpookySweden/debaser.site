// The looks (look-dump.cjs), laid on again with any ink, any light, any air, in a second: no land is made, no valley needed. And how far two such drawings lie apart.
const fs = require('node:fs'), path = require('node:path');
const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'), makeSky = require('./sky.cjs');
const load = makeLoader(), I = load(path.join(TERRAIN, 'one-ink.ts')), A = load(path.join(TERRAIN, 'one-air.ts'));
const { read, OUT } = require('./dumps.cjs');
const NOON = [Math.sin((215 * Math.PI) / 180) * Math.cos((34 * Math.PI) / 180), Math.cos((215 * Math.PI) / 180) * Math.cos((34 * Math.PI) / 180), Math.sin((34 * Math.PI) / 180)];
const MIXED = [0, 0, 0];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
/** The light over the ground and the sky low down all round, under a sun that stands so and is so hot. (The bench's own rule: draw.cjs.) */
function hour(sun, heat, thick = 0.8) {
  const cam = { right: [0, -1, 0], down: [0, 0, -1], ahead: [1, 0, 0], half: 0.4 }, sky = makeSky(sun, cam, heat, thick), day = clamp(sun[2] / 0.35), skyInk = [0, 8, 16].map((b) => lerp((sky.top >>> b) & 255, (sky.low >>> b) & 255, 0.5) / 255), top = Math.max(...skyInk);
  const HZ = new Float64Array(259 * 3), round = [0, 0, 0]; for (let n = 0; n < 256; n += 1) { const w = (n / 256) * 2 * Math.PI; for (let m = 0; m < 16; m += 1) { const px = sky.at(Math.cos(w) * 0.9995, Math.sin(w) * 0.9995, 0.03, (m + 0.5) / 16); for (let c = 0; c < 3; c += 1) { HZ[n * 3 + c] += ((px >>> (c * 8)) & 255) / 16; round[c] += ((px >>> (c * 8)) & 255) / 4096; } } } for (let c = 0; c < 9; c += 1) HZ[768 + c] = HZ[c];
  return { light: { sun: 0.9 * sky.sunK, sky: lerp(0.44, 0.45, day), sunInk: sky.sunInk, skyInk: skyInk.map((v) => lerp(1, v / top, 0.55)) }, HZ, round, sky, old: lerp(6500, 9500, day) };
}
const low = (H, a, out) => { const t = (((a / (2 * Math.PI)) % 1) + 1) % 1 * 256, n = t | 0, f = t - n; for (let c = 0; c < 3; c += 1) out[c] = H.HZ[n * 3 + c] * (1 - f) + H.HZ[n * 3 + 3 + c] * f; };
const KIND = { 0: 'SOIL', 1: 'CRUST', 2: 'MOSS', 3: 'GRASS', 4: 'NEEDLE', 5: 'BROAD', 6: 'MARSH', 7: 'SNOW', 8: 'ROCK', 20: 'FRESH', 21: 'SEA', 22: 'DEEP' };
// The two pages as they are today: the ground's own inks; the map's, and its three lights (Temp/paper-fits/inks.cjs).
const OLD_GROUND = [[112, 108, 116], [150, 147, 138], [128, 122, 126], [200, 180, 140], [116, 95, 76], [106, 150, 62], [172, 158, 84], [132, 124, 72], [96, 128, 52], [122, 128, 62], [214, 220, 234], [120, 136, 70], [20, 58, 74]];
const OLD_MAP = { SOIL: [146, 98, 72], CRUST: [196, 176, 116], MOSS: [140, 142, 112], GRASS: [112, 158, 66], NEEDLE: [28, 70, 68], BROAD: [50, 110, 52], MARSH: [112, 118, 44], SNOW: [206, 214, 230], ROCK: [86, 82, 92], FRESH: [58, 118, 178], SEA: [34, 70, 136], DEEP: [22, 42, 92] };
/** One page's picture as numbers. `page` 'ground' or 'map'; o: { way (0..1; none: today's inks), heat, thick, wet, air: 'one' | 'none', matters, kinds (planted), woods: true where the map says woods or rock the ground's page lays them too: the bench's drawer has no trees and its valley was never told of them }. */
function lay(d, page, o = {}) {
  const heat = o.heat ?? 0.4, thick = o.thick ?? 0.8, src = d[page].at, step = page === 'ground' ? 12 : 14, H = o.hour ?? hour(d.sun, heat, thick || 0.02), noon = hour(NOON, heat, thick || 0.02).light, N = d[page].count ?? d.W * d.H * d.ss * d.ss;
  const T = I.inksFor(heat, o.way ?? I.WAY), air = A.airOf({ thick, wet: o.wet, dust: o.dust }), eye = d[page].eye / 1000, out = new Float32Array(N * 3).fill(-1), F = [0, 0, 0], V = [0, 0, 0], Q = [0, 0, 0], S = [0, 0, 0], flat = [0, 0, 0];
  if (thick <= 0) { H.light = { ...H.light, sky: H.light.sky * 0.35, sunInk: [1, 1, 1] }; } // (No air: hardly any sky to light the shade. Chosen: not the airs' law.)
  I.lightOn(H.light, noon, 1, I.sunOn(d.sun[2]), flat);
  const matters = (o.matters ? o.matters(T) : null) ?? T.matters, kinds = (o.kinds ? o.kinds(T) : null) ?? T.kinds;
  for (let i = 0, p = 0; i < N; i += 1, p += step) {
    const w = src[p]; if (w < 0) continue; const q = i * 3;
    let far, high, a;
    if (page === 'ground') {
      far = src[p + 9]; high = src[p + 10]; a = src[p + 11];
      if (w === 12) { const t = smooth((far - 300) / 2700), ink = o.body ?? matters.WATER; for (let c = 0; c < 3; c += 1) F[c] = lerp(src[p + 6 + c] + ink[c] * src[p + 1 + c], (o.farWater ?? kinds.FRESH)[c] * flat[c], t); }
      else { let ink = matters[I.MATTERS[w]], full = false; if (o.woods) { const told = d.ground.told, k = told ? told[i] : Math.abs(d.map.at[i * 14 + 4] / far - 1) < 0.03 ? d.map.at[i * 14] : -1; if (k === 4 || k === 5) { ink = matters[k === 4 ? 'NEEDLES' : 'LEAF']; full = true; } else if (k === 8) { ink = kinds.ROCK; full = true; } } I.lightOn(H.light, noon, src[p + 4], src[p + 5], F); for (let c = 0; c < 3; c += 1) F[c] *= ink[c] * (full ? 1 : src[p + 1 + c]); }
    } else {
      far = src[p + 4]; high = src[p + 5]; a = src[p + 6]; let ink = kinds[KIND[w]]; if (w === 3 && src[p + 8] >= 0 && !o.plainMeadow) ink = I.meadowOf(T, src, p + 8, MIXED);
      I.lightOn(H.light, noon, I.skyOn(src[p + 2]), I.sunOn(src[p + 1]), F); for (let c = 0; c < 3; c += 1) F[c] *= ink[c];
    }
    if (o.air !== 'none') { const h = Math.max(0, high) / 1000, km = far / 1000; A.veil(air, eye, h, km, V); low(H, a, S); const down = clamp(Math.abs(eye - h) / Math.max(1e-6, km)); A.veilInk(S, H.round, Math.sqrt(1 - down * down), Q); for (let c = 0; c < 3; c += 1) F[c] += (Q[c] - F[c]) * V[c]; }
    out[q] = Math.min(255, F[0]); out[q + 1] = Math.min(255, F[1]); out[q + 2] = Math.min(255, F[2]);
  }
  return out;
}
/** Cells of 8 x 8 where both have land, from a row on: how far their means lie apart. */
function apart(d, A1, B1, from = 160) {
  const W = d.W * d.ss, off = [], a = [0, 0, 0], b = [0, 0, 0], M = [0, 0, 0], K = [0, 0, 0]; let many = 0;
  for (let y = from; y + 8 <= d.H; y += 8) for (let x = 0; x + 8 <= d.W; x += 8) { let n = 0; a.fill(0); b.fill(0); for (let j = y * d.ss; j < (y + 8) * d.ss; j += 1) for (let i = x * d.ss; i < (x + 8) * d.ss; i += 1) { const q = (j * W + i) * 3; if (A1[q] < 0 || B1[q] < 0) continue; n += 1; for (let c = 0; c < 3; c += 1) { a[c] += A1[q + c]; b[c] += B1[q + c]; } } if (n < 32 * d.ss * d.ss) continue; many += 1; for (let c = 0; c < 3; c += 1) { M[c] += a[c] / n; K[c] += b[c] / n; } off.push(Math.hypot(...a.map((v, c) => (v - b[c]) / n))); }
  off.sort((p, q) => p - q); return { middle: +off[off.length >> 1].toFixed(1), one_in_20: +off[Math.floor(off.length * 0.95)].toFixed(1), ground: M.map((v) => Math.round(v / many)), map: K.map((v) => Math.round(v / many)), cells: many };
}
/** Looks to cells, the sky (or `bare`, one colour) where there is no land. */
function picture(d, L, sky, bare = null) { const { W, H, ss } = d, px = new Uint32Array(W * H); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const v = [0, 0, 0], g = bare ?? sky?.(x, y) ?? [30, 32, 40]; for (let j = 0; j < ss; j += 1) for (let i = 0; i < ss; i += 1) { const q = ((y * ss + j) * W * ss + x * ss + i) * 3; for (let c = 0; c < 3; c += 1) v[c] += L[q] < 0 ? g[c] : L[q + c]; } const c = v.map((u) => Math.round(clamp(u / (ss * ss), 0, 255))); px[y * W + x] = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; } return px; }
module.exports = { I, A, hour, lay, apart, picture, read, OUT, NOON, OLD_GROUND, OLD_MAP, clamp, smooth, lerp };
if (require.main === module) {
  const n = read('home-four-noon'), l = read('home-four-low');
  for (const way of [0, 0.5, 1]) for (const [tag, d, heat] of [['noon', n, 0.4], ['low', l, 0.4], ['red', n, 0.05], ['orange', n, 0.15]]) { const t = performance.now(), a = lay(d, 'ground', { way, heat }), b = lay(d, 'map', { way, heat }); console.log(way, tag, 'as drawn', JSON.stringify(apart(d, a, b)), 'woods told to both', JSON.stringify(apart(d, lay(d, 'ground', { way, heat, woods: true }), b)), Math.round(performance.now() - t)); }
}
