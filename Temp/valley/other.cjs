// OTHER WORLDS: the causes today's valley does not know. Both makers (make.cjs in plain words, quick/make.cjs) call these very functions, so they are written once. Everything is moved as matter in the same columns:
// R the rock's top, G the gravel's on it, S the sand's, Z the ground itself. `stuff` says what the top layer (Z over S) is made of where it isn't soil: 1 and 2 are the world's own two (land.cjs `STUFF`).
//   trough(...)  ice has carved the wide land's valleys      after(L, W)  everything that came over the finished valley      struck(seed, W)  a whole land made by nothing but what fell on it
const { sq, rnd, hash, clamp, smooth, lerp, noise, many, line, curve } = require('./num.cjs'), { root3 } = require('./worlds.cjs');
/** The long sums of the wind and the lava (quick/sums.c), with room of their own. */
function long(bytes) { const X = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(require('./quick/sums.wasm.cjs')), (c) => c.charCodeAt(0))), {}).exports, at0 = X.mark(); X.room(bytes); X.back(at0); return { X, row: (T, count) => { const at = X.room(count * T.BYTES_PER_ELEMENT), a = new T(X.memory.buffer, at, count); a.fill(0); return { at, a }; } }; }
const FINE = 2560, WIDE = 1024, WD = 12, HALF = FINE / 2, F2 = FINE * FINE;
const mem = (type, count) => { const Mem = typeof SharedArrayBuffer !== 'undefined' && (typeof self === 'undefined' || self.crossOriginIsolated) ? SharedArrayBuffer : ArrayBuffer; return new type(new Mem(count * type.BYTES_PER_ELEMENT)); };
const near8 = [1, FINE + 1, FINE, FINE - 1, -1, -FINE - 1, -FINE, -FINE + 1]; void near8;

// ---- ICE.
/** How thick it once lay in a valley, by the land that fed it. */
const thickOf = (area, W) => Math.min(260, Math.sqrt(area) * 0.036 * (W.bears / 5.56));
/** Where it lay it has rubbed the valley to a trough: a broad floor, sides that steepen to where its top once was, and a shoulder there. Lines: x, y, how much land drains there, the river's height. */
function trough(H, n, c, x0, y0, lines, W) {
  for (const P of lines) for (const p of P) {
    const thick = thickOf(p[2], W), wide = thick * 1.25, R = Math.ceil(wide / c), ci = (p[0] - x0) / c, cj = (p[1] - y0) / c; if (thick < 40) continue;
    for (let j = Math.max(0, Math.floor(cj) - R); j <= Math.min(n - 1, cj + R); j += 1) for (let i = Math.max(0, Math.floor(ci) - R); i <= Math.min(n - 1, ci + R); i += 1) {
      const t = Math.sqrt(sq((i - ci) * c) + sq((j - cj) * c)) / wide; if (t >= 1) continue; const z = p[3] - 4 + thick * t * t * (0.22 + 0.78 * t * t), k = j * n + i; if (z < H[k]) H[k] = z;
    }
  }
}
/** How far along a line (from its upper end) and how far beside it every place of a net lies: `P` a metre a step. */
function beside(P, n, c, x0, most) {
  const S = new Float32Array(n * n).fill(-1), D = new Float32Array(n * n).fill(1e9), R = Math.ceil(most / c), step = 6;
  for (let q = 0; q < P.length; q += step) { const p = P[q], a = P[Math.max(0, q - 9)], b = P[Math.min(P.length - 1, q + 9)], l = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, tx = (b.x - a.x) / l, ty = (b.y - a.y) / l, ci = Math.round((p.x - x0) / c), cj = Math.round((p.y - x0) / c);
    for (let j = Math.max(0, cj - R); j <= Math.min(n - 1, cj + R); j += 1) for (let i = Math.max(0, ci - R); i <= Math.min(n - 1, ci + R); i += 1) { const dx = x0 + i * c - p.x, dy = x0 + j * c - p.y, d = dx * dx + dy * dy, k = j * n + i; if (d >= D[k] * D[k]) continue; D[k] = Math.sqrt(d); S[k] = q + dx * tx + dy * ty; } }
  return { S, D };
}
/** The river's line laid even: what a glacier or a belt of many rivers follows. */
function middle(P, times) { let Q = P.map((p) => [p.x, p.y, p.ws]); const step = 12, C = []; for (let q = 0; q < Q.length; q += step) C.push(Q[q]); C.push(Q[Q.length - 1]); for (let t = 0; t < times; t += 1) { const A = C.map((p) => p.slice()); for (let q = 1; q < C.length - 1; q += 1) for (let k = 0; k < 3; k += 1) C[q][k] = (A[q - 1][k] + 2 * A[q][k] + A[q + 1][k]) / 4; }
  const out = [], put = (a, b, t) => out.push({ x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), ws: lerp(a[2], b[2], t) }); for (let q = 1; q < C.length; q += 1) { const a = C[q - 1], b = C[q], l = Math.max(1, Math.round(Math.sqrt(sq(b[0] - a[0]) + sq(b[1] - a[1])))); for (let m = 0; m < l; m += 1) put(a, b, m / l); } return out; }
