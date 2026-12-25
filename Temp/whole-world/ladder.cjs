// THE GROUND OF EVERY WORLD, a bench: one land from the ball down to the metre. LAND BY RAIN 3 gives WORLD (133 km a sample), REGION (25) and COUNTRY (6.2);
// here are the three steps under it (780 m, 98 m, 12 m), each eight times finer, each begun from the one before, and the valley's own maker takes the last one's land.
// THE LAW OF FIT: (a) eight by eight of the finer mean what the coarser says; (b) a river handed down keeps its way, its water and a bed that only falls;
// (c) the finer adds only what is narrower than two samples of the coarser.
// What decides a height uses only + - * / and roots (num.cjs' sums), so it is the same on every machine.
const { rnd, clamp, smooth, lerp, noise, curve, line } = require('../valley/num.cjs'), { makeFlow } = require('../valley/make.cjs');
const { rainLand } = require('../paper-fits/rain-land.cjs');
const R = 6.371e6, UP = 6100, DEW = 0.08, DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1], ROOT2 = Math.sqrt(2);
const norm = (q) => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]); return q.map((v) => v / l); };

/** A flat map laid on the ball at `q0`: metres east and north of it, and back. */
function mapAt(q0) {
  const l = Math.hypot(q0[0], q0[2]), e = [q0[2] / l, 0, -q0[0] / l], n = [q0[1] * e[2], q0[2] * e[0] - q0[0] * e[2], -q0[1] * e[0]];
  return { q0, e, n, on: (x, y) => norm(q0.map((c, i) => c + (x / R) * e[i] + (y / R) * n[i])), of: (q) => { const d = q[0] * q0[0] + q[1] * q0[1] + q[2] * q0[2]; return d <= 0.05 ? null : [(R * (q[0] * e[0] + q[1] * e[1] + q[2] * e[2])) / d, (R * (q[0] * n[0] + q[1] * n[1] + q[2] * n[2])) / d]; } };
}

/** The ball's own land as far as the eye reaches from 400 km up: 640 samples of 8 km, and what lies there. */
function base(kind, nth, q0) {
  const W = rainLand(kind, nth), M = mapAt(q0), n = 640, cell = 8000, x0 = (-n / 2) * cell, Z = new Float32Array(n * n), K = new Uint8Array(n * n);
  for (let k = 0; k < n * n; k += 1) { const q = M.on(x0 + (k % n) * cell, x0 + ((k / n) | 0) * cell); Z[k] = W.h(q, 0.0017) * UP; K[k] = Z[k] <= 0 ? 255 : W.kind(q, 0.0017); }
  return { name: 'COUNTRY', W, M, n, cell, x0, y0: x0, Z, K, rivers: null, rain: (x, y) => DEW + W.sky(M.on(x, y))[0] };
}
/** COUNTRY's rivers as lines: from the cells of its kept pieces, each its way down. `least` in square metres of full rain. */
function countryRivers(B, half, least) {
  const { L, land } = B.W, { ball, grid } = L, out = [], lib = require('../paper-fits/rain3/Temp/land-by-rain/lib.cjs');
  for (const [name, p] of land.kept) {
    const w = ball.whereIs(name); if (w.l !== 2) continue;
    const N = ball.KEEPS, E = ball.EDGE, put = (k) => { const q = lib.placeOf(L, name, k % N, (k / N) | 0), m = B.M.of(q); return m === null ? null : [m[0], m[1], p.area[k] * R * R, Math.max(0, p.h[k]) * UP]; };
    for (let j = E; j < N - E; j += 1) for (let i = E; i < N - E; i += 1) {
      const k = j * N + i, d = p.rec[k]; if (d > 7 || p.area[k] * R * R < least || p.h[k] <= 0) continue;
      const a = put(k), b = put((j + grid.DY[d]) * N + i + grid.DX[d]); if (!a || !b || Math.max(Math.abs(a[0]), Math.abs(a[1])) > half) continue;
      out.push([a, b]);
    }
  }
  return out;
}

