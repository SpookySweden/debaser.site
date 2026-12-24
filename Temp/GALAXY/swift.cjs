/*
 * HEARTH FOR A LIVE PAGE: what is dear is made once, the picture only looks it up. node Temp/GALAXY/swift.cjs <out> [--map o] [--times 60]
 *   once a galaxy:        its gas (`gas.cjs`), a helper's work
 *   once a gas step:      five maps, coarse to fine (`cloth`)
 *   once a slant:         the colours of the disc as it looks from there: lanes, light, births, already squeezed and coloured (`dress`)
 *   every picture:        where a dot's line of sight meets the disc, one look into the dress, one into the heart's table, 20 steps of the pattern (`draw`)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { png } = require('../THE-VIEW/load.cjs'), { read, BOX } = require('./gas.cjs'), { who } = require('./who.cjs'), { VIEWS, cameraOf } = require('./light.cjs'), { D, GROUND, OLD } = require('./looks.cjs'), { packed } = require('./fast.cjs');
const S = 256, now = () => Number(process.hrtime.bigint()) / 1e6, mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const violet = mix(D.royalBlue, D.orchid, 0.62), deep = mix(D.royalBlue, D.orchid, 0.25), BLUE = mix(D.royalBlue, D.lightBlue, 0.8), PALE = mix(D.butter, D.vellum, 0.6), BIRTH = mix(D.rose, D.lightRed, 0.55);
/** The squeeze (asinh, colour kept) from a table: by brightness, so many times. */
const SQ = new Float32Array(4096), TOP = 64; for (let i = 0; i < 4096; i += 1) { const v = ((i + 0.5) / 4096) ** 2 * TOP; SQ[i] = (Math.asinh(v) / Math.asinh(12) / v) * 1.36; }
const squeeze = (v) => SQ[Math.min(4095, (Math.sqrt(v / TOP) * 4096) | 0)];
/** The disc as it looks from a slant (1 straight down, more the flatter): three bytes a place, and how much of the heart comes through. One look for each size of map. */
function dress(map, n, slant, old, out = { rgb: new Uint8Array(n * n * 4), n }) {
  const p = out.rgb, ink = mix(old, D.lightRed, 0.35);
  for (let i = 0; i < n * n; i += 1) {
    const q = i * 6, gas = map[q + 4], tau = gas * slant * 0.6, black = 1 - 0.62 * Math.min(1, tau / 2.4), half = 1 / (1 + 0.5 * tau), o = 0.27 * map[q] * slant * black * (0.35 + 0.65 * half), m = 0.1 * map[q + 1] * slant * black * half, y = map[q + 2] * slant * half, b = 0.5 * y * (0.45 + 0.55 * black), s = map[q + 3] * slant * half, f = 0.11 * s * Math.sqrt(s) * 1.1, w = m + 0.035 * y * y;
    const hair = Math.max(-1, Math.min(1, ((map[q + 5] - 0.045) / 0.075) * 2 - 1)), g = Math.min(1.6, gas * slant), cold = 0.42 * Math.sqrt(g) * (0.55 + 0.45 * Math.min(1, g)) * (0.8 + 0.75 * hair) * (0.55 + 0.45 * black);
    let r = ink[0] * o + BLUE[0] * b + D.vellum[0] * w + BIRTH[0] * f, v = ink[1] * o + BLUE[1] * b + D.vellum[1] * w + BIRTH[1] * f, l = ink[2] * o + BLUE[2] * b + D.vellum[2] * w + BIRTH[2] * f; const k = squeeze(0.35 * r + 0.45 * v + 0.2 * l + 1e-6); r *= k; v *= k; l *= k;
    r += (violet[0] * 0.62 + deep[0] * 0.2) * cold * Math.max(0, 1 - 1.2 * r); v += (violet[1] * 0.62 + deep[1] * 0.2) * cold * Math.max(0, 1 - 1.2 * v); l += (violet[2] * 0.62 + deep[2] * 0.2) * cold * Math.max(0, 1 - 1.2 * l);
    const c = i * 4; p[c] = Math.min(255, r * 200); p[c + 1] = Math.min(255, v * 200); p[c + 2] = Math.min(255, l * 200); p[c + 3] = 255 * (0.5 + 0.5 * Math.exp(-tau));
  }
  return out;
}
/** The heart's own light by how near a line of sight passes, coloured and squeezed already. */
const HEART = (() => { const a = new Float32Array(1024 * 3); for (let i = 0; i < 1024; i += 1) { const b = ((i + 0.5) / 1024) ** 2 * 1.44; let s = 0; for (let k = -400; k < 400; k += 1) { const z = ((k + 0.5) / 400) * 1.2, d = Math.sqrt(b + z * z); s += (Math.exp(-d / 0.052) * 42 + Math.exp(-d / 0.13) * 5 + Math.exp(-d / 0.011) * 420) * (1.2 / 400); } const h = s * 1.55, ink = h < 2.5 ? mix(D.apricot, D.amber, clamp(h / 2.5)) : mix(D.amber, PALE, clamp((h - 2.5) / 9)), v = 1.1 * h, k = squeeze(v * (0.35 * ink[0] + 0.45 * ink[1] + 0.2 * ink[2]) + 1e-6); for (let q = 0; q < 3; q += 1) a[i * 3 + q] = Math.min(255, ink[q] * v * k * 200); } return a; })();
/** Twenty steps of the page's pattern: for each of its 16 places and each brightness, how much of the ink. */
const STEP = (() => { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], a = new Float32Array(16 * 512); for (let q = 0; q < 16; q += 1) for (let i = 0; i < 512; i += 1) { const v = i / 200; a[q * 512 + i] = i === 0 ? 0 : Math.min(1, Math.floor(Math.min(1, v) * 20 + (B[q] + 0.5) / 16) / 20) / Math.max(v, 1e-6) * (255 / 200); } return a; })();
/** One picture. `c`: where one stands; `d`: the dress; `px`: the page's cells (what is there already stays where the galaxy ends). */
function draw(px, w, h, c, d) {
  const n = d.n, rgb = d.rgb, [ox, oy, oz] = c.from, k = n / BOX, half = n / 2 - 0.5, g0 = 3, g1 = 7, g2 = 5, F = 1.612, Y0 = oy * F, most = (BOX / 2) ** 2 * 0.97, inv = 1 / c.focal;
  for (let y = 0; y < h; y += 1) {
    const b = (h / 2 - y - 0.5) * inv, row = (y & 3) * 4; let a = (0.5 - w / 2) * inv, dx = c.f[0] + a * c.r[0] + b * c.u[0], dy = c.f[1] + a * c.r[1] + b * c.u[1], dz = c.f[2] + a * c.r[2] + b * c.u[2]; const sx = c.r[0] * inv, sy = c.r[1] * inv, sz = c.r[2] * inv;
    for (let x = 0, i = y * w; x < w; x += 1, i += 1, dx += sx, dy += sy, dz += sz) {
      const t = -oy / dy; if (!(t > 0)) continue; const X = ox + dx * t, Z = oz + dz * t; if (X * X + Z * Z > most) continue;
      const u = X * k + half, v = Z * k + half, U = u | 0, V = v | 0; if (U < 0 || V < 0 || U >= n - 1 || V >= n - 1) continue;
      const p = u - U, q = v - V, A = (V * n + U) << 2, C = A + (n << 2), w3 = p * q, w2 = q - w3, w1 = p - w3, w0 = 1 - p - w2; let r = rgb[A] * w0 + rgb[A + 4] * w1 + rgb[C] * w2 + rgb[C + 4] * w3, g = rgb[A + 1] * w0 + rgb[A + 5] * w1 + rgb[C + 1] * w2 + rgb[C + 5] * w3, l = rgb[A + 2] * w0 + rgb[A + 6] * w1 + rgb[C + 2] * w2 + rgb[C + 6] * w3;
      // (The heart is a ball, pressed flat: how near the line passes it.)
      const DY = dy * F, m2 = 1 / (dx * dx + DY * DY + dz * dz), at = (ox * dx + Y0 * DY + oz * dz) * m2, near = ox * ox + Y0 * Y0 + oz * oz - at * at / m2;
      if (near < 0.6) { const H = Math.min(1023, (Math.sqrt((near > 0 ? near : 0) / 1.44) * 1024) | 0) * 3, thr = (rgb[A + 3] + rgb[C + 7]) / 510; r += HEART[H] * thr * (1 - r / 420); g += HEART[H + 1] * thr * (1 - g / 420); l += HEART[H + 2] * thr * (1 - l / 420); }
      const top = r > g ? (r > l ? r : l) : g > l ? g : l; if (top < 1) continue; const s = STEP[((row + (x & 3)) << 9) + (top > 511 ? 511 : top | 0)]; r *= s; g *= s; l *= s; const f = 1 - (top * s) / 255; r += g0 * f; g += g1 * f; l += g2 * f;
      px[i] = (0xff000000 | ((l > 255 ? 255 : l) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
    }
  }
}
module.exports = { dress, draw, HEART, S };
if (require.main !== module) return;
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; }, out = process.argv[2], m = read(path.join(__dirname, 'maps', `${opt('map', 'o')}.maps.gz`)), w = 384, h = 216, px = new Uint32Array(w * h), times = Number(opt('times', 60)), mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], late = (a) => a[Math.floor(a.length * 0.95)];
fs.mkdirSync(out, { recursive: true });
let t = now(); const map = packed(m, S); console.log(`the maps in one block (once a gas step): ${(now() - t).toFixed(1)} ms`);
for (const [name, view] of [['whole', VIEWS.whole({})], ['fills the view', VIEWS.whole({ size: 0.8 })], ['small', VIEWS.whole({ size: 0.06 })], ['flat', VIEWS.whole({ up: 14 })]]) {
  const c = cameraOf(view, w, h), slant = 1 / Math.max(0.14, Math.sin(Math.asin(c.from[1] / Math.hypot(...c.from)))), D0 = [], P = []; let d = null;
  for (let k = 0; k < 12; k += 1) { t = now(); d = dress(map, S, slant, OLD.ink, d ?? undefined); D0.push(now() - t); }
  for (let k = 0; k < times; k += 1) { px.fill(0); t = now(); draw(px, w, h, c, d); P.push(now() - t); }
  console.log(`${name}: a picture ${mid(P).toFixed(2)} ms in the middle, ${late(P).toFixed(2)} one in twenty; its dress (once a slant) ${mid(D0).toFixed(1)} ms`); px.forEach((v, i) => { if (v === 0) px[i] = 0xff050703; }); png(`${out}/swift-${name.replace(/ /g, '-')}.png`, px, w, h, 4, 0);
}