/** THE GLACIER that is left of it: its foot lies half way down the valley, and from there it grows thicker up the valley as far as its own weight lets it. */
function glacier(L, W) {
  const { R, G, S, Z, worn, wet, snow, stuff, seed } = L, M = middle(L.path, 500), n = 640, c = 4, net = beside(M, n, c, -HALF, 520), foot = M.length * 0.52, most = Math.min(150, W.bears * 17);
  void R; void wet;
  // (Its top over the bed: thickness squared grows by twice what it bears, with every metre up from its foot.)
  const thickAt = (u) => (u <= 0 ? 0 : Math.min(most, Math.sqrt(2 * W.bears * u))), bedAt = (s) => M[clamp(Math.round(s), 0, M.length - 1)].ws, top = new Float32Array(n * n), up = new Float32Array(n * n);
  for (let k = 0; k < n * n; k += 1) { const s = net.S[k], d = net.D[k], u = foot - s - d * d / 210 + 26 * noise((k % n) / 14, ((k / n) | 0) / 14, seed + 801); up[k] = s < 0 && d > 500 ? -1 : u; const H = thickAt(u); top[k] = H <= 0 || d > 500 ? -1e4 : bedAt(s) + H * (1 - 0.10 * sq(d / 200)); }
  for (let t = 0; t < 14; t += 1) for (const A of [top, up]) { const B = A.slice(); for (let k = n + 1; k < n * n - n - 1; k += 1) { if (top[k] < -9e3) continue; let [v, w] = [B[k] * 2, 2]; for (const o of [1, -1, n, -n]) if (top[k + o] > -9e3) { v += B[k + o]; w += 1; } A[k] = v / w; } }
  const GU = (() => { const a = M[clamp(Math.round(foot) - 60, 0, M.length - 1)], b = M[clamp(Math.round(foot) + 60, 0, M.length - 1)], l = Math.sqrt(sq(a.x - b.x) + sq(a.y - b.y)) || 1; return [(a.x - b.x) / l, (a.y - b.y) / l]; })(); // (which way is up the ice, at its foot)
  const deep = 22 / W.weight; // (A crack goes down as far as the ice can still pull itself apart against its weight.)
  for (let j = 1; j < FINE - 1; j += 1) for (let i = 1; i < FINE - 1; i += 1) {
    const k = j * FINE + i, u0 = i / c, v0 = j / c, a = Math.min(n - 2, u0 | 0), b = Math.min(n - 2, v0 | 0), q = b * n + a; const nearFoot = up[q] > -50 && up[q] < 60; if (!nearFoot && top[q] < -9e3 && top[q + 1] < -9e3 && top[q + n] < -9e3 && top[q + n + 1] < -9e3) continue;
    const u = line(up, n, u0, v0), z0 = Z[k], x = i - HALF, y = j - HALF; let t = 0, w = 0; for (const [o, m] of [[0, (1 - u0 + a) * (1 - v0 + b)], [1, (u0 - a) * (1 - v0 + b)], [n, (1 - u0 + a) * (v0 - b)], [n + 1, (u0 - a) * (v0 - b)]]) if (top[q + o] > -9e3) { t += top[q + o] * m; w += m; } if (w < 0.02) { if (!nearFoot) continue; t = z0; } else t /= w; const room = t - z0; if (u < 40) t = Math.min(t, z0 + thickAt(u)); let H = t - z0, slab = 0;
    // (ICE BREAKS, and does not hang: by its foot it stands in blocks between its cracks. A block goes as one: it stands, or has gone; those that stand lean, each its own way; some that went lie before it still, and melt nowhere, for it is far too cold.)
    if (u < 95 && u > -44) { const B = 10.5, gx = x / B, gy = y / B, fi = Math.floor(gx), fj = Math.floor(gy); let [d1, d2, ci, cj, ox, oy] = [9, 9, 0, 0, 0, 0]; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const px = fi + a + 0.15 + 0.7 * rnd(fi + a, fj + b, seed + 816), py = fj + b + 0.15 + 0.7 * rnd(fi + a, fj + b, seed + 817), dx = gx - px, dy = gy - py, e = Math.max(Math.abs(dx) + 0.3 * Math.abs(dy), Math.abs(dy) + 0.3 * Math.abs(dx)); if (e < d1) { d2 = d1; d1 = e; ci = fi + a; cj = fj + b; ox = dx; oy = dy; } else if (e < d2) d2 = e; }
      const mid = u - (ox * GU[0] + oy * GU[1]) * B, r1 = rnd(ci, cj, seed + 818), lean = ((rnd(ci, cj, seed + 819) - 0.5) * ox + (rnd(ci, cj, seed + 820) - 0.5) * oy) * 9 * smooth((70 - mid) / 60), gap = d2 - d1;
      if (mid < 5 + 6 * r1) { if (mid < -36 || r1 > 0.34 + mid / 160 || z0 > bedAt(foot) + 8) continue; const half = 0.16 + 0.24 * rnd(ci, cj, seed + 815), e = Math.max(Math.abs(ox) + 0.3 * Math.abs(oy), Math.abs(oy) + 0.3 * Math.abs(ox)); if (e > half) continue; H = 1.2 + 9 * half * (0.6 + 0.7 * r1) + lean * 0.5; slab = 1; } else { const w2 = smooth((95 - u) / 40); if (room < 2) continue; H = Math.min(room + 2 + 3 * r1, lerp(H, thickAt(mid) + (r1 - 0.5) * 5 + lean, w2)); if (gap < 0.11 * w2) H -= Math.min(H * 0.55, 14) * (1 - gap / 0.11 / Math.max(0.2, w2)); slab = 1; } }
    if (H < 0.3) continue;
    // CRACKS across the way it flows, where it is stretched: over its foot, and in some reaches of it; bent, for its middle goes faster than its sides.
    const d = net.D[Math.min(n * n - 1, Math.round(v0) * n + Math.round(u0))], pull = smooth((noise(x / 170, y / 170, seed + 802) + 0.25 + 0.9 * smooth((260 - u) / 200)) / 0.4), way = (u - d * d / 260) / 26 + 0.7 * noise(x / 31, y / 31, seed + 803) + 0.12 * noise(x / 6, y / 6, seed + 804), m = Math.floor(way), f = (way - m) * 26, open = pull * (1.2 + 4.6 * rnd(m, Math.floor(d / 55 + 0.4 * noise(x / 40, y / 40, seed + 806)), seed + 805));
    let ice = H + 0.5 * many(x / 14, y / 14, seed + 807, 3) * smooth(H / 4); if (!(slab && u < 60) && open > 1.6 && f < open) { const e = 1 - Math.abs(2 * f / open - 1); ice -= Math.min(H * 0.45, deep, open * 4) * Math.min(1, e * 1.5); }
    // (What falls from the faces lies on its edges; where two streams of ice have met, their edges' stones go on as one dark line.)
    const edge = clamp(1 - H / 16), line_ = clamp(1 - Math.abs(d - 58 - 9 * noise(u / 120, 3.5, seed + 808)) / 9) * (x * M[0].y - y * M[0].x > 0 ? 1 : 0), dirt = Math.max(edge, line_) + 0.55 * noise(x / 5, y / 5, seed + 809) + 0.3 * noise(x / 1.9, y / 1.9, seed + 810) - (slab ? 0.6 : 0);
    S[k] = G[k] = Math.max(G[k], R[k]); S[k] = Math.max(S[k], z0); G[k] = S[k]; Z[k] = z0 + Math.max(0.2, ice); worn[k] = 0; stuff[k] = dirt > 0.62 ? 2 : 1;
    if (stuff[k] === 2) Z[k] += 0.5 * smooth((dirt - 0.62) / 0.3);
    snow[k] = Math.round(100 * clamp(0.25 + 0.75 * noise(x / 46, y / 46, seed + 811) + 0.3 * noise(x / 13, y / 13, seed + 812) + (u - 500) / 900 - open * 0.1 - (stuff[k] === 2 ? 0.6 : 0), 0, 1.2));
  }
  // ITS OLDER FEET: each time it stood still it left a wall of all it carried, of every size, unsorted; the water it gave broke through.
  const wall = [], T = net, stream = beside(L.path, n, c, -HALF, 44); for (let j = 2; j < FINE - 2; j += 1) for (let i = 2; i < FINE - 2; i += 1) {
    const k = j * FINE + i; if (stuff[k]) continue; const q = Math.min(n - 1, Math.round(j / c)) * n + Math.min(n - 1, Math.round(i / c)); if (T.D[q] > 420 || T.S[q] < 0) continue; const x = i - HALF, y = j - HALF, s = line(T.S, n, i / c, j / c), d = line(T.D, n, i / c, j / c); if (d > 400) continue;
    let add = 0; for (const [far, high, wide] of [[46, 7.5, 15], [128, 4.2, 12], [300, 5.6, 17]]) { const e = Math.abs(s + d * d / 210 - foot - far + 20 * noise(x / 60, y / 60, seed + 813)) / wide; if (e < 1) add = Math.max(add, high * smooth(1 - e) * clamp(0.65 + 0.8 * noise(x / 38, y / 38, seed + 814)) * smooth((d - 9) / 14) * clamp((Z[k] - bedAt(s) < 26 ? 1 : 0))); }
    add *= smooth((Math.min(60, line(stream.D, n, i / c, j / c)) - 7) / 20); if (add > 0.15) { const up2 = add + 0.35 * noise(x / 4, y / 4, seed + 815); if (up2 > 0) { G[k] = S[k] = Z[k] = Z[k] + up2; worn[k] = 0; wall.push(k); } }
  }
  // (Loose, and of every size: it slides until it lies at its own angle.)
  for (let t = 0; t < 60; t += 1) { let went = 0; for (let q = 0, m = wall.length; q < m; q += 1) { const k = wall[t & 1 ? m - 1 - q : q]; for (const o of [1, -1, FINE, -FINE]) { const l = k + o, d = Z[k] - Z[l] - 0.6; if (d <= 0.02 || stuff[l] || Z[k] - R[k] < 0.05) continue; const go = Math.min(d * 0.3, Z[k] - R[k]); Z[k] -= go; G[k] = S[k] = Z[k]; if (worn[l]) { worn[l] = 0; wall.push(l); } Z[l] += go; G[l] = S[l] = Z[l]; went += go; } } if (went < 1) break; }
  return { M, foot, thickAt, bedAt };
}
/** ...and beyond the valley: the same ice on the wide land, up from where it leaves the valley's own columns. */
function iceFar(L, W, g) {
  const n = WIDE, Zw = L.wide.Z, P = L.main, M = g.M; let at = 0, best = 1e18; P.forEach((p, q) => { const d = sq(p[0] - M[0].x) + sq(p[1] - M[0].y); if (d < best) { best = d; at = q; } });
  const D = new Float32Array(n * n).fill(1e9), T = new Float32Array(n * n); let u = g.foot; const put = (x, y, z, up) => { const ci = (x + L.ox) / WD, cj = (y + L.oy) / WD, r = 40; for (let j = Math.max(0, Math.round(cj) - r); j <= Math.min(n - 1, cj + r); j += 1) for (let i = Math.max(0, Math.round(ci) - r); i <= Math.min(n - 1, ci + r); i += 1) { const d = sq((i - ci) * WD) + sq((j - cj) * WD), k = j * n + i; if (d >= D[k]) continue; D[k] = d; const H = g.thickAt(up - d / 210); T[k] = H <= 0 ? -1e4 : z + H * (1 - 0.1 * d / 40000); } };
  for (let s = 0; s < M.length; s += 12) put(M[s].x, M[s].y, M[s].ws, g.foot - s); for (let q = at - 1; q >= 0; q -= 1) { u += 8; if (P[q][2] < 4e6) break; put(P[q][0], P[q][1], P[q][3], u); }
  for (let k = 0; k < n * n; k += 1) if (T[k] > Zw[k] + 1 && D[k] < 230400) { Zw[k] = T[k]; L.wide.snow[k] = 130; L.wide.soil[k] = 0; }
}

