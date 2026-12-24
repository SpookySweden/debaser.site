/*
 * ONE ROPE OF THE WEB IN 3D, that can be turned: the fall's fourth picture (`fall.cjs`, `nested.cjs`) with depth. Real gravity in the site's own block, finer and finer about one rope.
 *   node --max-old-space-size=13000 Temp/WHOLE/rope.cjs <out folder> [--fine 4096] [--wide 0.045] [--turns 0,30] [--minutes 27] [--meshes 0.075,0.03] [--steps 26] [--off 0.045 (how far from the knot)]
 * First a coarse fall, to find a rope and which matter ends up in the picture. Then all over again: only THAT matter is split into finer dots, with ripples too fine for the others, and the finest meshes go along with it.
 * Out: maps for `rope-paint.cjs`, and the galaxies, each with its speed.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), B = require('./fabric.cjs'), { lib, random } = require('../THE-VIEW/load.cjs'), BF = lib('cyclical/block-fields.ts'), { R, C } = B;
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n0 = Number(opt('n', 456)), f = Number(opt('minute', 27)) / 60, SIDE = Number(opt('side', 0.28)), FINE = Number(opt('fine', 4096)), WIDE = Number(opt('wide', 0.045)), M = Number(opt('dots', 256)), NX = Number(opt('base', 256)), gain = Number(opt('gain', 0.2)), early = Number(opt('early', 0.4)), more = Number(opt('more', 1.8)), stick = Number(opt('stick', 4)), steps = Number(opt('steps', 28)), w = Number(opt('w', 1152)), h = Math.round((w * 9) / 16), TAU = 2 * Math.PI, CALM = 0.02;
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

const GR = Number(opt('grid', 256)), t1 = (n) => ((Date.now() - n) / 1000).toFixed(1), clamp = (v) => Math.max(0, Math.min(1, v));
/* ---- the meshes on which the pull is worked out: the block's, one about the cube, and finer ones about what one looks at; each gives the part of the pull between its own reach and the coarser one's */
const mesh = (dim, cell, round) => ({ dim, cell, round, n: dim[0] * dim[1] * dim[2], K: dim.map((m) => Float64Array.from({ length: m }, (_, i) => (TAU * (i < m / 2 ? i : i - m)) / (m * cell))), at: [0.5, 0.25, 0] });
/** Dots of one kind: `vol`: how much of the even universe each stands for; `skip`: a finer kind stands in its place. */
const kind = (L, skip) => ({ P: L.P, V: L.V, hot: L.hot, n: L.n, vol: L.cell ** 3, skip });
const spent = { lay: 0, waves: 0, pull: 0 };
function step(kinds, meshes, g, to, follow) {
  const mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid, over = Math.log(to / g), cools = Math.exp(-0.5 * over), drift = (d) => { for (const k of kinds) for (let q = 0; q < 3; q += 1) { const p = k.P[q], v = k.V[q]; for (let i = 0; i < k.n; i += 1) p[i] += d * v[i]; } };
  drift(mid - g); { const c = follow(); for (const m of meshes.slice(1)) m.at = c; }
  const force = kinds.map((k) => [0, 1, 2].map(() => new Float32Array(k.n)));
  meshes.forEach((m, j) => {
    let t = Date.now(); const re = new Float64Array(m.n), im = new Float64Array(m.n), M3 = stick > 0 ? [0, 1, 2].map(() => new Float32Array(m.n)) : null, own = m.cell ** 3;
    for (const k of kinds) { const e = k.vol / own, [a, b, c] = k.P, [x, y, z] = k.V; for (let i = 0; i < k.n; i += 1) { if (k.skip && k.skip[i]) continue; if (!about(m, a[i], b[i], c[i])) continue; for (let q = 0; q < 8; q += 1) { const s = at8[q], u = e * wt[q]; re[s] += u; if (M3) { M3[0][s] += u * x[i]; M3[1][s] += u * y[i]; M3[2][s] += u * z[i]; } } } }
    const lies = Float32Array.from(re); spent.lay += Date.now() - t; t = Date.now(); BF.fft3(re, im, ...m.dim, false);
    const lo = j > 0 ? (1.3 * meshes[j - 1].cell) ** 2 / 2 : 0, hi = (1.3 * m.cell) ** 2 / 2, last = j === meshes.length - 1, G = pull(m, re, im, (k2) => (last ? 1 : Math.exp(-k2 * hi)) - (j > 0 ? Math.exp(-k2 * lo) : 0)); spent.waves += Date.now() - t; t = Date.now();
    kinds.forEach((k, n) => { const [a, b, c] = k.P, [x, y, z] = k.V, [fx, fy, fz] = force[n]; for (let i = 0; i < k.n; i += 1) { if (!about(m, a[i], b[i], c[i])) continue; fx[i] += read8(G[0]); fy[i] += read8(G[1]); fz[i] += read8(G[2]);
      // What meets slows to its neighbours' common speed, at each mesh's own fineness: so a strand is thin at every width.
      if (M3) { const s = read8(lies); if (s < 1.8) continue; const holds = Math.exp(-stick * over * Math.min(1, (s - 1.8) / 4)), X = read8(M3[0]) / s, Y = read8(M3[1]) / s, Z = read8(M3[2]) / s, p = x[i] - X, q = y[i] - Y, r = z[i] - Z; x[i] = X + p * holds; y[i] = Y + q * holds; z[i] = Z + r * holds; k.hot[i] += (p * p + q * q + r * r) * (1 - holds * holds); } } }); spent.pull += Date.now() - t;
  });
  kinds.forEach((k, n) => { for (let q = 0; q < 3; q += 1) { const v = k.V[q], f3 = force[n][q]; for (let i = 0; i < k.n; i += 1) v[i] = v[i] * keep + by * f3[i]; } for (let i = 0; i < k.n; i += 1) k.hot[i] *= cools; }); drift(to - mid);
}
const place0 = opt('place', '0.406:0.331:-0.008').split(':').map(Number);
const grow = (many) => Array.from({ length: many + 1 }, (_, s) => first * (top / first) ** (s / many));
const Q = (L, i) => { const [X, Y, Z] = L.dim; return [L.q0[0] + ((i % X) + 0.5 - X / 2) * L.cell, L.q0[1] + ((((i / X) | 0) % Y) + 0.5 - Y / 2) * L.cell, L.q0[2] + (((i / X / Y) | 0) + 0.5 - Z / 2) * L.cell]; };
const base = () => { const A = lattice([NX, NX / 2, NX / 2], 1 / NX, [0.5, 0.25, 0], true); setOut(A, [], 7); const C1 = lattice([M, M, M], SIDE / M, place0, false); setOut(C1, [A], 9); for (let i = 0; i < A.n; i += 1) { const q = Q(A, i); [1, 0.5, 0.5].forEach((s, k) => { A.P[k][i] -= s * Math.round((q[k] - place0[k]) / s); }); } return [A, C1]; };
const inCube = (A) => { const s = new Uint8Array(A.n), h0 = SIDE / 2; for (let i = 0; i < A.n; i += 1) { const q = Q(A, i); if (Math.abs(B.near(q[0] - place0[0], 1)) < h0 && Math.abs(B.near(q[1] - place0[1], 0.5)) < h0 && Math.abs(B.near(q[2] - place0[2], 0.5)) < h0) s[i] = 1; } return s; };
const meanOf = (K, list) => () => [0, 1, 2].map((k) => { let s = 0; for (const i of list) s += K.P[k][i]; return s / list.length; });
/* ---- first, coarse: where is a rope, and which matter ends up in the picture? */
let [A, C1] = base(), t = Date.now(); const early0 = []; for (let i = 0; i < C1.n; i += 1) if (Math.hypot(...Q(C1, i).map((v, k) => v - place0[k])) < 0.03) early0.push(i);
{ const m = [mesh([NX, NX / 2, NX / 2], 1 / NX, true), mesh([GR, GR, GR], Number(opt('mesh1', 0.3)) / GR, false)], g = grow(Number(opt('first-steps', 20))), kinds = [kind(A, inCube(A)), kind(C1)]; for (let s = 1; s < g.length; s += 1) step(kinds, m, g[s - 1], g[s], meanOf(C1, early0)); } say(`the coarse fall: ${t1(t)} s`);
const thickest = (c, r, cell, ring) => { const a = new Map(); for (let i = 0; i < C1.n; i += 1) { const d = [0, 1, 2].map((k) => C1.P[k][i] - c[k]), l = Math.hypot(...d); if (l > r + (ring ?? 0) || (ring !== undefined && l < r - ring)) continue; const k = d.map((v) => Math.round(v / cell)).join(), v = a.get(k) ?? [0, 0, 0, 0]; v[0] += 1; for (let q = 0; q < 3; q += 1) v[q + 1] += C1.P[q][i]; a.set(k, v); } let best = [0]; for (const v of a.values()) if (v[0] > best[0]) best = v; return best.slice(1).map((v) => v / best[0]); };
const knot = thickest(meanOf(C1, early0)(), 0.04, 1 / 400), off = Number(opt('off', 0.045)), spot = opt('spot', '') ? opt('spot', '').split(':').map(Number) : thickest(knot, off, 1 / 200, 0.006); say(`the knot ${knot.map((v) => v.toFixed(4)).join(' ')}; the rope is looked at ${off} from it, at ${spot.map((v) => v.toFixed(4)).join(' ')}`);
const HIGH = (WIDE * 9) / 16, DEEP = Number(opt('deep', 0.6)) * WIDE, norm = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The rope lies across the picture, rising a little; one looks at it from where it is widest.
const alongRope = norm(knot.map((v, k) => v - spot[k])), any = Math.abs(alongRope[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0], e1 = norm(cross(alongRope, any)), e2 = cross(alongRope, e1); let best = [0, 0]; for (let q = 0; q < 12; q += 1) { const a = (q * Math.PI) / 12, d = e1.map((v, k) => v * Math.cos(a) + e2[k] * Math.sin(a)); let s = 0, m = 0; for (let i = 0; i < C1.n; i += 5) { const p = [0, 1, 2].map((k) => C1.P[k][i] - spot[k]); if (Math.hypot(...p) > WIDE * 0.45) continue; s += dot(p, d) ** 2; m += 1; } if (s / m > best[0]) best = [s / m, a]; }
const lift = (Number(opt('lift', 18)) * Math.PI) / 180, upR = e1.map((v, k) => v * Math.cos(best[1]) + e2[k] * Math.sin(best[1])), RIGHT = norm(alongRope.map((v, k) => v * Math.cos(lift) - upR[k] * Math.sin(lift))), UP = norm(upR.map((v, k) => v * Math.cos(lift) + alongRope[k] * Math.sin(lift))), AWAY = cross(RIGHT, UP);
/* ---- the matter of the picture (a ball about the spot, so that one can turn), split finer: bricks of 16 dots a side, with one row more so that each brick is whole cloth */
const R1 = Number(opt('ball', 0.56)) * WIDE, BR = 16, bricks = new Map(), per = 1 / C1.cell / 1, bs = BR / FINE; void per;
for (let i = 0; i < C1.n; i += 1) { if (Math.hypot(C1.P[0][i] - spot[0], C1.P[1][i] - spot[1], C1.P[2][i] - spot[2]) > R1) continue; const q = Q(C1, i), lo = q.map((v) => Math.floor((v - C1.cell / 2) / bs)), hi = q.map((v) => Math.floor((v + C1.cell / 2) / bs)); for (let z = lo[2]; z <= hi[2]; z += 1) for (let y = lo[1]; y <= hi[1]; y += 1) for (let x = lo[0]; x <= hi[0]; x += 1) bricks.set(`${x},${y},${z}`, [x, y, z]); }
const list = [...bricks.values()], S = BR + 1, S3 = S ** 3, share = (list.length * bs ** 3); say(`${list.length} bricks, ${((list.length * BR ** 3) / 1e6).toFixed(1)} million dots at ${FINE} to a map width: ${((100 * share) / SIDE ** 3).toFixed(1)} in 100 of the cube's matter, ${(share / ((4 / 3) * Math.PI * R1 ** 3)).toFixed(0)} times the even lies in the ball`);
const follows = []; for (let i = 0; i < C1.n; i += 1) if (Math.hypot(C1.P[0][i] - spot[0], C1.P[1][i] - spot[1], C1.P[2][i] - spot[2]) < 0.004) follows.push(i);
/* ---- once more from the start, all together */
[A, C1] = base(); const F1 = { n: list.length * S3, P: null, V: null, hot: null, skip: null }; F1.P = [0, 1, 2].map(() => new Float32Array(F1.n)); F1.V = [0, 1, 2].map(() => new Float32Array(F1.n)); F1.hot = new Float32Array(F1.n); F1.skip = new Uint8Array(F1.n); F1.vol = 1 / FINE ** 3;
{ // The finest ripples: a small tile laid over and over, holding only waves too short for the cube.
  const T = lattice([256, 256, 256], 1 / FINE, [0, 0, 0], true), re = new Float64Array(T.n), im = new Float64Array(T.n), rr = random(R.hash(R.CYCLICAL_SEED, 43, n0, 11)), vol = T.n * T.cell ** 3, over = Math.PI / C1.cell; T.P = T.V = T.hot = null; for (let i = 0; i < T.n; i += 1) re[i] = Math.sqrt(-2 * Math.log(Math.max(1e-12, rr()))) * Math.cos(TAU * rr()); BF.fft3(re, im, 256, 256, 256, false);
  for (let z = 0, i = 0; z < 256; z += 1) for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1, i += 1) { const a = Math.abs(T.K[0][x]), b = Math.abs(T.K[1][y]), c = Math.abs(T.K[2][z]), k2 = a * a + b * b + c * c, g = a < over && b < over && c < over ? 0 : Math.sqrt((T.n * strengthOf(Math.sqrt(k2))) / vol); re[i] *= g; im[i] *= g; }
  const own = pull(T, re, im, () => 1), a0 = A.at, c0 = C1.at; A.at = A.q0; C1.at = C1.q0;
  list.forEach(([bx, by, bz], b) => { for (let z = 0; z < S; z += 1) for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { const i = b * S3 + (z * S + y) * S + x, ix = bx * BR + x, iy = by * BR + y, iz = bz * BR + z, q = [(ix + 0.5) / FINE, (iy + 0.5) / FINE, (iz + 0.5) / FINE], p = BF.pushAt(F, q[0], q[1], q[2]), v = [p[0], p[1], p[2]], j = ((iz & 255) * 256 + (iy & 255)) * 256 + (ix & 255); about(A, q[0], q[1], q[2]); for (let k = 0; k < 3; k += 1) v[k] += amp * read8(A.own[k]); if (about(C1, q[0], q[1], q[2])) for (let k = 0; k < 3; k += 1) v[k] += amp * read8(C1.own[k]); for (let k = 0; k < 3; k += 1) { v[k] += amp * own[k][j]; F1.V[k][i] = v[k]; F1.P[k][i] = q[k] + first * v[k]; } if (x === BR || y === BR || z === BR) F1.skip[i] = 1; } }); A.at = a0; C1.at = c0; }
