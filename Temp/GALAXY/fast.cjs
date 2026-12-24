/*
 * THE CHEAP WAY TO DRAW A WHOLE GALAXY, one thread, and how near it comes to the long way (`light.cjs`): from outside, every light of the disc lies in thin sheets, so a dot asks a few places and not eighty.
 *   node Temp/GALAXY/fast.cjs <out folder> [--map o] [--times 12]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { png } = require('../THE-VIEW/load.cjs'), { read, BOX } = require('./gas.cjs'), { who } = require('./who.cjs'), { VIEWS, cameraOf, see } = require('./light.cjs'), { paint } = require('./looks.cjs');
/** Six maps in one block, coarser (for far away), each against its own mean over the disc (or the means given: so that a film doesn't pump). */
function packed(m, S, given) {
  const M = m.M, f = M / S, b = new Float32Array(S * S * 6), names = ['old', 'mid', 'blue', 'spark', 'gas'], mean = (a) => { let s = 0, n = 0; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const r = Math.hypot((x + 0.5) / M - 0.5, (y + 0.5) / M - 0.5) * BOX; if (r >= 0.25 && r < 0.85) { s += a[y * M + x]; n += 1; } } return s / n; }, k = given ?? names.map((n) => 1 / (mean(m[n]) || 1));
  for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { const o = (y * S + x) * 6; for (let j = 0; j < f; j += 1) for (let i = 0; i < f; i += 1) { const q = (y * f + j) * M + x * f + i; for (let n = 0; n < 5; n += 1) b[o + n] += (m[names[n]][q] * k[n]) / (f * f); if (m.hair) { const h = m.H / M; let s = 0; for (let v = 0; v < h; v += 1) for (let u = 0; u < h; u += 1) s += m.hair[((y * f + j) * h + v) * m.H + (x * f + i) * h + u]; b[o + 5] += s / (h * h) / (f * f); } } if (!m.hair) b[o + 5] = 0.0825; }
  b.k = k; return b;
}
const S = 256, ms = (t) => Number(process.hrtime.bigint() - t) / 1e6;
// The round heart, seen from anywhere: how much of it a line of sight has by how near it passes, once.
const HEART = (() => { const a = new Float32Array(512); for (let i = 0; i < 512; i += 1) { const b = (i / 512) * 1.2; let s = 0; for (let k = -300; k < 300; k += 1) { const z = (k + 0.5) / 300 * 1.2, d = Math.hypot(b, z); s += (Math.exp(-d / 0.052) * 42 + Math.exp(-d / 0.13) * 5) * (1.2 / 300); } a[i] = s; } return a; })();
const KEYS = ['old', 'oldRaw', 'mid', 'blue', 'blueRaw', 'spark', 'sparkRaw', 'bulge', 'tau', 'gas', 'hair', 'near'];
function quick(map, view, w, h, s) {
  const c = cameraOf(view, w, h), [ox, oy, oz] = c.from, A = new Float32Array(6), Q = new Float32Array(6);
  const ask = (X, Z, into) => { const u = (X / BOX + 0.5) * S - 0.5, v = (Z / BOX + 0.5) * S - 0.5, x = Math.floor(u), y = Math.floor(v); if (x < 0 || y < 0 || x >= S - 1 || y >= S - 1) { into.fill(0); return; } const p = u - x, q = v - y, a = (y * S + x) * 6, b = a + S * 6, w0 = (1 - p) * (1 - q), w1 = p * (1 - q), w2 = (1 - p) * q, w3 = p * q; for (let k = 0; k < 6; k += 1) into[k] = map[a + k] * w0 + map[a + 6 + k] * w1 + map[b + k] * w2 + map[b + 6 + k] * w3; };
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const i = y * w + x, a = (x + 0.5 - w / 2) / c.focal, b = (h / 2 - y - 0.5) / c.focal; let dx = c.f[0] + a * c.r[0] + b * c.u[0], dy = c.f[1] + a * c.r[1] + b * c.u[1], dz = c.f[2] + a * c.r[2] + b * c.u[2]; const l = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); dx *= l; dy *= l; dz *= l;
    const slant = 1 / Math.max(0.14, Math.abs(dy)), t = -oy / dy, X = ox + dx * t, Z = oz + dz * t; if (t < 0 || X * X + Z * Z > (BOX / 2) ** 2 * 0.97) { for (const k of KEYS) s[k][i] = 0; continue; }
    ask(X, Z, A); const e = (0.022 * slant) , r = Math.sqrt(X * X + Z * Z); // the suns' thick disc: once a little before, once a little behind the dust
    ask(X - dx * e, Z - dz * e, Q); const tau = A[4] * slant * (1.25 - 0.55 * Math.min(1.2, r)) * 0.62, through = Math.exp(-tau), half = tau > 1e-3 ? (1 - through) / tau : 1;
    const front = Q[0]; ask(X + dx * e, Z + dz * e, Q); const back = Q[0];
    s.oldRaw[i] = 0.5 * (front + back) * slant; s.old[i] = 0.5 * (front * (0.55 + 0.45 * half) + back * through) * slant; s.mid[i] = A[1] * slant * (0.3 + 0.4 * half + 0.3 * through); s.blueRaw[i] = A[2] * slant; s.blue[i] = A[2] * slant * (0.24 + 0.52 * half + 0.24 * through); s.sparkRaw[i] = A[3] * slant; s.spark[i] = A[3] * slant * (0.18 + 0.64 * half + 0.18 * through);
    // (A flattened ball: the line is stretched upright before one asks how near it passes.)
    const F = 1.612, Y0 = oy * F, DY = dy * F, n2 = 1 / (dx * dx + DY * DY + dz * dz), at = -(ox * dx + Y0 * DY + oz * dz) * n2, px = ox + dx * at, py = Y0 + DY * at, pz = oz + dz * at, near = Math.sqrt(px * px + py * py + pz * pz), H = HEART[Math.min(511, (near / 1.2) * 512) | 0] * Math.sqrt(n2);
    const before = at < t ? 0.5 + 0.5 * Math.min(1, (t - at) / 0.05) : 0.5 - 0.5 * Math.min(1, (at - t) / 0.05); s.bulge[i] = H * (before + (1 - before) * through); s.tau[i] = tau; s.gas[i] = A[4] * slant; s.hair[i] = A[5];
  }
}
module.exports = { packed, quick, KEYS, S };
if (require.main !== module) return;
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; }, out = process.argv[2], g = who(456, 5974), m = read(path.join(__dirname, 'maps', `${opt('map', 'o')}.maps.gz`)), t0 = process.hrtime.bigint(), map = packed(m, S); console.log(`the maps made one block: ${ms(t0).toFixed(1)} ms`);
fs.mkdirSync(out, { recursive: true });
const w = 384, h = 216, view = VIEWS.whole({}), built = g.built(), s = see(g, m, { w, h, fine: 1, one: true, view, part: [-1, 1] }); let least = 1e9; const all = [];
for (let k = 0; k < Number(opt('times', 12)); k += 1) { const t = process.hrtime.bigint(); quick(map, view, w, h, s); const d = ms(t); all.push(d); least = Math.min(least, d); }
console.log(`light for ${w} x ${h} dots: ${all.sort((a, b) => a - b)[all.length >> 1].toFixed(1)} ms in the middle, ${least.toFixed(1)} at best`);
png(`${out}/fast-whole.png`, paint(g, m, s, 'hearth', built), w, h, 4, 0);
const t1 = process.hrtime.bigint(), long = see(g, m, { w, h, fine: 2, one: true, view }); console.log(`the long way: ${ms(t1).toFixed(0)} ms, one thread`); png(`${out}/long-whole.png`, paint(g, m, long, 'hearth', built), w, h, 4, 0);
