/*
 * THE WAY THROUGH THE DISC, QUICK ENOUGH TO FLY: a line of sight for every few dots, gone along in stretches that grow with the distance, and how much gas lies in a stretch worked out exactly (the disc thins out from its
 * plane as e^(-height), so its sum along a line is known): no stretch can step over the disc, so there are no sheets and no gaps between them. Suns, sharp, on top. Times it, and draws it beside the dear one's views.
 *   node Temp/GALAXY/haze.cjs <out> [--map A]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { performance } = require('node:perf_hooks'), { png } = require('../THE-VIEW/load.cjs'), { read } = require('./gas.cjs'), { who } = require('./who.cjs'), { cameraOf, amongOf, roughness } = require('./light.cjs'), { D, BAYER, strew, mix } = require('./looks.cjs'), { sparkOf, eyeAt } = require('./way.cjs');
const N = 256, BOX = 2.8, TILE = 256;
/** What a place of the disc gives out and holds back: five numbers side by side, and the same light nowhere measured twice. */
function groundOf(m) {
  const M = m.M, at = (a, x, z) => { const u = Math.min(M - 1, Math.max(0, Math.floor((x / m.box + 0.5) * M))), v = Math.min(M - 1, Math.max(0, Math.floor((z / m.box + 0.5) * M))); return a[v * M + u]; }, mean = (a) => { let s = 0, n = 0; for (let k = 0; k < 9000; k += 1) { const r = 0.25 + 0.6 * ((k * 0.618) % 1), b = k * 2.4; s += at(a, r * Math.cos(b), r * Math.sin(b)); n += 1; } return s / n || 1; };
  const k = ['old', 'mid', 'blue', 'spark', 'gas'].map((n) => 1 / mean(m[n])), out = new Float32Array(N * N * 8), inks = [D.apricot, D.cream, mix(D.lightBlue, D.lilacWhite, 0.35), D.lightRed];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = ((i + 0.5) / N - 0.5) * BOX, z = ((j + 0.5) / N - 0.5) * BOX, r = Math.hypot(x, z), rim = Math.max(0, 1 - Math.max(0, (r - 0.9) / 0.35) ** 2), o = 0.34 * at(m.old, x, z) * k[0], y = [0.12 * at(m.mid, x, z) * k[1], 0.55 * at(m.blue, x, z) * k[2] * rim, 0.16 * Math.min(12, at(m.spark, x, z) * k[3]) * rim], q = (j * N + i) * 8; for (let c = 0; c < 3; c += 1) { out[q + c] = o * inks[0][c]; out[q + 3 + c] = y[0] * inks[1][c] + y[1] * inks[2][c] + y[2] * inks[3][c]; } out[q + 6] = at(m.gas, x, z) * k[4] * rim; }
  return out;
}
/** Rough gas on one tile that fits on to itself, its mean 1. */
function tileOf(seed) { const rough = roughness(seed | 0), t = new Float32Array(TILE * TILE); let sum = 0; for (let j = 0; j < TILE; j += 1) for (let i = 0; i < TILE; i += 1) { const a = (i / TILE) * 2 * Math.PI, b = (j / TILE) * 2 * Math.PI, R = 1.6, v = Math.max(0, rough(R * Math.cos(a) + 9, R * Math.sin(a) + R * Math.cos(b), R * Math.sin(b) + 5, 5) - 0.3) ** 1.6; t[j * TILE + i] = v; sum += v; } for (let i = 0; i < t.length; i += 1) t[i] *= (TILE * TILE) / sum; return t; }
// How much of a layer lies under a height, by steps: (1 - e^(-u)) / 2 with its sign.
const UNDER = new Float32Array(2049); for (let i = 0; i <= 2048; i += 1) UNDER[i] = (1 - Math.exp(-i / 128)) / 2; const under = (u) => { const a = u < 0 ? -u : u, v = a >= 15.9 ? 0.5 : UNDER[(a * 128) | 0]; return u < 0 ? -v : v; };
const FADE = new Float32Array(2049); for (let i = 0; i <= 2048; i += 1) FADE[i] = Math.exp(-i / 128); const fade = (t) => (t >= 15.9 ? 0 : FADE[(t * 128) | 0]);
const [OLD, YOUNG, GAS] = [0.045, 0.014, 0.013], TALL = 0.24, LOW = 0.05, C = mix(D.royalBlue, D.orchid, 0.45);
/** The cold gas shows of itself. */
const GLOWS = 0.5;
/** Into `out` (4 numbers a line of sight: light, and what comes through). */
function march(ground, tile, cam, W, H, steps, out, gain = 0.15) {
  const [ox, oy, oz] = cam.from, far = BOX / 2 - 0.02; let at = 0;
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, at += 4) {
    const a = (x + 0.5 - W / 2) / cam.focal, b = (H / 2 - y - 0.5) / cam.focal; let dx = cam.f[0] + a * cam.r[0] + b * cam.u[0], dy = cam.f[1] + a * cam.r[1] + b * cam.u[1], dz = cam.f[2] + a * cam.r[2] + b * cam.u[2]; const l = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= l; dy *= l; dz *= l; if (dy < 1.5e-3 && dy > -1.5e-3) dy = dy < 0 ? -1.5e-3 : 1.5e-3;
    let r = 0, g = 0, u = 0, tau = 0, t0 = 0.004, t1 = 9; { const p = (TALL - oy) / dy, q = (-TALL - oy) / dy; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); const B = ox * dx + oz * dz, A = dx * dx + dz * dz, E = B * B - A * (ox * ox + oz * oz - far * far); if (E <= 0) t1 = 0; else { const s = Math.sqrt(E); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); } }
    // The heart: a round light, by how near the line passes it, met where it is nearest.
    const th = -(ox * dx + oy * dy + oz * dz), px = ox + dx * th, py = (oy + dy * th) * 1.7, pz = oz + dz * th, p = Math.sqrt(px * px + py * py + pz * pz), heart = th > 0 ? 22 * Math.exp(-p / 0.045) + 3.2 * Math.exp(-p / 0.13) + 0.16 * Math.exp(-p / 0.4) : 0; let met = heart <= 0.004;
    if (t1 > t0) {
      const u0 = (LOW - oy) / dy, u1 = (-LOW - oy) / dy, g0 = Math.min(t1, Math.max(t0, Math.min(u0, u1))), g1 = Math.max(g0, Math.min(t1, Math.max(u0, u1))), first = Math.max(g0, 0.01), grow = Math.pow(Math.max(1.0001, g1 / first), 1 / steps), shake = ((Math.imul(Math.imul(x + 7, 73856093) ^ Math.imul(y + 3, 19349663), 2654435761) >>> 8) & 1023) / 1024; let t = t0, y0 = oy + dy * t, next = g0 > t0 ? g0 : first * Math.pow(grow, shake), last = false;
      for (let s = 0; s <= steps + 4 && t < t1; s += 1) {
        if (next >= g1) { next = last ? t1 : g1 > t ? g1 : t1; last = true; } const mid = 0.5 * (t + next), X = ox + dx * mid, Z = oz + dz * mid, y1 = oy + dy * next, i = ((X / BOX + 0.5) * N) | 0, j = ((Z / BOX + 0.5) * N) | 0;
        if (!met && next > th) { const k = heart * fade(tau); r += k * D.butter[0]; g += k * D.butter[1] * 0.86; u += k * D.butter[2] * 0.72; met = true; }
        if (i >= 0 && j >= 0 && i < N && j < N) {
          const q = (j * N + i) * 8, sOld = Math.abs(under(y1 / OLD) - under(y0 / OLD)) / Math.abs(dy), sY = Math.abs(under(y1 / YOUNG) - under(y0 / YOUNG)) / Math.abs(dy), sG = Math.abs(under(y1 / GAS) - under(y0 / GAS)) / Math.abs(dy);
          const Y = 0.5 * (y0 + y1), n = tile[((((Z * 520 + Y * 900) | 0) & 255) << 8) | (((X * 520 + Y * 700) | 0) & 255)], n2 = tile[((((Z * 1900) | 0) & 255) << 8) | (((X * 1900 - Y * 2600) | 0) & 255)], long = next - t, w = 1 / (1 + (long * 26) ** 2), w2 = 0.8 / (1 + (long * 90) ** 2), rough = (1 + (n - 1) * w) * (1 + (n2 - 1) * w2), gas = ground[q + 6] * Math.max(0, rough) * sG, d = gas * 1.1, T = fade(tau + d * 0.5), lit = 0.5 + 0.5 * rough;
          r += T * (ground[q] * sOld + ground[q + 3] * sY * lit + gas * GLOWS * C[0]); g += T * (ground[q + 1] * sOld + ground[q + 4] * sY * lit + gas * GLOWS * C[1]); u += T * (ground[q + 2] * sOld + ground[q + 5] * sY * lit + gas * GLOWS * C[2]); tau += d; if (tau > 7) break;
        }
        next = t === t0 && g0 > t0 && s === 0 ? first * Math.pow(grow, shake) : next * grow; t = mid * 2 - t; y0 = y1;
      }
    }
    if (!met) { const k = heart * fade(tau); r += k * D.butter[0]; g += k * D.butter[1] * 0.86; u += k * D.butter[2] * 0.72; }
    r *= gain; g *= gain; u *= gain; const L = 0.35 * r + 0.45 * g + 0.2 * u + 1e-6, k = Math.log(1 + 9 * L) / (2.6 * L); out[at] = r * k; out[at + 1] = g * k; out[at + 2] = u * k; out[at + 3] = tau;
  }
}
/** Up to the dots, evenly between lines of sight, in twenty steps of the page's pattern. */
function lay(out, W, H, by, px, w, h) {
  const G = [3 / 255, 7 / 255, 5 / 255];
  for (let y = 0; y < h; y += 1) { const v = Math.max(0, Math.min(H - 1.001, (y + 0.5) / by - 0.5)), j = v | 0, b = v - j; for (let x = 0; x < w; x += 1) { const u = Math.max(0, Math.min(W - 1.001, (x + 0.5) / by - 0.5)), i = u | 0, a = u - i, p = (j * W + i) * 4, q = p + W * 4, e = (1 - a) * (1 - b), f = a * (1 - b), c = (1 - a) * b, d = a * b, r = out[p] * e + out[p + 4] * f + out[q] * c + out[q + 4] * d, g = out[p + 1] * e + out[p + 5] * f + out[q + 1] * c + out[q + 5] * d, l = out[p + 2] * e + out[p + 6] * f + out[q + 2] * c + out[q + 6] * d, m = Math.max(r, g, l, 1e-6), s = Math.min(1, ((Math.min(1, m) * 20 + BAYER[(y & 3) * 4 + (x & 3)]) | 0) / 20), k = 255 * s / Math.max(m, 1e-6), o = 255 * (1 - s); px[y * w + x] = ((255 << 24) | (Math.min(255, l * k + G[2] * o) << 16) | (Math.min(255, g * k + G[1] * o) << 8) | Math.min(255, r * k + G[0] * o)) >>> 0; } }
}
module.exports = { groundOf, tileOf, march, lay };
if (require.main === module) {
  const out = process.argv[2], g = who(456, 5974), file = path.join(__dirname, 'maps', 'A.maps.gz'), m = read(file), S = sparkOf(m), ground = groundOf(m), tile = tileOf(g.seed), dots = strew(g, m, 9500); fs.mkdirSync(out, { recursive: true }); const views = [['1010', eyeAt(1010, S).view], ['1045', eyeAt(1045, S).view], ['1090', eyeAt(1090, S).view], ['among', amongOf(g, {}, m)], ['through', { ...eyeAt(1090, S).view, from: eyeAt(1090, S).view.from.map((v, k) => (k === 1 ? 0.012 : v)) }]];
  const [w, h] = [384, 216], time = (w, h, by, steps) => { const W = Math.ceil(w / by), H = Math.ceil(h / by), sky = new Float32Array(W * H * 4), px = new Uint32Array(w * h), ms = []; for (const [, view] of views) { const cam = cameraOf(view, W, H); for (let k = 0; k < 14; k += 1) { const t = performance.now(); march(ground, tile, cam, W, H, steps, sky); lay(sky, W, H, by, px, w, h); if (k > 5) ms.push(performance.now() - t); } } ms.sort((a, b) => a - b); console.log(`${w} x ${h}, a line every ${by} dots, ${steps} stretches: middle ${ms[ms.length >> 1].toFixed(1)} ms, slowest ${ms[ms.length - 1].toFixed(1)}`); };
  for (const gain of [0.12, 0.2]) for (const [by, steps] of [[2, 32], [3, 24], [4, 20]]) for (const [name, view] of views) {
    const W = Math.ceil(w / by), H = Math.ceil(h / by), sky = new Float32Array(W * H * 4), px = new Uint32Array(w * h); march(ground, tile, cameraOf(view, W, H), W, H, steps, sky, gain); lay(sky, W, H, by, px, w, h); const full = cameraOf(view, w, h);
    for (const v of dots) { const x = v.x - full.from[0], y = v.y - full.from[1], z = v.z - full.from[2], d = x * full.f[0] + y * full.f[1] + z * full.f[2]; if (d < 0.004) continue; const X = (w / 2 + ((x * full.r[0] + y * full.r[1] + z * full.r[2]) * full.focal) / d) | 0, Y = (h / 2 - ((x * full.u[0] + y * full.u[1] + z * full.u[2]) * full.focal) / d) | 0; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const tau = sky[(Math.min(H - 1, (Y / by) | 0) * W + Math.min(W - 1, (X / by) | 0)) * 4 + 3], much = Math.min(1, (0.12 + 0.88 * v.luck ** 6) * Math.min(1, 0.25 + 0.12 / d) * Math.exp(-tau * Math.min(1, d) * 0.8)), c = v.kind === 'old' ? D.butter : v.kind === 'mid' ? D.vellum : D.lilacWhite, i = Y * w + X, p = px[i], q = [0, 1, 2].map((k) => Math.max((p >>> (8 * k)) & 255, ((p >>> (8 * k)) & 255) * (1 - much) + 255 * c[k] * much)); px[i] = ((255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0; }
    png(`${out}/g${gain}-${name}-${by}.png`, px, w, h, 1, 0);
  }
  for (const [a, b] of [[384, 216], [480, 258], [600, 323]]) for (const [by, steps] of [[3, 24], [4, 20]]) time(a, b, by, steps);
}
