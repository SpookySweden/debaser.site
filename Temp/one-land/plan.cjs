// A PLACE'S RECORD, asked by a unit way and a wanted fineness: seven squares one inside the other (Temp/geography/record.cjs writes them) and the ball round them. Heights go over from level to level evenly; what lies there comes as SHARES; rivers are lines.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), R = 6371000;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const read = (dir, name) => { const H = JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`))), r = zlib.gunzipSync(fs.readFileSync(path.join(dir, `${name}.bin.gz`))), b = r.buffer.slice(r.byteOffset, r.byteOffset + r.length), o = { ...H }; let at = 0; for (const [n, a] of Object.entries(H.arrays)) { const from = a.from ?? at; o[n] = new globalThis[a.type](b, from, a.length); at = from + o[n].byteLength; } return o; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function open(dir) {
  const ball = read(dir, 'ball'), L = fs.readdirSync(dir).filter((f) => /^level-\d\.json$/.test(f)).sort().map((f) => read(dir, f.slice(0, -5))), { q0, east: E, north: NO } = ball.frame, F = ball.side, P = { x: 0, y: 0, d: 0 }, KIND = L[0].kinds, KN = KIND.length, N = L[0].side;
  // (A river by the eights of its square.)
  for (const s of L) { const c = s.sample_m, Q = s.lines, M = N / 8, near = Array.from({ length: M * M }, () => []), of = (v) => (v / c + (N - 1) / 2) / 8; for (let m = 0; m < Q.length; m += 10) { const r = 0.6 + Q[m + 7] / c / 8, i0 = Math.max(0, Math.floor(Math.min(of(Q[m]), of(Q[m + 3])) - r)), i1 = Math.min(M - 1, Math.floor(Math.max(of(Q[m]), of(Q[m + 3])) + r)), j0 = Math.max(0, Math.floor(Math.min(of(Q[m + 1]), of(Q[m + 4])) - r)), j1 = Math.min(M - 1, Math.floor(Math.max(of(Q[m + 1]), of(Q[m + 4])) + r)); for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) near[j * M + i].push(m); } s.near = near; }
  /** Metres east and north of the place, on the flat that touches the ball there. */
  const plan = (x, y, z) => { const d = x * q0[0] + y * q0[1] + z * q0[2]; P.d = d; if (d < 0.2) { P.x = P.y = 1e9; return P; } P.x = ((x * E[0] + y * E[1] + z * E[2]) / d) * R; P.y = ((x * NO[0] + y * NO[1] + z * NO[2]) / d) * R; return P; };
  const back = (X, Y) => { const a = X / R, b = Y / R, v = [0, 1, 2].map((c) => q0[c] + a * E[c] + b * NO[c]), l = Math.hypot(...v); return v.map((c) => c / l); };
  const holds = (s, X, Y, rim = 3) => Math.max(Math.abs(X), Math.abs(Y)) < (N / 2 - rim) * s.sample_m;
  const bil = (s, a, X, Y) => { const u = clamp(X / s.sample_m + (N - 1) / 2, 0, N - 1.001), v = clamp(Y / s.sample_m + (N - 1) / 2, 0, N - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * N + i; return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + N] * (1 - p) + a[k + N + 1] * p) * q; };
  const onBall = (a, x, y, z) => { const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); let f, u, v; if (X >= Y && X >= Z) { f = x > 0 ? 0 : 1; u = (x > 0 ? -z : z) / X; v = y / X; } else if (Y >= Z) { f = y > 0 ? 2 : 3; u = x / Y; v = (y > 0 ? -z : z) / Y; } else { f = z > 0 ? 4 : 5; u = (z > 0 ? x : -x) / Z; v = y / Z; } const p = clamp(((u + 1) / 2) * F - 0.5, 0, F - 1.001), q = clamp(((v + 1) / 2) * F - 0.5, 0, F - 1.001), i = p | 0, j = q | 0, s = p - i, t = q - j, k = (f * F + j) * F + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + F] * (1 - s) + a[k + F + 1] * s) * t; };
  /** The finest level that a cell of `want` metres can use, with how far over to the next finer one; the rim of a square goes over within a tenth of it. */
  const pickOf = (want) => clamp(Math.log2(L[0].sample_m / want) / 2, 0, L.length - 1);
  function height(x, y, z, want) {
    plan(x, y, z); const X = P.x, Y = P.y, A = L[0]; if (!holds(A, X, Y)) return onBall(ball.h, x, y, z); const T = pickOf(want), top = Math.min(L.length - 1, Math.ceil(T)); let h = bil(A, A.h, X, Y); { const e = (N / 2) * A.sample_m, m = Math.max(Math.abs(X), Math.abs(Y)), w = smooth(0.97 * e, 0.8 * e, m); if (w < 1) h = h * w + onBall(ball.h, x, y, z) * (1 - w); }
    let from = 0; for (let n = top; n > 0; n -= 1) if (holds(L[n], X, Y)) { from = Math.max(0, n - 1); break; } if (from === 0 && !holds(L[Math.min(1, top)], X, Y)) return h; if (from > 0) h = bil(L[from], L[from].h, X, Y); // (Each finer level's means are the coarser's, so the two next to one another are enough.)
    if (from > 0) { const e = (N / 2) * L[from].sample_m, m = Math.max(Math.abs(X), Math.abs(Y)), w = smooth(0.97 * e, 0.82 * e, m); if (w < 1) h = h * w + bil(L[from - 1], L[from - 1].h, X, Y) * (1 - w); }
    const n = from + 1; if (n <= top && holds(L[n], X, Y)) { const e = (N / 2) * L[n].sample_m, m = Math.max(Math.abs(X), Math.abs(Y)), w = smooth(0.97 * e, 0.82 * e, m) * Math.min(1, T - from); if (w > 0) h += (bil(L[n], L[n].h, X, Y) - h) * w; } return h;
  }
  /** The finest square over a place for a cell so wide, or null beyond them all. */
  const over = (X, Y, want) => { for (let n = Math.round(pickOf(want)); n >= 0; n -= 1) if (holds(L[n], X, Y, 5)) return L[n]; return null; };
  const S = new Float64Array(KN);
  /** The shares at a place, evenly between samples: S, in KIND's order. From the climate alone where no square is. Returns the level's sample in metres, 0 for the ball. */
  function shares(x, y, z, want) {
    plan(x, y, z); const X = P.x, Y = P.y, s = over(X, Y, want); S.fill(0);
    if (s === null) { const h = onBall(ball.h, x, y, z), t = onBall(ball.heat, x, y, z) - (6.5 * Math.max(0, h)) / 1000, r = onBall(ball.rain, x, y, z), put = (k, v) => { S[KIND.indexOf(k)] += v; }; if (h <= 0) { put('SEA', 1); return 0; } const cold = smooth(-5, -8, t), moss = smooth(3, 0.5, t) * (1 - cold), rest = 1 - cold - moss, dry = smooth(0.24, 0.16, r), straw = smooth(0.42, 0.34, r) * (1 - dry), open = smooth(0.56, 0.46, r) * (1 - dry - straw), wood = 1 - dry - straw - open, nd = smooth(9, 5, t); put('SNOW', cold); put('MOSS', moss); put('SAND', rest * dry); put('STRAW', rest * straw); put('MEADOW', rest * open); put('NEEDLE', rest * wood * nd); put('BROAD', rest * wood * (1 - nd)); return 0; }
    const u = clamp(X / s.sample_m + (N - 1) / 2, 0, N - 1.001), v = clamp(Y / s.sample_m + (N - 1) / 2, 0, N - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = (j * N + i) * KN, w0 = (1 - p) * (1 - q), w1 = p * (1 - q), w2 = (1 - p) * q, w3 = p * q, a = s.share; for (let t = 0; t < KN; t += 1) S[t] = (a[k + t] * w0 + a[k + KN + t] * w1 + a[k + N * KN + t] * w2 + a[k + (N + 1) * KN + t] * w3) / 255; return s.sample_m;
  }
  const RIVER = { in: -1e9, water: 0, half: 0, deep: 0, floor: 0, m: 0 };
  /** The river a place is in or nearest to, of those whose land is at least `least` cells across: metres inside its edge (under 0: outside). `thin`: what it is widened to at the least, metres, by how many times over `least` its land is. */
  function river(x, y, z, mpx, least, thin) {
    plan(x, y, z); const X = P.x, Y = P.y; RIVER.in = -1e9; RIVER.water = 0; const s = over(X, Y, mpx * 1.4); if (s === null) return RIVER; const c = s.sample_m, M = N / 8, i = clamp(((X / c + (N - 1) / 2) / 8) | 0, 0, M - 1), j = clamp(((Y / c + (N - 1) / 2) / 8) | 0, 0, M - 1), Q = s.lines;
    for (const m of s.near[j * M + i]) { const across = Math.sqrt(Q[m + 6]) / mpx; if (across < least) continue; const dx = Q[m + 3] - Q[m], dy = Q[m + 4] - Q[m + 1], l = Math.max(1e-6, dx * dx + dy * dy), t = clamp(((X - Q[m]) * dx + (Y - Q[m + 1]) * dy) / l, 0, 1), d = Math.hypot(X - Q[m] - t * dx, Y - Q[m + 1] - t * dy), half = Math.max(Q[m + 7], thin(across / least) * mpx), in_ = half - d; if (in_ > RIVER.in) { RIVER.in = in_; RIVER.water = Q[m + 6]; RIVER.half = half; RIVER.floor = Q[m + 8]; RIVER.deep = Q[m + 9]; } } return RIVER;
  }
  return { L, ball, q0, E, NO, KIND, KN, N, plan, back, P, height, shares, S, river, RIVER, over, bil, holds };
}
module.exports = { open, R };