/** Half the floor a river has worn wide by wandering (the valley maker's own law, without its stone): decided at the level where it is a sample wide, and only taken over by the finer ones. */
const floorOf = (water, x, y) => Math.sqrt(water) * 0.0165 * (1 + 0.4 * noise(x / 2300, y / 2300, 23));
/** A coarser level read at a place. */
const readZ = (P, x, y) => curve(P.Z, P.n, (x - P.x0) / P.cell, (y - P.y0) / P.cell);
/** Lines (a, b pairs) softened and set out a `step` apart, with a bend of their own fixed to the place. */
function bentLines(pairs, step, wide, seed, bend = 0.55) {
  const next = new Map(), into = new Map(), near = step > 1000 ? 40 : 2, key = (p) => `${Math.round(p[0] / near)},${Math.round(p[1] / near)}`; // (The ball's own pieces overlap: the same place is told by two of them a hair apart.)
  for (const [a, b] of pairs) { next.set(key(a), [a, b]); const k = key(b), was = into.get(k); if (!was || was[2] < a[2]) into.set(k, a); }
  const out = [];
  for (const [a] of pairs) {
    if (into.has(key(a))) continue; // (Only where one begins.)
    let P = [a], k = key(a); while (next.has(k)) { const b = next.get(k)[1]; P.push(b); const kb = key(b); const first = into.get(kb); if (first && key(first) !== k) break; k = kb; if (P.length > 5000) break; }
    if (P.length < 2) continue;
    for (let m = P.length - 2; m >= 0; m -= 1) P[m] = [P[m][0], P[m][1], P[m][2], Math.max(P[m][3], P[m + 1][3])];
    const S = P.map((p) => p.slice()); for (let t = 0; t < 3; t += 1) for (let m = 1; m < S.length - 1; m += 1) for (const c of [0, 1, 3]) S[m][c] = (S[m - 1][c] + 2 * S[m][c] + S[m + 1][c]) / 4;
    const Q = [];
    for (let m = 0; m < S.length - 1; m += 1) { const u = S[m], v = S[m + 1], len = Math.hypot(v[0] - u[0], v[1] - u[1]), c = Math.max(1, Math.ceil(len / step)); for (let q = 0; q < c; q += 1) { const t = q / c; Q.push([0, 1, 2, 3].map((d) => lerp(u[d], v[d], t))); } }
    Q.push(S[S.length - 1]);
    // (The bend dies out at both ends, so that rivers still meet.)
    out.push(Q.map((p, m) => { const end = smooth(Math.min(m, Q.length - 1 - m) / (2 * wide / step)); return [p[0] + bend * wide * end * noise(p[0] / (wide * 3), p[1] / (wide * 3), seed + 1), p[1] + bend * wide * end * noise(p[0] / (wide * 3), p[1] / (wide * 3), seed + 2), p[2], p[3]]; }));
  }
  return out;
}

/**
 * ONE STEP FINER over a square: `n` samples of `cell`, its middle at (cx, cy), out of the level `P` and P's rivers. `least`: the basin (square metres of full rain) from which this level names a river of its own.
 */