A.own = C1.own = null; const covered = new Uint8Array(C1.n); for (let i = 0; i < C1.n; i += 1) { const q = Q(C1, i); if (bricks.has(q.map((v) => Math.floor(v / bs)).join())) covered[i] = 1; }
const meshes = [mesh([NX, NX / 2, NX / 2], 1 / NX, true), mesh([GR, GR, GR], Number(opt('mesh1', 0.3)) / GR, false), ...opt('meshes', '0.075,0.03').split(',').map((s) => mesh([GR, GR, GR], Number(s) / GR, false))], kinds = [kind(A, inCube(A)), kind(C1, covered), F1], hours = opt('minutes', '27').split(',').map(Number), gs = grow(steps), stops = hours.map((m) => gain * (early + (1 - early) * C.growthAt(m / 60)));
/* ---- laid down, seen from a side; what is near is lighter; and the galaxies, dealt by how much lies there */
const EACH = Number(opt('gap', 8)) / 2000, some = (F1.vol / EACH ** 3);
function lay(name, turn, c) {
  const ca = Math.cos((turn * Math.PI) / 180), sa = Math.sin((turn * Math.PI) / 180), X = RIGHT.map((v, k) => v * ca + AWAY[k] * sa), Z = AWAY.map((v, k) => v * ca - RIGHT[k] * sa), Y = UP, far = 2.2 * WIDE, mass = new Float32Array(w * h), heat = new Float32Array(w * h), depth = new Float32Array(w * h), lit = new Float32Array(w * h), stars = [], seen = (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], d = dot(p, Z), t = ((w / WIDE) * far) / (far + d); return [w / 2 + dot(p, X) * t, h / 2 - dot(p, Y) * t, d, t]; }, s0 = w / WIDE, even = (vol) => (vol * s0 * s0) / (2 * DEEP);
  const cube = (P, hot, js, vol, key) => { const o = js.map((i) => seen(P[0][i], P[1][i], P[2][i])), a = o[0]; if (Math.abs(a[2]) > DEEP * 1.1 || a[0] < -60 || a[1] < -60 || a[0] > w + 60 || a[1] > h + 60) return; let big = 0; for (let q = 1; q < 8; q += 1) big = Math.max(big, Math.abs(o[q][0] - a[0]), Math.abs(o[q][1] - a[1])); const m = Math.min(8, Math.max(1, Math.ceil(big * 0.7))), part = even(vol) / m ** 3;
    for (let r = 0; r < m ** 3; r += 1) { const u = ((r % m) + 0.5) / m, v = ((((r / m) | 0) % m) + 0.5) / m, t = (((r / m / m) | 0) + 0.5) / m; let px = 0, py = 0, d = 0; for (let q = 0; q < 8; q += 1) { const g = (q & 1 ? u : 1 - u) * ((q >> 1) & 1 ? v : 1 - v) * (q >> 2 ? t : 1 - t); px += g * o[q][0]; py += g * o[q][1]; d += g * o[q][2]; } if (Math.abs(d) > DEEP) continue; px |= 0; py |= 0; if (px < 0 || py < 0 || px >= w || py >= h) continue; const k = py * w + px, e = part * (1 - Math.abs(d / DEEP) ** 4) * (1 - 0.55 * (d / DEEP)); mass[k] += e; heat[k] += e * hot[js[0]]; depth[k] += e * (d / DEEP); }
    if (key !== null && (key % 1048576) / 1048576 < some) { const i = js[0]; const p = a; if (Math.abs(p[2]) < DEEP && p[0] >= 0 && p[1] >= 0 && p[0] < w && p[1] < h) { const v3 = [0, 1, 2].map((k) => F1.V[k][i]), t = p[3]; stars.push([+(p[0] / w).toFixed(4), +(p[1] / h).toFixed(4), +(p[2] / DEEP).toFixed(3), ((key * 7919) >>> 0) % 1000 / 1000, +((dot(v3, X) * t) / w).toFixed(4), +((-dot(v3, Y) * t) / h).toFixed(4), i]); } } };
  const e8 = (a, b, c2) => [0, 1, a, a + 1, b, b + 1, b + a, b + a + 1].map((v) => v + c2), corner = [0, 1, S, S + 1, S * S, S * S + 1, S * S + S, S * S + S + 1]; void e8;
  for (let i = 0; i < F1.n; i += 1) if (!F1.skip[i]) cube(F1.P, F1.hot, corner.map((v) => v + i), F1.vol, R.hash(12, i));
  const c1 = [0, 1, M, M + 1, M * M, M * M + 1, M * M + M, M * M + M + 1]; for (let i = 0; i < C1.n - M * M - M - 1; i += 1) if (!covered[i] && i % M < M - 1 && ((i / M) | 0) % M < M - 1) cube(C1.P, C1.hot, c1.map((v) => v + i), C1.cell ** 3, null);
  for (let i = 0; i < mass.length; i += 1) if (mass[i] > 0) { heat[i] /= mass[i]; depth[i] = 1.001 + depth[i] / mass[i]; } const b = Buffer.alloc(8 + w * h * 8); b.writeUInt32LE(w, 0); b.writeUInt32LE(h, 4); [mass, heat, depth, lit].forEach((a, z) => { for (let i = 0; i < a.length; i += 1) b.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (z * a.length + i) * 2); });
  // (How crowded it is about each galaxy: its colour goes by that, old and gold where much lies, young and blue on a lone hair.)
  const lies = new Map(), cell = WIDE / 48, keyOf = (i) => [0, 1, 2].map((k) => Math.floor(F1.P[k][i] / cell)).join(); for (let i = 0; i < F1.n; i += 7) { const k = keyOf(i); lies.set(k, (lies.get(k) ?? 0) + 7); } const evenly = (cell ** 3 / F1.vol) * (S3 / BR ** 3); for (const s of stars) s[6] = +Math.log2(((lies.get(keyOf(s[6])) ?? 0) + 1) / evenly).toFixed(2);
  fs.writeFileSync(path.join(out, `${name}.map.gz`), zlib.gzipSync(b, { level: 6 })); fs.writeFileSync(path.join(out, `${name}.stars.map.gz`), zlib.gzipSync(JSON.stringify(stars))); say(`${name}: ${stars.length} galaxies`);
}
const follow = meanOf(C1, follows); say(`set out: ${kinds.map((k) => (k.n / 1e6).toFixed(1)).join(' + ')} million dots, meshes of ${meshes.map((m) => (1 / m.cell).toFixed(0)).join(', ')} to a map width`); t = Date.now(); let done = 0;
const ends = [...new Set([...gs, ...stops])].sort((a, b) => a - b).filter((v) => v <= Math.max(...stops) + 1e-9); for (let s = 1; s < ends.length; s += 1) { step(kinds, meshes, ends[s - 1], ends[s], follow); done += 1; if (s % 3 === 0) say(`step ${s} of ${ends.length - 1}; so far ${Object.entries(spent).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}`).join(', ')}`); const h1 = stops.indexOf(ends[s]); if (h1 >= 0) { const c = follow(); for (const turn of opt('turns', '0,30').split(',').map(Number)) lay(`rope-${hours[h1]}-t${turn}`, turn, c); } }
say(`the fine fall: ${t1(t)} s for ${done} steps`);