// ---- WIND, and sand with nothing to hold it.
/** What the river had laid down goes with the wind, a handful at a time (after Werner, 1995): it hops on, comes to rest more readily on sand than on stones, lies still in the lee of what stands higher, and slides where it is too steep. */
function dunes(L, W) {
  const { R, G, S, Z, worn, seed } = L, n = 640, c = 4, M = L.path, hop = Math.max(2, Math.round((W.dune * 0.6) / c)); void R;
  // (The wind goes along the valley, up it: the sides leave it no other way; far from it, as the whole valley lies.)
  const V = middle(M, 160), net = beside(V, n, c, -HALF, 700), from = M[M.length - 1], to = M[0], ll = Math.sqrt(sq(to.x - from.x) + sq(to.y - from.y)), wx = (to.x - from.x) / ll, wy = (to.y - from.y) / ll;
  const K = long(7e7), WX = K.row(Float32Array, n * n), WY = K.row(Float32Array, n * n), base = K.row(Float32Array, n * n), sand = K.row(Float32Array, n * n), list = K.row(Int32Array, n * n), at = (k) => Math.max(0, Z[k] - G[k]); let sum = 0;
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const k = Math.min(FINE - 1, Math.round(j * c)) * FINE + Math.min(FINE - 1, Math.round(i * c)), q = j * n + i, own = worn[k] ? at(k) : 0, u = Math.round(net.S[q]), A = V[clamp(u - 14, 0, V.length - 1)], B = V[clamp(u + 14, 0, V.length - 1)], l = Math.sqrt(sq(A.x - B.x) + sq(A.y - B.y)); [WX.a[q], WY.a[q]] = net.S[q] < 0 || l < 1 ? [wx, wy] : [(A.x - B.x) / l, (A.y - B.y) / l]; base.a[q] = Z[k] - own; sand.a[q] = own * 2.6; sum += own; } /* (The valley goes on, as dry, for kilometres down the wind's way: as much sand and more has come in from there.) */
  K.X.wind(base.at, sand.at, list.at, n, c, WX.at, WY.at, hop, 0.3, 420, seed); K.X.wind(base.at, sand.at, list.at, n, c, WX.at, WY.at, hop, 0.09, 110, seed + 7); let H = sand.a.slice(); for (let t = 0; t < 4; t += 1) { const A = H; H = new Float32Array(n * n); for (let k = n + 1; k < n * n - n - 1; k += 1) H[k] = (A[k] * 4 + A[k - 1] + A[k + 1] + A[k - n] + A[k + n]) / 8; }
  // (Deep sand has its own shape: a bank of the old river under it no longer shows.)
  let U = base.a.slice(); for (let t = 0; t < 5; t += 1) { const A = U; U = A.slice(); for (let k = n + 1; k < n * n - n - 1; k += 1) U[k] = (A[k] * 4 + A[k - 1] + A[k + 1] + A[k - n] + A[k + n]) / 8; }
  // (Up a steep side it has run to an even edge.)
  let V2 = H.slice(); for (let t = 0; t < 12; t += 1) { const A = V2; V2 = A.slice(); for (let k = n + 1; k < n * n - n - 1; k += 1) V2[k] = (A[k] * 2 + A[k - 1] + A[k + 1] + A[k - n] + A[k + n]) / 6; } for (let k = n + 1; k < n * n - n - 1; k += 1) { const gx = (U[k + 1] - U[k - 1]) / (2 * c), gy = (U[k + n] - U[k - n]) / (2 * c); H[k] = lerp(H[k], V2[k] * 0.85, smooth((Math.sqrt(gx * gx + gy * gy) - 0.18) / 0.25)); }
  // (What was mud goes farther than any sand: on the bare ground a skin of stones is left.)
  for (let j = 1; j < FINE - 1; j += 1) for (let i = 1; i < FINE - 1; i += 1) { const k = j * FINE + i, s0 = Math.max(0, curve(H, n, i / c, j / c)), low = worn[k] ? G[k] : Z[k], s = s0 < 0.2 ? s0 : Math.max(s0 * 0.4, lerp(low + s0, line(U, n, i / c, j / c) + s0, smooth((s0 - 0.2) / 1.4)) - low); if (worn[k]) S[k] = Z[k] = G[k] + s; else if (s > 0.1) { G[k] = S[k] = Z[k]; S[k] = Z[k] = Z[k] + s; worn[k] = 255; } }
  L.wind = [wx, wy]; return sum;
}