function finer(P, { name, n, cell, cx, cy, seed, times = 14, least }) {
  const t0 = performance.now(), x0 = cx - (n / 2) * cell, y0 = cy - (n / 2) * cell, N = n * n, h = new Float32Array(N), from = new Float32Array(N), rain = P.rain(cx, cy);
  for (let k = 0; k < N; k += 1) from[k] = readZ(P, x0 + (k % n) * cell, y0 + ((k / n) | 0) * cell);
  // (c) What is narrower than two of the coarser's samples: as rough as the land there is steep.
  const c8 = P.cell, edgeOf = (k) => { const i = k % n, j = (k / n) | 0; return Math.min(i, j, n - 1 - i, n - 1 - j); };
  for (let k = 0; k < N; k += 1) {
    const i = k % n, j = (k / n) | 0, x = x0 + i * cell, y = y0 + j * cell; if (from[k] <= 0) { h[k] = from[k]; continue; }
    const a = 4, i0 = clamp(i, a, n - 1 - a), j0 = clamp(j, a, n - 1 - a), q = j0 * n + i0, gx = (from[q + a] - from[q - a]) / (2 * a * cell), gy = (from[q + a * n] - from[q - a * n]) / (2 * a * cell), s = Math.sqrt(gx * gx + gy * gy);
    let v = 0, amp = 1, w = c8 * 1.6; for (let o = 0; o < 5 && w > cell * 2; o += 1) { v += amp * noise(x / w + 7 * o, y / w - 3 * o, seed + 11 + o); amp *= 0.55; w *= 0.47; }
    h[k] = Math.max(0.05, from[k] + (0.008 + 0.34 * Math.min(s, 0.5)) * c8 * v * smooth(from[k] / (0.01 * c8)));
  }
  // (b) The rivers handed down: their beds first.
  const beds = bentLines(P.rivers, cell * 0.7, P.cell, seed + 31), bed = new Float32Array(N).fill(1e9), water = new Float64Array(N), at = (x, y) => { const i = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; };
  for (const Q of beds) for (const p of Q) p[3] = Math.max(0.02, Math.min(p[3], readZ(P, p[0], p[1])));
  for (const Q of beds) for (let m = 1; m < Q.length; m += 1) Q[m][3] = Math.min(Q[m][3], Q[m - 1][3] - 1e-5 * cell);
  const enter = new Map(); // (Where water comes in over the rim, and how much.)
  for (const Q of beds) { let was = -1; for (const p of Q) { const k = at(p[0], p[1]); if (k >= 0 && edgeOf(k) >= 2) { if (p[3] < bed[k]) bed[k] = p[3]; if (was < 0) enter.set(k, Math.max(enter.get(k) ?? 0, p[2])); was = k; } else was = -1; } }
  for (const [k, v] of [...enter]) if (edgeOf(k) > 4) enter.delete(k); // (One that begins inside gathers its own.)
  void water;
  // THE FLOORS: how high at the most the ground stands beside each river: level with it and a little rise as wide as its floor, then sides that begin to climb. What a coarser level has already laid flat is only taken over.
  const floor = new Float32Array(N).fill(1e9), flat = new Uint8Array(N);
  for (const Q of beds) for (let q = 0; q < Q.length; q += 2) { const p = Q[q], w = floorOf(p[2], p[0], p[1]); if (w < cell || w >= P.cell) continue; const r = Math.min(w * 1.25 + 2 * cell, 40 * cell), J = Math.ceil(r / cell), ci = (p[0] - x0) / cell, cj = (p[1] - y0) / cell; for (let j = Math.max(1, Math.floor(cj) - J); j <= Math.min(n - 2, cj + J); j += 1) for (let i = Math.max(1, Math.floor(ci) - J); i <= Math.min(n - 2, ci + J); i += 1) { const d = Math.hypot(i - ci, j - cj) * cell; if (d > r) continue; const z = p[3] + d * 0.012 + (d > w ? (d - w) * 0.55 : 0), k = j * n + i; if (z < floor[k]) floor[k] = z; if (d < w) flat[k] = 1; } }
  const lay = () => { for (let k = 0; k < N; k += 1) if (h[k] > floor[k]) h[k] = floor[k]; for (let k = 0; k < N; k += 1) if (bed[k] < 1e8) { for (let d = 0; d < 8; d += 1) { const q = k + DX[d] + DY[d] * n; if (bed[q] > 1e8 && h[q] < bed[k] + 0.002 * cell && h[q] > 0) h[q] = bed[k] + 0.002 * cell; } } for (let k = 0; k < N; k += 1) if (h[k] > bed[k] || bed[k] < 1e8) h[k] = bed[k]; };
  lay();
  const F = makeFlow(n), area = new Float64Array(N), open = (k) => edgeOf(k) === 0 || h[k] <= 0;
  const flow = () => { F.run(h, open); area.fill(cell * cell * rain); for (const [k, v] of enter) area[k] += v; for (let o = N - 1; o >= 0; o -= 1) { const k = F.order[o], t = F.to[k]; if (t !== k) area[t] += area[k]; } };
  // The coarser's own means, to be held to.
  const c = Math.round(c8 / cell), m = Math.floor(n / c), low = new Float32Array(m * m), gave = new Float32Array(m * m), means = (A, into) => { into.fill(0); for (let j = 0; j < m * c; j += 1) for (let i = 0; i < m * c; i += 1) into[((j / c) | 0) * m + ((i / c) | 0)] += A[j * n + i]; for (let k = 0; k < m * m; k += 1) into[k] /= c * c; };
  means(from, low);
  const holdTo = (share) => { means(h, gave); for (let k = 0; k < m * m; k += 1) gave[k] = (low[k] - gave[k]) * share; for (let k = 0; k < N; k += 1) if (h[k] > 0 && bed[k] > 1e8 && flat[k] === 0) { const d = line(gave, m, (k % n - (c - 1) / 2) / c, (((k / n) | 0) - (c - 1) / 2) / c); h[k] = Math.max(0.05, h[k] + d); } };
  const old = new Float32Array(N), steep = clamp(0.42 + 0.1 * Math.log2(780 / cell) / 3, 0.42, 0.75);
  for (let t = 0; t < times; t += 1) {
    flow();
    for (let o = 0; o < N; o += 1) { const k = F.order[o], to = F.to[k]; if (to === k || h[k] <= 0 || bed[k] < 1e8) continue; const far = (k - to) % n === 0 || Math.abs(k - to) === 1 ? cell : cell * ROOT2, f = (0.1 * Math.sqrt(area[k]) * smooth(area[k] / Math.max(3e4, 3 * cell * cell))) / far; let v = (Math.max(h[k], F.full[k]) + f * Math.max(0, h[to])) / (1 + f); const most = Math.max(0, h[to]) + steep * far; h[k] = Math.max(0.04, v > most ? most : v); }
    old.set(h); for (let j = 1; j < n - 1; j += 1) for (let i = 1; i < n - 1; i += 1) { const k = j * n + i; if (h[k] > 0 && bed[k] > 1e8) h[k] += 0.09 * (Math.max(0, old[k - 1]) + Math.max(0, old[k + 1]) + Math.max(0, old[k - n]) + Math.max(0, old[k + n]) - 4 * old[k]); }
    holdTo(0.8); lay();
  }
  // (At the rim it is the coarser land itself, over ten samples.)
  for (let k = 0; k < N; k += 1) { const e = smooth(edgeOf(k) / 12); if (e < 1 && bed[k] > 1e8) h[k] = lerp(from[k], h[k], e); }
  flow(); for (let k = 0; k < N; k += 1) if (h[k] > 0 && F.full[k] > h[k]) h[k] = F.full[k];
  const X = { name, n, cell, x0, y0, Z: h, area, to: Int32Array.from(F.to), from, low, m, c, rain: P.rain, beds, took: 0, least, rivers: [] };
  for (let k = 0; k < N; k += 1) { const t = X.to[k]; if (t === k || area[k] < least || h[k] <= 0) continue; const p = (q) => [x0 + (q % n) * cell, y0 + ((q / n) | 0) * cell, area[q], Math.max(0, h[q])]; X.rivers.push([p(k), p(t)]); }
  X.took = Math.round(performance.now() - t0);
  return X;
}
const covers = (X, x, y, past = 0) => x > X.x0 + past && y > X.y0 + past && x < X.x0 + (X.n - 1) * X.cell - past && y < X.y0 + (X.n - 1) * X.cell - past;

