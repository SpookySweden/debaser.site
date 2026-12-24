/* The hull of `hull.cjs` in three directions: rows, then columns, then depth, each a walk along parabolas. A line of the grid at a time, sixteen side by side (so the quick memory is used well). */
'use strict';
const { lineOf } = require('./hull.cjs');
/** out = least over q of a(q) + |x - q|²/2 on a grid that goes round, `dim` [nx, ny, nz]; no dot goes further than `R` squares. In place. */
function least3(a, dim, R) {
  const [nx, ny, nz] = dim, most = Math.max(...dim) + 2 * R, f = new Float64Array(most), g = new Float64Array(most), at = new Int32Array(most + 1), from = new Float64Array(most + 2), B = 16, box = new Float64Array(B * Math.max(...dim));
  const line = (n, get, put) => { for (let i = 0; i < n; i += 1) f[i + R] = box[get + i]; for (let i = 0; i < R; i += 1) { f[i] = f[n + i]; f[n + R + i] = f[R + i]; } lineOf(f, n + 2 * R, g, at, from); for (let i = 0; i < n; i += 1) box[put + i] = g[i + R]; };
  for (let o = 0; o < a.length; o += nx) { for (let i = 0; i < nx; i += 1) box[i] = a[o + i]; line(nx, 0, 0); for (let i = 0; i < nx; i += 1) a[o + i] = box[i]; }
  for (const [n, step, outer, wide] of [[ny, nx, nz, nx * ny], [nz, nx * ny, ny, nx]]) for (let z = 0; z < outer; z += 1) for (let x = 0; x < nx; x += B) {
    const o = z * wide + x; for (let y = 0; y < n; y += 1) for (let b = 0; b < B; b += 1) box[b * n + y] = a[o + y * step + b];
    for (let b = 0; b < B; b += 1) line(n, b * n, b * n);
    for (let y = 0; y < n; y += 1) for (let b = 0; b < B; b += 1) a[o + y * step + b] = box[b * n + y];
  }
  return a;
}
/** Where every point of the block lies: `T` = growth x the push's potential, in squares². Hands how far each goes (squares, three arrays) and what it gave up (squares²). */
function gatherAtOnce3(T0, dim, { R = 32, keep = 0 } = {}) {
  const T = Float64Array.from(T0, (v) => Math.round(v * 65536) / 65536), [nx, ny, nz] = dim, n = T.length, hull = least3(Float64Array.from(T), dim, R); for (let i = 0; i < n; i += 1) hull[i] = -hull[i]; least3(hull, dim, R);
  const d = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], hot = new Float32Array(n), own = [0, 0, 0], to = [0, 0, 0];
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const e = [[x < nx - 1 ? i + 1 : i + 1 - nx, x > 0 ? i - 1 : i - 1 + nx], [y < ny - 1 ? i + nx : i + nx - nx * ny, y > 0 ? i - nx : i - nx + nx * ny], [z < nz - 1 ? i + nx * ny : i + nx * ny - n, z > 0 ? i - nx * ny : i - nx * ny + n]], off = T[i] + hull[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + (1 - free) * keep; let h = 0;
    for (let q = 0; q < 3; q += 1) { own[q] = 0.5 * (T[e[q][0]] - T[e[q][1]]); to[q] = -0.5 * (hull[e[q][0]] - hull[e[q][1]]); const v = own[q] - to[q]; h += v * v; d[q][i] = to[q] + v * k; } hot[i] = h;
  }
  return { d, hot };
}
module.exports = { least3, gatherAtOnce3 };
if (require.main === module) { // Against the long way, on a small block.
  const dim = [16, 16, 16], T = new Float64Array(4096); let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, c = Array.from({ length: 12 }, () => [...[0, 0, 0].map(() => Math.round(r() * 4 - 2)), r() * 6.28, r() * 1.2]);
  for (let i = 0; i < 4096; i += 1) { const x = i & 15, y = (i >> 4) & 15, z = i >> 8; T[i] = c.reduce((a, [p, q, w, f, m]) => a + m * Math.sin((2 * Math.PI * (p * x + q * y + w * z)) / 16 + f), 0); }
  const a = least3(Float64Array.from(T), dim, 6); let worst = 0; for (let i = 0; i < 4096; i += 7) { const x = i & 15, y = (i >> 4) & 15, z = i >> 8; let b = 1e9; for (let w = -6; w <= 6; w += 1) for (let v = -6; v <= 6; v += 1) for (let u = -6; u <= 6; u += 1) b = Math.min(b, T[(((z + w) & 15) << 8) | (((y + v) & 15) << 4) | ((x + u) & 15)] + (u * u + v * v + w * w) / 2); worst = Math.max(worst, Math.abs(b - a[i])); } console.log(`three directions, off from the long way at most ${worst}`);
}
