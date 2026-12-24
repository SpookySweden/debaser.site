/*
 * HOW FINE MUST IT BE UNTIL HAIRS RUN INTO A KNOT? The site's block (`block-fields.ts`, its great shapes number for number), falling together by its own weight, with a finer cube about one knot, and a finer one in that.
 *   node --max-old-space-size=12000 Temp/WHOLE/hairs.cjs <out folder> [--n 456] [--minute 27] [--side 0.28,0.07] [--dots 256] [--base 256] [--gain 0.2] [--more 1.8] [--stick 4] [--steps 28]
 * Each cube holds the waves of the one before and its own finer ones; the pull is split by reach: far from the wide lattice, near from the fine one (the usual zoom). Real steps of gravity, as in the first web (`fabric.cjs`, `gather`),
 * where what meets is slowed to its neighbours' common speed. Not the one-step hull of `room.cjs`.
 * Out: maps (`make.cjs`'s form) of a thin layer about the knot and of a deep one, from three sides, at every cube's own width; `hairs-paint.cjs` colours them.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), B = require('./fabric.cjs'), { lib, random } = require('../THE-VIEW/load.cjs'), BF = lib('cyclical/block-fields.ts'), { R, C } = B;
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n0 = Number(opt('n', 456)), f = Number(opt('minute', 27)) / 60, SIDES = opt('side', '0.28,0.07').split(',').filter((v) => Number(v) > 0).map(Number), M = Number(opt('dots', 256)), NX = Number(opt('base', 256)), gain = Number(opt('gain', 0.2)), early = Number(opt('early', 0.4)), more = Number(opt('more', 1.8)), stick = Number(opt('stick', 4)), steps = Number(opt('steps', 28)), w = Number(opt('w', 768)), h = Math.round((w * 9) / 16), TAU = 2 * Math.PI, CALM = 0.02;
const top = gain * (early + (1 - early) * C.growthAt(f)), first = Math.min(Number(opt('first', 0.012)), top / 4); fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`), cycle = R.makeCycle(0, n0), F = BF.makeFields(cycle), amp = R.AMP.base * cycle.constants.gravity; say(`the block's ripples; growth ${first.toFixed(3)} to ${top.toFixed(3)}`);
/* ---- the law of the finer ripples: the site's, as strong as its own blocks have it (counted by the lane of the web in depth), with more of the finest */
const MORE = [3.17e-3, 2.78e-3, 2.4e-3, 2.03e-3, 1.67e-3, 1.39e-3, 1.1e-3, 1.0e-3];
const strengthOf = (k) => { const v = k / TAU, t = Math.min(MORE.length - 1.001, Math.max(0, 2 * Math.log2(v))), i = Math.floor(t); return ((MORE[i] + (MORE[i + 1] - MORE[i]) * (t - i)) * (1 + (v / 25) ** 2) ** (more / 2) * R.power(k)) / k; };
/** A lattice: `dim` squares of `cell` map widths, its middle where it began at `q0`. `round`: the block itself, which goes round. */
const lattice = (dim, cell, q0, round) => { const n = dim[0] * dim[1] * dim[2]; return { dim, cell, q0, round, n, K: dim.map((m) => Float64Array.from({ length: m }, (_, i) => (TAU * (i < m / 2 ? i : i - m)) / (m * cell))), P: [0, 1, 2].map(() => new Float32Array(n)), V: [0, 1, 2].map(() => new Float32Array(n)), hot: new Float32Array(n), at: [...q0] }; };
/** Minus the slope of the potential of what `re`, `im` hold, `keep(k²)` of each wave; three ways, 32 bits. */
function pull(L, re, im, keep) {
  const [a, b, c, d] = [0, 1, 2, 3].map(() => new Float64Array(L.n)), [X, Y, Z] = L.dim;
  for (let z = 0, i = 0; z < Z; z += 1) for (let y = 0; y < Y; y += 1) { const kz = L.K[2][z], ky = L.K[1][y], yz = kz * kz + ky * ky; for (let x = 0; x < X; x += 1, i += 1) { if (i === 0 || x === X / 2 || y === Y / 2 || z === Z / 2) continue; const kx = L.K[0][x], k2 = kx * kx + yz, q = keep(k2) / k2, p = re[i] * q, r = im[i] * q; a[i] = -kx * r - ky * p; b[i] = kx * p - ky * r; c[i] = -kz * r; d[i] = kz * p; } }
  BF.fft3(a, b, X, Y, Z, true); const one = Float32Array.from(a), two = Float32Array.from(b); BF.fft3(c, d, X, Y, Z, true); return [one, two, Float32Array.from(c)];
}
/** The eight squares about a place and their shares; false: outside of a cube. */
const at8 = new Int32Array(8), wt = new Float64Array(8);
function about(L, x, y, z) {
  const [X, Y, Z] = L.dim, by = 1 / L.cell, u = (x - L.at[0]) * by + X / 2 - 0.5, v = (y - L.at[1]) * by + Y / 2 - 0.5, t = (z - L.at[2]) * by + Z / 2 - 0.5; let a = Math.floor(u), b = Math.floor(v), c = Math.floor(t); const fx = u - a, fy = v - b, fz = t - c;
  if (L.round) { a = ((a % X) + X) % X; b = ((b % Y) + Y) % Y; c = ((c % Z) + Z) % Z; } else if (a < 0 || b < 0 || c < 0 || a >= X - 1 || b >= Y - 1 || c >= Z - 1) return false;
  const a1 = a + 1 === X ? 0 : a + 1, b0 = b * X, b1 = (b + 1 === Y ? 0 : b + 1) * X, c0 = c * X * Y, c1 = (c + 1 === Z ? 0 : c + 1) * X * Y, gx = 1 - fx, gy = 1 - fy, gz = 1 - fz;
  at8[0] = c0 + b0 + a; at8[1] = c0 + b0 + a1; at8[2] = c0 + b1 + a; at8[3] = c0 + b1 + a1; at8[4] = c1 + b0 + a; at8[5] = c1 + b0 + a1; at8[6] = c1 + b1 + a; at8[7] = c1 + b1 + a1;
  wt[0] = gx * gy * gz; wt[1] = fx * gy * gz; wt[2] = gx * fy * gz; wt[3] = fx * fy * gz; wt[4] = gx * gy * fz; wt[5] = fx * gy * fz; wt[6] = gx * fy * fz; wt[7] = fx * fy * fz; return true;
}
const read8 = (a) => a[at8[0]] * wt[0] + a[at8[1]] * wt[1] + a[at8[2]] * wt[2] + a[at8[3]] * wt[3] + a[at8[4]] * wt[4] + a[at8[5]] * wt[5] + a[at8[6]] * wt[6] + a[at8[7]] * wt[7];
/** The pushes a lattice begins with: the block's, every coarser cube's finer waves, and its own. */
function setOut(L, before, seed) {
  const re = new Float64Array(L.n), im = new Float64Array(L.n), r = random(R.hash(R.CYCLICAL_SEED, 43, n0, seed)), [X, Y, Z] = L.dim, vol = L.n * L.cell ** 3, over = before.length ? Math.PI / before[before.length - 1].cell : 0;
  for (let i = 0; i < L.n; i += 1) re[i] = Math.sqrt(-2 * Math.log(Math.max(1e-12, r()))) * Math.cos(TAU * r()); BF.fft3(re, im, X, Y, Z, false);
  for (let z = 0, i = 0; z < Z; z += 1) for (let y = 0; y < Y; y += 1) for (let x = 0; x < X; x += 1, i += 1) { const a = Math.abs(L.K[0][x]), b = Math.abs(L.K[1][y]), c = Math.abs(L.K[2][z]), k2 = a * a + b * b + c * c; const g = k2 === 0 || (a < over && b < over && c < over) ? 0 : Math.sqrt((L.n * strengthOf(Math.sqrt(k2)) * (1 - Math.exp(-k2 * CALM * CALM))) / vol); re[i] *= g; im[i] *= g; }
  L.own = pull(L, re, im, () => 1); L.at = [...L.q0];
  for (let z = 0, i = 0; z < Z; z += 1) for (let y = 0; y < Y; y += 1) for (let x = 0; x < X; x += 1, i += 1) {
    const q = [L.q0[0] + (x + 0.5 - X / 2) * L.cell, L.q0[1] + (y + 0.5 - Y / 2) * L.cell, L.q0[2] + (z + 0.5 - Z / 2) * L.cell], p = BF.pushAt(F, q[0], q[1], q[2]), v = [p[0], p[1], p[2]];
    for (const b of before) { const was = b.at; b.at = b.q0; if (about(b, q[0], q[1], q[2])) for (let k = 0; k < 3; k += 1) v[k] += amp * read8(b.own[k]); b.at = was; }
    for (let k = 0; k < 3; k += 1) { const s = v[k] + amp * L.own[k][i]; L.V[k][i] = s; L.P[k][i] = q[k] + first * s; }
  }
}
/** All of them one step further. `reach`: where a finer lattice takes over from a coarser one, one and a quarter of the coarser's squares. */
function step(all, g, to, followed) {
  const mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid, over = Math.log(to / g), cools = Math.exp(-0.5 * over);
  for (const L of all) for (let k = 0; k < 3; k += 1) { const p = L.P[k], v = L.V[k], d = mid - g; for (let i = 0; i < L.n; i += 1) p[i] += d * v[i]; }
  if (followed) { const c = [0, 1, 2].map((k) => { let s = 0; for (const i of followed) s += all[0].P[k][i]; return s / followed.length; }); for (const L of all.slice(1)) L.at = c; }
  const lies = [], full = [], part = [];
  all.forEach((L, j) => {
    const re = new Float64Array(L.n), im = new Float64Array(L.n), [p0, p1, p2] = L.P; for (let i = 0; i < L.n; i += 1) if (about(L, p0[i], p1[i], p2[i])) for (let q = 0; q < 8; q += 1) re[at8[q]] += wt[q];
    lies[j] = Float32Array.from(re); BF.fft3(re, im, ...L.dim, false); const lo = j > 0 ? (1.25 * all[j - 1].cell) ** 2 / 2 : 0, hi = (1.25 * L.cell) ** 2 / 2, high = j > 0 ? (k2) => 1 - Math.exp(-k2 * lo) : () => 1;
    full[j] = pull(L, re, im, high); if (j + 1 < all.length) part[j] = pull(L, re, im, (k2) => high(k2) * Math.exp(-k2 * hi));
  });
  all.forEach((L, j) => {
    const [p0, p1, p2] = L.P, [v0, v1, v2] = L.V, m0 = new Float32Array(L.n), m1 = new Float32Array(L.n), m2 = new Float32Array(L.n), own = lies[j];
    for (let i = 0; i < L.n; i += 1) {
      const x = p0[i], y = p1[i], z = p2[i]; let a = 0, b = 0, c = 0; for (let q = 0; q < j; q += 1) if (about(all[q], x, y, z)) { a += read8(part[q][0]); b += read8(part[q][1]); c += read8(part[q][2]); }
      const on = about(L, x, y, z); if (on) { a += read8(full[j][0]); b += read8(full[j][1]); c += read8(full[j][2]); }
      const A = (v0[i] = v0[i] * keep + by * a), Bb = (v1[i] = v1[i] * keep + by * b), Cc = (v2[i] = v2[i] * keep + by * c); if (on) for (let q = 0; q < 8; q += 1) { const s = at8[q], e = wt[q]; m0[s] += e * A; m1[s] += e * Bb; m2[s] += e * Cc; }
    }
    if (stick > 0) for (let i = 0; i < L.n; i += 1) { L.hot[i] *= cools; if (!about(L, p0[i], p1[i], p2[i])) continue; const m = read8(own); if (m < 1.8) continue; const holds = Math.exp(-stick * over * Math.min(1, (m - 1.8) / 4)), a = read8(m0) / m, b = read8(m1) / m, c = read8(m2) / m, d0 = v0[i] - a, d1 = v1[i] - b, d2 = v2[i] - c; v0[i] = a + d0 * holds; v1[i] = b + d1 * holds; v2[i] = c + d2 * holds; L.hot[i] += (d0 * d0 + d1 * d1 + d2 * d2) * (1 - holds * holds); }
    for (let k = 0; k < 3; k += 1) { const p = L.P[k], v = L.V[k], d = to - mid; for (let i = 0; i < L.n; i += 1) p[i] += d * v[i]; }
  });
}
const growth = Array.from({ length: steps + 1 }, (_, s) => first * (top / first) ** (s / steps));
/* ---- which knot: the block alone, coarse; the heaviest place in it that isn't near a side of the depth */
const Q = (L, i) => { const [X, Y, Z] = L.dim; return [L.q0[0] + ((i % X) + 0.5 - X / 2) * L.cell, L.q0[1] + ((((i / X) | 0) % Y) + 0.5 - Y / 2) * L.cell, L.q0[2] + (((i / X / Y) | 0) + 0.5 - Z / 2) * L.cell]; };
let place;
if (opt('place', '')) place = opt('place', '').split(':').map(Number);
else {
  const L = lattice([128, 64, 64], 1 / 128, [0.5, 0.25, 0], true); setOut(L, [], 7); for (let s = 1; s <= 14; s += 1) { const g = (k) => first * (top / first) ** (k / 14); step([L], g(s - 1), g(s)); }
  const a = new Float32Array(L.n); for (let i = 0; i < L.n; i += 1) { about(L, L.P[0][i], L.P[1][i], L.P[2][i]); for (let q = 0; q < 8; q += 1) a[at8[q]] += wt[q]; }
  const tops = []; for (let z = 14; z < 50; z += 1) for (let y = 0; y < 64; y += 1) for (let x = 0; x < 128; x += 1) { let v = 0; for (let k = -1; k <= 1; k += 1) for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) v += a[((z + k) * 64 + ((y + j + 64) % 64)) * 128 + ((x + i + 128) % 128)]; tops.push([v, x, y, z]); }
  tops.sort((p, q) => q[0] - p[0]); const picked = []; for (const t of tops) { if (picked.every((p) => Math.hypot(B.near((t[1] - p[1]) / 128, 1), B.near((t[2] - p[2]) / 128, 0.5), (t[3] - p[3]) / 128) > 0.12)) picked.push(t); if (picked.length === 6) break; }
  const t = picked[Number(opt('which', 0))], goal = [(t[1] + 0.5) / 128, (t[2] + 0.5) / 128, (t[3] + 0.5) / 128 - 0.25], c = [0, 0, 0]; let many = 0;
  for (let i = 0; i < L.n; i += 1) { const d = [B.near(L.P[0][i] - goal[0], 1), B.near(L.P[1][i] - goal[1], 0.5), B.near(L.P[2][i] - goal[2], 0.5)]; if (Math.hypot(...d) > 0.013) continue; const q = Q(L, i); for (let k = 0; k < 3; k += 1) c[k] += q[k] - L.P[k][i] + d[k]; many += 1; }
  place = goal.map((v, k) => v + c[k] / many); say(`six knots: ${picked.map((p) => `${p[0].toFixed(0)} at ${(p[1] / 128).toFixed(2)} ${(p[2] / 128).toFixed(2)} ${(p[3] / 128 - 0.25).toFixed(2)}`).join('; ')}; number ${opt('which', 0)} began about ${place.map((v) => v.toFixed(3)).join(' ')}`);
}
/* ---- all of it together */
const all = [lattice([NX, NX / 2, NX / 2], 1 / NX, [0.5, 0.25, 0], true)]; setOut(all[0], [], 7); for (const side of SIDES) { const L = lattice([M, M, M], side / M, place, false); setOut(L, all, 8 + all.length); all.push(L); } for (const L of all) L.own = null;
const followed = []; for (let i = 0; i < all[0].n; i += 1) { const q = Q(all[0], i); if (Math.hypot(B.near(q[0] - place[0], 1), B.near(q[1] - place[1], 0.5), B.near(q[2] - place[2], 0.5)) < 0.03) { followed.push(i); } }
// (So that the followed ones, and all in the drawing, lie on this side: places are counted from the knot on.)
say(`set out: ${all.map((L) => `${L.n} dots, ${(1 / L.cell).toFixed(0)} to a map width`).join('; ')}`);
for (let i = 0; i < all[0].n; i += 1) { const q = Q(all[0], i); [1, 0.5, 0.5].forEach((s, k) => { all[0].P[k][i] -= s * Math.round((q[k] - place[k]) / s); }); }
/* ---- `--hull`: the same pushes, but in ONE step, "what meets, sticks", as the page has it (`web-hull.ts`): how much of the hairs is left? `--hull 3`: then three small steps towards where most lies near by, as the flat bench's `drawTogether` */
function lineOf(f, n, res, at, from) { let k = 0; at[0] = 0; from[0] = -1e30; from[1] = 1e30; for (let q = 1; q < n; q += 1) { const fq = f[q] + 0.5 * q * q; let v; for (;;) { const p = at[k]; v = (fq - f[p] - 0.5 * p * p) / (q - p); if (v > from[k] || k === 0) break; k -= 1; } if (v <= from[k]) { at[k] = q; from[k + 1] = 1e30; continue; } k += 1; at[k] = q; from[k] = v; from[k + 1] = 1e30; } k = 0; for (let x = 0; x < n; x += 1) { while (from[k + 1] < x) k += 1; const p = at[k], d = x - p; res[x] = f[p] + 0.5 * d * d; } }
function hulled(L) {
  const [X, Y, Z] = L.dim, T = new Float64Array(L.n), by = top / L.cell, e = [1, X, X * Y], most = Math.max(X, Y, Z), f = new Float64Array(most), g = new Float64Array(most), at = new Int32Array(most + 1), from = new Float64Array(most + 2);
  // (The potential, added up from its slopes: along, then down, then deep.)
  for (let z = 0; z < Z; z += 1) for (let y = 0; y < Y; y += 1) for (let x = 0; x < X; x += 1) { const i = (z * Y + y) * X + x; T[i] = x > 0 ? T[i - 1] + 0.5 * by * (L.V[0][i] + L.V[0][i - 1]) : y > 0 ? T[i - X] + 0.5 * by * (L.V[1][i] + L.V[1][i - X]) : z > 0 ? T[i - X * Y] + 0.5 * by * (L.V[2][i] + L.V[2][i - X * Y]) : 0; }
  const least = (a) => { [[X, Y * Z], [Y, X * Z], [Z, X * Y]].forEach(([n, lines], q) => { for (let l = 0; l < lines; l += 1) { const o = q === 0 ? l * X : q === 1 ? ((l / X) | 0) * X * Y + (l % X) : l; for (let k = 0; k < n; k += 1) f[k] = a[o + k * e[q]]; lineOf(f, n, g, at, from); for (let k = 0; k < n; k += 1) a[o + k * e[q]] = g[k]; } }); return a; };
  const upper = least(Float64Array.from(T)); for (let i = 0; i < L.n; i += 1) upper[i] = -upper[i]; least(upper); const KEEP = Number(opt('stay', 0.12));
  for (let i = 0; i < L.n; i += 1) { const c = [i % X, ((i / X) | 0) % Y, (i / X / Y) | 0], off = T[i] + upper[i], free = off < 0.02 ? 1 - off * 50 : 0, k = free + (1 - free) * KEEP, q = Q(L, i); let hot = 0; for (let d = 0; d < 3; d += 1) { const lo = c[d] > 0 ? i - e[d] : i, hi = c[d] < L.dim[d] - 1 ? i + e[d] : i, n = lo === i || hi === i ? 1 : 2, a = (T[hi] - T[lo]) / n, b = -(upper[hi] - upper[lo]) / n; L.P[d][i] = q[d] + (b + (a - b) * k) * L.cell; hot += (a - b) ** 2; } L.hot[i] = hot; }
  // Threads draw together: up the slope of what lies near by.
  for (const reach of [4, 3, 2].slice(0, Number(opt('hull', 0)) - 1)) { const m = new Float64Array(L.n), im = new Float64Array(L.n); L.at = [...L.q0]; for (let i = 0; i < L.n; i += 1) if (about(L, L.P[0][i], L.P[1][i], L.P[2][i])) for (let q = 0; q < 8; q += 1) m[at8[q]] += wt[q]; BF.fft3(m, im, X, Y, Z, false); const wide = (reach * L.cell) ** 2; for (let z = 0, i = 0; z < Z; z += 1) for (let y = 0; y < Y; y += 1) for (let x = 0; x < X; x += 1, i += 1) { const k = Math.exp((-(L.K[0][x] ** 2 + L.K[1][y] ** 2 + L.K[2][z] ** 2) * wide) / 2); m[i] *= k; im[i] *= k; } BF.fft3(m, im, X, Y, Z, true);
    const G = [0, 1, 2].map((d) => { const a = new Float32Array(L.n); for (let i = e[d]; i < L.n - e[d]; i += 1) { const part = Math.min(1, Math.max(0, (m[i] - 1.2) / 2)); if (part > 0) a[i] = Math.max(-0.9 * reach, Math.min(0.9 * reach, (0.8 * part * reach * reach * (m[i + e[d]] - m[i - e[d]])) / 2 / m[i])) * L.cell; } return a; });
    for (let i = 0; i < L.n; i += 1) if (about(L, L.P[0][i], L.P[1][i], L.P[2][i])) { const d = G.map((a) => read8(a)); for (let q = 0; q < 3; q += 1) L.P[q][i] += d[q]; } }
}
if (Number(opt('hull', 0)) > 0) { all.forEach((L) => hulled(L)); for (let i = 0; i < all[0].n; i += 1) { const q = Q(all[0], i); [1, 0.5, 0.5].forEach((s, k) => { all[0].P[k][i] -= s * Math.round((q[k] - place[k]) / s); }); } say('in one step'); }
else for (let s = 1; s <= steps; s += 1) { step(all, growth[s - 1], growth[s], followed); if (s % 4 === 0) say(`step ${s} of ${steps}`); }
/* ---- laid down: the cloth between the dots, finest cube first where it holds */
const c = (() => { const L = all[Math.min(1, all.length - 1)], m = [0, 1, 2].map((k) => { let v = 0; for (const i of followed) v += all[0].P[k][i]; return v / followed.length; }), a = new Map(), cell = 1 / 400; for (let i = 0; i < L.n; i += 1) { const d = [L.P[0][i] - m[0], L.P[1][i] - m[1], L.P[2][i] - m[2]]; if (Math.hypot(...d) > 0.03) continue; const k = d.map((v) => Math.round(v / cell)).join(); const t = a.get(k) ?? [0, 0, 0, 0]; t[0] += 1; for (let q = 0; q < 3; q += 1) t[q + 1] += L.P[q][i]; a.set(k, t); } let best = [0]; for (const t of a.values()) if (t[0] > best[0]) best = t; return best.slice(1).map((v) => v / best[0]); })();
say(`the knot stands at ${c.map((v) => v.toFixed(4)).join(' ')}`);
const inside = (j, i) => { if (j + 1 >= all.length) return false; const q = Q(all[j], i), s = SIDES[j] / 2; return Math.abs(B.near(q[0] - place[0], 1)) < s && Math.abs(B.near(q[1] - place[1], 0.5)) < s && Math.abs(B.near(q[2] - place[2], 0.5)) < s; };
function lay(name, wide, half, [ax, ay, az], w) {
  const h = Math.round((w * 9) / 16);
  const mass = new Float32Array(w * h), heat = new Float32Array(w * h), lit = new Float32Array(w * h), s = w / wide, high = (wide * h) / w;
  all.forEach((L, j) => {
    const [X, Y] = L.dim, e = [1, X, X * Y], U = L.P[ax], V = L.P[ay], D = L.P[az], share = (L.cell ** 3 * s * s) / (2 * half);
    for (let i = 0; i < L.n; i += 1) {
      const u0 = U[i] - c[ax], v0 = V[i] - c[ay], d0 = D[i] - c[az]; if (Math.abs(d0) > half * 1.6 || Math.abs(u0) > wide * 0.54 || Math.abs(v0) > high * 0.56) continue; const x = i % X, y = ((i / X) | 0) % Y; if (x === X - 1 || y === Y - 1 || i + e[2] >= L.n || inside(j, i)) continue;
      const g = e.map((k) => [U[i + k] - U[i], V[i + k] - V[i], D[i + k] - D[i]]), big = Math.max(...g.map((p) => Math.abs(p[0]) + Math.abs(p[1]))) * s, m = Math.min(j === all.length - 1 ? 7 : 9, Math.max(L.cell * s < 0.7 ? 1 : 2, Math.ceil(big * 0.8))), part = share / m ** 3; if (Math.max(...g.map((p) => Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[2]))) > 0.2) continue;
      for (let r = 0; r < m ** 3; r += 1) { const a = ((r % m) + 0.5) / m, b = ((((r / m) | 0) % m) + 0.5) / m, t = (((r / m / m) | 0) + 0.5) / m, d = d0 + a * g[0][2] + b * g[1][2] + t * g[2][2]; if (Math.abs(d) > half) continue; const px = Math.floor((u0 + a * g[0][0] + b * g[1][0] + t * g[2][0]) * s + w / 2), py = Math.floor((v0 + a * g[0][1] + b * g[1][1] + t * g[2][1]) * s + h / 2); if (px < 0 || py < 0 || px >= w || py >= h) continue; const k = py * w + px, p = part * (1 - Math.abs(d / half) ** 3); mass[k] += p; heat[k] += p * L.hot[i]; }
    }
  });
  for (let i = 0; i < mass.length; i += 1) if (mass[i] > 0) heat[i] /= mass[i];
  const b = Buffer.alloc(8 + w * h * 8); b.writeUInt32LE(w, 0); b.writeUInt32LE(h, 4); [mass, heat, lit, lit].forEach((a, z) => { for (let i = 0; i < a.length; i += 1) b.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); });
  fs.writeFileSync(path.join(out, `${name}.map.gz`), zlib.gzipSync(b, { level: 6 }));
}
const views = opt('wide', '0.2,0.05').split(',').map(Number); for (const wide of views) for (const [side, axes] of [['front', [0, 1, 2]], ['top', [0, 2, 1]], ['side', [2, 1, 0]]]) for (const [kind, half] of [['thin', Math.min(1 / 32, wide / 5)], ['deep', Math.min(0.12, wide / 1.6)]]) if (opt('kinds', 'front-thin,front-deep,side-thin,side-deep,top-thin').includes(`${side}-${kind}`)) { lay(`w${String(wide).replace('.', '_')}-${side}-${kind}`, wide, half, axes, wide < 0.1 ? w / 2 : w); say(`laid ${wide} ${side} ${kind}`); }
say('laid');