/** How well the finer fits the coarser, in numbers. */
function fit(P, X) {
  const { n, m, c, Z, low } = X, rnd1 = (v, d = 1e3) => Math.round(v * d) / d; let [s, many, worst, sum] = [0, 0, 0, 0]; const all = [];
  for (let b = 2; b < m - 2; b += 1) for (let a = 2; a < m - 2; a += 1) { let v = 0; for (let j = 0; j < c; j += 1) for (let i = 0; i < c; i += 1) v += Z[(b * c + j) * n + a * c + i]; v = v / (c * c) - low[b * m + a]; if (low[b * m + a] <= 0) continue; s += v * v; sum += v; many += 1; all.push(Math.abs(v)); }
  all.sort((p, q) => p - q); worst = all[Math.floor(all.length * 0.99)];
  let mean = 0; { let t = 0, u = 0; for (const v of low) { t += v; u += v * v; } mean = Math.sqrt(Math.max(0, u / low.length - (t / low.length) ** 2)); }
  // Rivers: every step of a bed handed down, how far to the nearest water of the finer with at least half its water; and whether the bed only falls.
  const off = []; let [lost, uphill, steps, great, greatLost] = [0, 0, 0, 0, 0];
  for (const Q of X.beds) for (let q = Math.ceil((3 * c) / 0.7); q < Q.length; q += 3) { const p = Q[q], big = p[2] > 160 * (c * X.cell) ** 2; if (!covers(X, p[0], p[1], 14 * X.cell)) continue; steps += 1; if (big) great += 1; const i0 = Math.round((p[0] - X.x0) / X.cell), j0 = Math.round((p[1] - X.y0) / X.cell); let best = 99; for (let b = -8; b <= 8; b += 1) for (let a = -8; a <= 8; a += 1) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= n || j >= n) continue; if (X.area[j * n + i] >= p[2] * 0.5) best = Math.min(best, Math.hypot(a, b)); } if (best > 8) { lost += 1; if (big) greatLost += 1; } else off.push(best); }
  for (const [a, b] of X.rivers) if (b[3] > a[3] + 1e-6) uphill += 1;
  off.sort((p, q) => p - q); let g = 0, g1 = 0; const sl = []; for (let j = 2; j < n - 2; j += 3) for (let i = 2; i < n - 2; i += 3) { const k = j * n + i; if (Z[k] <= 0) continue; const gx = (Z[k + 1] - Z[k - 1]) / (2 * X.cell), gy = (Z[k + n] - Z[k - n]) / (2 * X.cell), l = Math.sqrt(gx * gx + gy * gy); sl.push(l); g += l * l; g1 += 1; }
  sl.sort((p, q) => p - q);
  return { level: X.name, sample_m: X.cell, across_km: rnd1((n * X.cell) / 1000, 10), took_ms: X.took, heights: { off_m: rnd1(Math.sqrt(s / many)), one_in_100_m: rnd1(worst), shift_m: rnd1(sum / many), of_the_lands_own_spread: rnd1(Math.sqrt(s / many) / Math.max(1e-6, mean), 1e4) }, rivers: { handed_down_places: steps, lost, of_the_great: great, great_lost: greatLost, off_in_coarse_samples: { middle: rnd1((off[off.length >> 1] ?? 0) / c), one_in_100: rnd1((off[Math.floor(off.length * 0.99)] ?? 0) / c) }, uphill, own: X.rivers.length }, slope: { rms: rnd1(Math.sqrt(g / Math.max(1, g1))), one_in_20: rnd1(sl[Math.floor(sl.length * 0.95)] ?? 0) } };
}
/** Rivers as lines for the eye: softened, no bend added. */
const linesOf = (pairs, step) => bentLines(pairs, step, step * 4, 0, 0);
module.exports = { floorOf, linesOf, R, UP, base, countryRivers, finer, fit, readZ, covers, mapAt, norm, rnd };