// ---- LAVA.
/** It runs down like water, but only where it is thick enough for the slope (strength over weight); at its edges it cools, stiffens and stands as a bank, and what comes after runs between. */
function lava(L, W) {
  const { S, G, Z, R, worn, wet, snow, stuff, seed } = L, n = 640, c = 4, M = middle(L.path, 20), z = new Float32Array(n * n), all = new Float32Array(n * n), hot = new Float32Array(n * n), kind = new Uint8Array(n * n);
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) z[j * n + i] = Z[(j * c + 2) * FINE + i * c + 2];
  const K = long(3e7), zz = K.row(Float32Array, n * n), TT = K.row(Float32Array, n * n), CC = K.row(Float32Array, n * n), RR = K.row(Float32Array, n * n);
  const FLOWS = 9, sprang = []; for (let f = 0; f < FLOWS; f += 1) { // (It comes down the valley from above, now and then out of a crack in its side.)
    const side = rnd(f, seed, 841) < 0.4 && f < FLOWS - 1, s = side ? Math.floor(M.length * (0.2 + 0.5 * rnd(f, seed, 842))) : 260 + Math.floor(160 * rnd(f, seed, 843)), a = M[Math.max(0, s - 5)], b = M[Math.min(M.length - 1, s + 5)], l = Math.sqrt(sq(b.x - a.x) + sq(b.y - a.y)) || 1, off = (side ? 150 + 120 * rnd(f, seed, 844) : 30 * rnd(f, seed, 844)) * (rnd(f, seed, 845) < 0.5 ? -1 : 1), vi = clamp(Math.round((M[s].x - ((b.y - a.y) / l) * off + HALF) / c), 5, n - 6), vj = clamp(Math.round((M[s].y + ((b.x - a.x) / l) * off + HALF) / c), 5, n - 6);
    const last = f === FLOWS - 1, much = (side ? 1.6e5 : 1.5e6) * (0.6 + 0.8 * rnd(f, seed, 846)) * (last ? 0.9 : 1), pours = side ? 500 : 1300, T = TT.a, ran = RR.a; sprang.push([vi * c - HALF, vj * c - HALF]); zz.a.set(z); T.fill(0); CC.a.fill(0); ran.fill(0);
    K.X.pour(zz.at, TT.at, CC.at, RR.at, n, c, vi, vj, much / pours / (c * c), pours, 160, W.stiff);
    for (let k = 0; k < n * n; k += 1) if (T[k] > 0.12) { z[k] += T[k]; all[k] += T[k]; kind[k] = last ? 2 : 1; hot[k] = last ? clamp(0.22 + ran[k] / (much / (c * c) / 90), 0, 1.3) : 0; }
  }
  L.vents = sprang; for (let t = 0; t < 1; t += 1) { const A = all.slice(); for (let k = n + 1; k < n * n - n - 1; k += 1) if (A[k] > 0) all[k] = (A[k] * 6 + A[k - 1] + A[k + 1] + A[k - n] + A[k + n]) / 10; }
  for (let j = 2; j < FINE - 2; j += 1) for (let i = 2; i < FINE - 2; i += 1) {
    const k = j * FINE + i, u = (i - 2) / c, v = (j - 2) / c, x = i - HALF, y = j - HALF, h = line(all, n, clamp(u, 0, n - 1.1), clamp(v, 0, n - 1.1)); if (h < 0.35 + 0.2 * noise(x / 5, y / 5, seed + 847)) continue; const q = Math.min(n - 1, Math.round(v)) * n + Math.min(n - 1, Math.round(u)), hh = line(hot, n, clamp(u, 0, n - 1.1), clamp(v, 0, n - 1.1)), fresh = kind[q] === 2, run = smooth((hh - 0.55) / 0.25);
    // (Its skin breaks as it goes: heaps and ridges of clinker, and smooth only where it still runs.)
    const heap = (0.75 * many(x / 7, y / 7, seed + 848, 3) + 0.35 * noise(x / 2.1, y / 2.1, seed + 849)) * smooth(h / 1.5) * (1 - run);
    S[k] = G[k] = Math.max(R[k], Z[k]); Z[k] = Math.max(Z[k] + 0.15, Z[k] + h + heap - 0.5 * run); worn[k] = 0; stuff[k] = fresh ? 2 : 1; wet[k] = 0; snow[k] = fresh ? Math.round(100 * clamp(hh, 0, 1.4)) : 0;
  }
}

// ---- WATER WITHOUT ROOTS.
/** No root holds a bank: the river takes all its floor, and goes in many shallow arms between low bars of gravel and sand, each arm its own way for a while. */
function braid(L, W) {
  const { R, G, S, Z, worn, wet, seed } = L, river = L.reaches[0], M = middle(river.P, 90), n = 640, c = 4, half = river.half, belt = half * 20, net = beside(M, n, c, -HALF, belt * 1.35 + 130), ws = (s) => M[clamp(Math.round(s), 0, M.length - 1)].ws + 0.25; void W;
  for (let q = M.length - 2; q >= 0; q -= 1) M[q].ws = Math.max(M[q].ws, M[q + 1].ws + 0.0008);
  for (let j = 2; j < FINE - 2; j += 1) for (let i = 2; i < FINE - 2; i += 1) { const q = Math.min(n - 1, Math.round(j / c)) * n + Math.min(n - 1, Math.round(i / c)); if (net.D[q] > belt * 1.35 + 110) continue; const k = j * FINE + i, x = i - HALF, y = j - HALF, d = line(net.D, n, i / c, j / c), s = clamp(line(net.S, n, i / c, j / c), 0, M.length - 1), w = belt * (1 + 0.35 * noise(s / 210, 0.5, seed + 861)), out = d - w; if (d > 1e6) continue;
    // (Bars: long ones the way the water goes, their heads stony, their tails sand.)
    const side = d * (net.S[q] >= 0 ? 1 : 0), bar = 0.12 + 0.34 * noise(s / 46, side / 9, seed + 862) + 0.16 * noise(x / 13, y / 13, seed + 863), z = ws(s) + 0.1 + bar + (out > 0 ? out * 0.2 + Math.max(0, out - 10) * 1.3 + 0.15 * noise(x / 6, y / 6, seed + 864) : 0); if (z >= Z[k]) { if (out < 0 && z - Z[k] < 3) { G[k] = Math.max(G[k], z - 0.1); S[k] = Z[k] = Math.max(G[k], z); worn[k] = 255; } continue; }
    const fine = clamp(0.5 * noise(s / 30, side / 7, seed + 865) + 0.35 * noise(x / 9, y / 9, seed + 866), 0, 0.5); Z[k] = z; if (out < 1.5) { G[k] = Math.max(R[k] < z - 0.3 ? z - fine : z, 0); if (R[k] > G[k] - 0.3) R[k] = G[k] - 0.3; S[k] = Z[k] = Math.max(z, G[k]); worn[k] = 255; wet[k] = Math.max(wet[k], Math.round(255 * clamp(0.95 - bar * 1.1))); } else { S[k] = Math.min(S[k], z); G[k] = Math.min(G[k], z); R[k] = Math.min(R[k], z); } }
  const arms = []; for (let a = 0; a < 8; a += 1) { const P = []; for (let q = 0; q < M.length; q += 1) { const u = M[Math.max(0, q - 8)], v = M[Math.min(M.length - 1, q + 8)], l = Math.sqrt(sq(v.x - u.x) + sq(v.y - u.y)) || 1, e = smooth(Math.min(q, M.length - 1 - q) / 60), o = belt * 0.86 * clamp(1.25 * noise(q / 118 + a * 7.3, a * 3.7 + 0.5, seed + 867) + 0.4 * noise(q / 41 + a * 5.1, a * 2.9 + 0.5, seed + 868), -1, 1) * e; P.push([M[q].x - ((v.y - u.y) / l) * o, M[q].y + ((v.x - u.x) / l) * o, ws(q)]); }
    const deep = P.map((_, q) => 0.2 + 0.16 * (a === 0 ? 1.8 : 1) + 0.12 * noise(q / 23, a + 0.5, seed + 869)); arms.push({ name: a ? 'arm' : 'river', half: half * (a === 0 ? 0.85 : 0.42 + 0.28 * rnd(a, seed, 870)), P: P.map((p, q) => ({ x: p[0], y: p[1], turn: 0, ws: p[2], deep: Math.max(0.12, deep[q]), fall: q > 3 && q < P.length - 4 ? clamp((P[q - 3][2] - P[q + 3][2]) / 6, 0, 0.2) : 0 })) }); }
  // (The side streams end where the belt begins.)
  const rest = L.reaches.slice(1); for (const r of rest) if (r.name === 'stream') { let e = r.P.length; for (let q = 0; q < r.P.length; q += 1) { const p = r.P[q], k = clamp(Math.round((p.y + HALF) / c), 0, n - 1) * n + clamp(Math.round((p.x + HALF) / c), 0, n - 1); if (net.D[k] < belt * 0.72) { e = q + 1; break; } } r.P.length = Math.max(2, e); for (let q = r.P.length - 2; q >= 0; q -= 1) r.P[q].ws = Math.max(r.P[q].ws, r.P[q + 1].ws + 0.0005); }
  L.reaches = [...arms, ...rest.filter((r) => r.P.length > 24)]; L.path = M;
}

/** What rain does to a slope once it has run together a little: a furrow, deeper with every square metre that drains into it and the steeper it falls, until the soil and then the rock is cut. `area`, `Zm`: the net of 2 m the water was led over. */
function rills(area, Zm, m, R, G, S, Z, W) {
  const D = new Float32Array(m * m); for (let j = 2; j < m - 2; j += 1) for (let i = 2; i < m - 2; i += 1) { const k = j * m + i, a = area[k]; if (a < 90 || a > 2e5) continue; const gx = (Zm[k + 1] - Zm[k - 1]) / 4, gy = (Zm[k + m] - Zm[k - m]) / 4, s = Math.sqrt(gx * gx + gy * gy); if (s < 0.24) continue; D[k] = Math.min(2.6, 0.030 * Math.sqrt(a) * W.cuts) * smooth((s - 0.24) / 0.3); }
  const B = D.slice(); for (let k = m + 1; k < m * m - m - 1; k += 1) D[k] = Math.max(B[k] * 0.8, (B[k] * 2 + B[k - 1] + B[k + 1] + B[k - m] + B[k + m]) / 6 * 1.25);
  for (let j = 2; j < FINE - 2; j += 1) for (let i = 2; i < FINE - 2; i += 1) { const d = line(D, m, i / 2, j / 2); if (d < 0.04) continue; const k = j * FINE + i, z = Z[k] - d; Z[k] = z; if (S[k] > z) S[k] = z; if (G[k] > z) G[k] = z; if (R[k] > z) R[k] = z; }
}

/** Everything that came over the finished valley, by what kind of world it is. */
function after(L, W) {
  const { R, G, S, Z, worn, wet, snow, seed } = L; L.stuff = mem(Uint8Array, F2); L.path = L.reaches[0].P; void R; void G;
  if (W.roots) return L;
  // WHERE NO WATER RUNS its bed stays as it was cut: the columns get it for good, and there is nothing left to flow.
  if (!W.flows) { const land = require('./land.cjs')(L), C = land.carved(); for (let k = 0; k < F2; k += 1) { const z = C[k]; if (z < Z[k]) { Z[k] = z; if (S[k] > z) S[k] = z; if (G[k] > z) G[k] = z; if (R[k] > z) R[k] = z; } }
    if (W.frozen) for (const r of L.reaches) if (r.step === 1) { const Q = Math.ceil(r.half + 2); for (const p of r.P) { const ci = Math.round(p.x + HALF), cj = Math.round(p.y + HALF); for (let j = Math.max(1, cj - Q); j <= Math.min(FINE - 2, cj + Q); j += 1) for (let i = Math.max(1, ci - Q); i <= Math.min(FINE - 2, ci + Q); i += 1) { const k = j * FINE + i; if (Z[k] < p.ws) { Z[k] = p.ws; L.stuff[k] = 1; worn[k] = 0; } } } }
    for (const r of L.reaches) delete r.step; L.reaches = []; }
  // SOIL is made by roots and by time: little of it where nothing grows. (Where the river laid its mud, that is still there.)
  const made = W.life >= 2 || W.sand ? 1 : W.life === 1 ? 0.3 : 0.18, falls = W.warmth > 25 ? 0 : clamp(W.water);
  for (let k = 0; k < F2; k += 1) { if (made < 1 && !worn[k] && !L.stuff[k]) Z[k] = S[k] + (Z[k] - S[k]) * made; if (W.damp < 1) wet[k] = Math.round(wet[k] * W.damp); if (falls < 1 || W.frozen) snow[k] = Math.round(snow[k] * falls); }
  const w = L.wide; for (let k = 0; k < WIDE * WIDE; k += 1) { w.soil[k] = Math.round(w.soil[k] * made); if (W.damp < 1) w.wet[k] = Math.round(w.wet[k] * W.damp); if (falls < 1) w.snow[k] = Math.round(w.snow[k] * falls); }
  if (W.frozen) {
    // SNOW, what little falls: the wind lays it in hollows and on gentle ground, and keeps the humps and the steep places bare.
    for (let j = 2; j < FINE - 2; j += 1) for (let i = 2; i < FINE - 2; i += 1) { const k = j * FINE + i, gx = (Z[k + 2] - Z[k - 2]) / 4, gy = (Z[k + 2 * FINE] - Z[k - 2 * FINE]) / 4, s = Math.sqrt(gx * gx + gy * gy), x = i - HALF, y = j - HALF; snow[k] = Math.round(100 * clamp(0.42 - s * 0.62 + (Z[k - 2] + Z[k + 2] + Z[k - 2 * FINE] + Z[k + 2 * FINE] - 4 * Z[k]) * 0.5 + 0.75 * noise(x / 52, y / 40, seed + 831) + 0.4 * noise(x / 11, y / 9, seed + 832) - (L.stuff[k] ? 0.15 : 0), 0, 1.3)); }
    for (let j = 1; j < WIDE - 1; j += 1) for (let i = 1; i < WIDE - 1; i += 1) { const k = j * WIDE + i, gx = (w.Z[k + 1] - w.Z[k - 1]) / 24, gy = (w.Z[k + WIDE] - w.Z[k - WIDE]) / 24, s = Math.sqrt(gx * gx + gy * gy); w.snow[k] = Math.round(100 * clamp(0.85 - s * 0.9 + 0.7 * noise(i / 9, j / 9, seed + 833) + (w.Z[k] - L.floorZ - 120) / 400, 0, 1.4)); }
    iceFar(L, W, glacier(L, W));
  }
  if (W.sand) dunes(L, W);
  if (W.lava) lava(L, W);
  if (W.flows && !W.roots) braid(L, W);
  // (A great stone that fell before the ice, the lava or the sand came lies under it; what falls on ice lies on it.)
  const keep = []; for (let q = 0; q < L.rolled.length; q += 4) { const k = clamp(Math.round(L.rolled[q + 1] + HALF), 0, FINE - 1) * FINE + clamp(Math.round(L.rolled[q] + HALF), 0, FINE - 1); if (W.lava && L.stuff[k]) continue; if (W.frozen && L.stuff[k] === 1 && rnd(q, seed, 834) > 0.16) continue; if (W.sand && worn[k] && S[k] - G[k] > L.rolled[q + 2] * 0.7) continue; keep.push(L.rolled[q], L.rolled[q + 1], L.rolled[q + 2], L.rolled[q + 3]); } L.rolled = Float64Array.from(keep);
  return L;
}

// ---- NO AIR.
/** A land nothing has ever flowed over: only what fell on it. Each blow leaves a bowl a fifth as deep as it is wide and a rim, throws out what was in it, and is slowly rubbed away by all the smaller ones after it. */
function struck(seed, W, say = () => {}) {
  const t0 = performance.now(), took = {}, w = { Z: mem(Float32Array, WIDE * WIDE) }; for (const k of ['soil', 'wet', 'sun', 'snow']) w[k] = mem(Uint8Array, WIDE * WIDE);
  const L = { seed, span: WIDE * WD, reaches: [], arms: 0, water: 0, took, wide: w, main: [] }; for (const k of ['R', 'G', 'S', 'Z']) L[k] = mem(Float32Array, F2); for (const k of ['worn', 'wet', 'sun', 'snow', 'stuff']) L[k] = mem(Uint8Array, F2);
  const Zw = w.Z, span = L.span; for (let k = 0; k < WIDE * WIDE; k += 1) { const x = (k % WIDE) * WD, y = ((k / WIDE) | 0) * WD; Zw[k] = 200 + 90 * many(x / 5200, y / 5200, seed + 881, 3); }
  // HOW MANY AND HOW OLD: eight to the square kilometre wider than 100 m, and eight times as many of half the width; the old ones rubbed out by so many square metres of creeping.
  const RUB = 24000 * W.age, MANY = 8e-6, left = (r, age) => 1 / (1 + (4 * RUB * age) / (r * r)), list = (count, least, x0, y0, side, no) => { const out = []; for (let q = 0; q < count; q += 1) { const age = 1 - (q + rnd(q, no, seed + 882)) / count, D = least / root3(Math.max(1e-5, 1 - rnd(q, no, seed + 883))), r = D / 2, f = left(r, age); if (f < 0.035 || D > 2600) continue; out.push({ x: x0 + side * rnd(q, no, seed + 884), y: y0 + side * rnd(q, no, seed + 885), r, f, age, no: q }); } return out; };
  const big = list(Math.round(MANY * 4.63 * span * span), 60, 0, 0, span, 1);
  // (Each: how high the ground is after it, from how high it was; `mean`, the ground it hit.)
  const hit = (A, n, c, x0, y0, o, small) => { const R = o.r * (small ? 1.9 : 3.2), ci = (o.x - x0) / c, cj = (o.y - y0) / c, m = R / c; if (ci + m < 0 || cj + m < 0 || ci - m > n || cj - m > n) return; const mi = clamp(Math.round(ci), 0, n - 1), mj = clamp(Math.round(cj), 0, n - 1), mean = A[mj * n + mi], rim = 0.072 * o.r * o.f, deep = 0.4 * o.r * o.f + rim, fresh = o.f * o.f;
    for (let j = Math.max(0, Math.ceil(cj - m)); j <= Math.min(n - 1, cj + m); j += 1) for (let i = Math.max(0, Math.ceil(ci - m)); i <= Math.min(n - 1, ci + m); i += 1) { const dx = (i - ci) * c, dy = (j - cj) * c, d2 = dx * dx + dy * dy, t0_ = Math.sqrt(d2) / o.r, wob = o.r > 8 ? 1 + 0.07 * noise(dx / o.r * 1.6 + o.no, dy / o.r * 1.6, seed + 886) : 1, t = t0_ * wob; if (t >= 3) continue; const k = j * n + i; if (t < 1) { const flat = 1 - 0.55 * fresh * smooth((1 - t) / 0.35); A[k] = mean * (1 - flat) + A[k] * flat + rim - deep * (1 - t * t) * (1 + 0.12 * (small ? 0 : noise(dx / 37, dy / 37, seed + 887))); } else { const e = 1 / (t * t * t); A[k] += rim * e * smooth((3 - t) / 0.6) * (1 + (small || o.r < 40 ? 0 : 0.7 * noise(dx / o.r * 2.3 + o.no, dy / o.r * 2.3, seed + 888))); } } };
  // WHERE ONE STANDS: by the youngest crater of some 400 to 900 m, away from the edge of the world.
  let best = null; for (const o of big) if (o.r > 170 && o.r < 450 && Math.min(o.x, o.y, span - o.x, span - o.y) > 2600) { const m = o.f - Math.abs(o.r - 260) / 700; if (best === null || m > best.m) best = { m, o }; } const c0 = best.o; L.ox = Math.round(c0.x / WD) * WD; L.oy = Math.round(c0.y / WD) * WD; L.struckBy = { x: c0.x - L.ox, y: c0.y - L.oy, r: c0.r, f: c0.f };
  for (const o of big) if (o.r > 24) hit(Zw, WIDE, WD, 0, 0, o, false); took['the great blows'] = Math.round(performance.now() - t0); say('the great blows: 0 ms');
  const { R, G, S, Z, sun, wet, snow } = L, fx = L.ox - HALF, fy = L.oy - HALF; for (let k = 0; k < F2; k += 1) { const x = k % FINE + fx, y = ((k / FINE) | 0) + fy; Z[k] = 200 + 90 * many(x / 5200, y / 5200, seed + 881, 3); }
  const small = list(Math.round(MANY * 4630 * FINE * FINE), 6, fx, fy, FINE, 2).filter((o) => o.r < 30), both = [...big.filter((o) => o.r >= 30), ...small].sort((a, b) => b.age - a.age || a.no - b.no); for (const o of both) hit(Z, FINE, 1, fx, fy, o, o.r < 12); took['the small ones'] = Math.round(performance.now() - t0); say('the small ones: 0 ms');
  for (let t = 0; t < 6; t += 1) for (let jj = 1; jj < FINE - 1; jj += 1) for (let ii = 1; ii < FINE - 1; ii += 1) { const k = t & 1 ? (FINE - 1 - jj) * FINE + FINE - 1 - ii : jj * FINE + ii; for (const o of t & 1 ? [-1, -FINE] : [1, FINE]) { const d = Z[k] - Z[k + o], over = Math.abs(d) - 0.72; if (over > 0) { const m = (d > 0 ? over : -over) * 0.3; Z[k] -= m; Z[k + o] += m; } } } // (Nothing loose lies steeper than it can.)
  for (let t = 0; t < 9; t += 1) { const A = Z.slice(); for (let j = 1; j < FINE - 1; j += 1) for (let i = 1; i < FINE - 1; i += 1) { const k = j * FINE + i, b = (A[k - 1] + A[k + 1] + A[k - FINE] + A[k + FINE]) / 4 - A[k]; if (b < -0.06 || b > 0.16) Z[k] = A[k] + b * 0.6; } } // (...and no edge stays sharp under so many small blows.)
  // THE DUST: rock broken so often that nothing whole is left, some five metres of it; a young crater has thrown it off its own walls and lies among blocks. `wet` is, here where nothing is wet, how fresh the dust is: what has just come up is paler.
  const fresh = both.filter((o) => o.f > 0.45 && o.r > 9), paleAt = new Float32Array(640 * 640); for (const o of fresh) { const c = 4, m = (o.r * 3) / c, ci = (o.x - fx) / c, cj = (o.y - fy) / c; for (let j = Math.max(0, Math.ceil(cj - m)); j <= Math.min(639, cj + m); j += 1) for (let i = Math.max(0, Math.ceil(ci - m)); i <= Math.min(639, ci + m); i += 1) { const dx = i - ci, dy = j - cj, t = Math.sqrt(dx * dx + dy * dy) * c / o.r, ray = 0.6 + 0.8 * noise(dx * 9 / (Math.abs(dx) + Math.abs(dy) + 1) + o.no, dy * 9 / (Math.abs(dx) + Math.abs(dy) + 1), seed + 889), v = o.f * (t < 1 ? 0.9 : ray / (t * t)); if (v > paleAt[j * 640 + i]) paleAt[j * 640 + i] = v; } }
  for (let j = 0; j < FINE; j += 1) for (let i = 0; i < FINE; i += 1) { const k = j * FINE + i, p = line(paleAt, 640, i / 4, j / 4), a = clamp(i, 1, FINE - 2), b = clamp(j, 1, FINE - 2) * FINE + a, gx = (Z[b + 1] - Z[b - 1]) / 2, gy = (Z[b + FINE] - Z[b - FINE]) / 2, s = Math.sqrt(gx * gx + gy * gy), dust = clamp(5 + 2 * noise(i / 90, j / 90, seed + 890) - 5.2 * smooth((p - 0.3) / 0.5) * smooth((s - 0.3) / 0.25), 0.05, 9); G[k] = S[k] = Z[k] - dust; R[k] = G[k] - 1.2; sun[k] = Math.round(255 * clamp(((1 + gy * 1.15) / Math.sqrt(1 + s * s)) * 0.5)); wet[k] = Math.round(255 * clamp(p)); snow[k] = 0; }
  for (let k = 0; k < WIDE * WIDE; k += 1) { w.soil[k] = 255; w.sun[k] = 128; w.wet[k] = 40; } // (Farther off: the paleness of the great young ones only.)
  for (const o of big) if (o.f > 0.6 && o.r > 40) { const m = (o.r * 3) / WD, ci = o.x / WD, cj = o.y / WD; for (let j = Math.max(0, Math.ceil(cj - m)); j <= Math.min(WIDE - 1, cj + m); j += 1) for (let i = Math.max(0, Math.ceil(ci - m)); i <= Math.min(WIDE - 1, ci + m); i += 1) { const t = Math.sqrt(sq(i - ci) + sq(j - cj)) * WD / o.r, v = 255 * o.f * (t < 1 ? 0.9 : 0.75 / (t * t)), k = j * WIDE + i; if (v > w.wet[k]) w.wet[k] = Math.min(255, v); } }
  // BLOCKS, out of craters that went down to the whole rock: the greatest as wide as a tenth of the crater's two thirds root, the many small; most near the rim, some far; the older ones have been ground down since.
  const rolled = []; for (const o of both) { if (o.r < 16 || o.age > 0.2) continue; const whole = 1 - o.age / 0.2, most = 0.1 * sq(root3(2 * o.r)) * W.blocks * 1.1, count = Math.min(5200, Math.round(whole * o.r * o.r * 0.055)); for (let q = 0; q < count; q += 1) { const a = rnd(q, o.no, seed + 891), u = 0.04 + 0.96 * rnd(q, o.no, seed + 892), size = Math.min(most, 0.42 * W.blocks / Math.sqrt(u) * (0.8 + 0.4 * a)), t = 0.55 + 0.42 / Math.sqrt(0.03 + 0.97 * rnd(q, o.no, seed + 893)) - 0.3 * rnd(q, o.no, seed + 894); let [dx, dy] = [rnd(q, o.no, seed + 895) * 2 - 1, rnd(q, o.no, seed + 896) * 2 - 1]; const l = Math.sqrt(dx * dx + dy * dy); if (l > 1 || l < 0.05) continue; dx = dx / l * t * o.r; dy = dy / l * t * o.r; const x = o.x + dx - L.ox, y = o.y + dy - L.oy; if (Math.abs(x) < HALF - 4 && Math.abs(y) < HALF - 4) rolled.push(x, y, size, rolled.length); } }
  L.rolled = Float64Array.from(rolled); L.floorZ = 200; L.face = [L.struckBy.x + c0.r * 0.8, L.struckBy.y]; L.path = Array.from({ length: 1200 }, (_, q) => ({ x: -600 + q, y: L.struckBy.y - c0.r * 1.05, ws: 200, turn: 0 })); delete L.main; took.all = Math.round(performance.now() - t0); return L;
}
module.exports = { rills, trough, after, struck, middle, beside };
