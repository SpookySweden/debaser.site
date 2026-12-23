// THE MAPS DRAWN CHEAPLY: each map of the land keeps, for every place, which sheet it is and HOW FAR IT IS TO THE NEXT THING THAT CHANGES. So a block of the picture asks once in its middle: nothing changes
// within it, fill it; else it is halved, nearer half first. Flat paper costs one question a block, only edges cost more. Beside today's paper on the same machine, in turns.
//   node Temp/paper-steady/lean2.cjs W H [outdir]
const { load, fly } = require('../terrain-readable/lib.cjs');
const { plants } = require('./cured.cjs');
const N = 65, SIDE = 64, PER_CELL = 2;
const FX = Float64Array.of(1, 0, 0, 0, 0, -1, 0, 1, 0, -1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, -1, 0, -1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, -1, -1, 0, 0, 0, 1, 0);
let asks = 0, bakes = 0, bakeMs = 0;
let O = null, V = null, C = null;
const BAKED = new WeakMap();
/** A tile's map: per place its height (for the edge's own line), the lower and upper sheet's step, its ink's number, how far the next change is (places); per sheet nothing else. */
function mapOf(t) {
  const s = O.sheetOf(V.wt, t, O.FAMILY, V.frame, V.clock);
  let b = BAKED.get(s);
  if (b !== undefined) return b;
  const from = performance.now();
  let q = t;
  for (let n = 0; n < 2 && q.parent !== null; n += 1) q = q.parent;
  const Q = q.rise ?? O.risesOf(q);
  const H = s.height, F = s.pool, K = s.kind;
  const cell = (t.side / 16) / (PER_CELL * C.READ_APART) * 0.8;
  const step = new Float32Array(N * N), shade = new Uint8Array(N * N), id = new Int32Array(N * N), wall = new Uint8Array(N * N);
  const flat = 0.04 * C.relief;
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const k = j * N + i, a = t.a0 + (i / SIDE) * t.side, c = t.b0 + (j / SIDE) * t.side;
    const u = Math.min(15.999, ((a - q.a0) / q.side) * 16), w = Math.min(15.999, ((c - q.b0) / q.side) * 16), x = u - (u | 0), y = w - (w | 0), kk = (w | 0) * 17 + (u | 0);
    const broad = (Q[kk] * (1 - x) + Q[kk + 1] * x) * (1 - y) + (Q[kk + 17] * (1 - x) + Q[kk + 18] * x) * y;
    const st = 10 / (1 / Math.max(1e-9, broad * cell * 1.6) + (C.lift / cell) * 0.8);
    step[k] = Math.min(-2.01, 0.5 * Math.log2(flat * flat + st * st));
    // (Certain for this map's own step and for the next finer one's, half of it: between two maps the step lies between theirs.)
    const thin = 2 ** Math.floor(step[k] - 0.6);
    shade[k] = O.castAt(t, a, c, 1, V.clock) > H[k] + 2 * thin ? 1 : 0;
    wall[k] = broad > 9 ? 1 : 0;
    id[k] = F[k] > 127 ? -1 : Math.floor((H[k] + 8) / thin) * 16 + Math.round(-Math.log2(thin));
  }
  const clear = new Uint8Array(N * N);
  for (let j = 1; j < SIDE; j += 1) for (let i = 1; i < SIDE; i += 1) {
    const k = j * N + i, d = id[k], e = K[k], g = shade[k];
    let same = 32;
    for (let y = -N; y <= N && same; y += N) for (let x = -1; x <= 1; x += 1) { const o = k + y + x; if (id[o] !== d || K[o] !== e || shade[o] !== g) { same = 0; break; } }
    clear[k] = same;
  }
  // (The next tile's edge may hold anything: within a place of it, ask.)
  for (let y = 1; y < SIDE; y += 1) for (let k = y * N + 1, x = 1; x < SIDE; x += 1, k += 1) { const m = Math.min(clear[k - 1], clear[k - N], clear[k - N - 1], clear[k - N + 1]) + 1; if (m < clear[k]) clear[k] = m; }
  for (let y = SIDE - 1; y > 0; y -= 1) for (let k = y * N + SIDE - 1, x = SIDE - 1; x > 0; x -= 1, k -= 1) { const m = Math.min(clear[k + 1], clear[k + N], clear[k + N + 1], clear[k + N - 1]) + 1; if (m < clear[k]) clear[k] = m; }
  b = { h: H, wet: F, kind: K, step, shade, wall, clear, face: t.face, a0: t.a0, b0: t.b0, side: t.side, per: SIDE / t.side, up: null };
  BAKED.set(s, b);
  bakes += 1;
  bakeMs += performance.now() - from;
  return b;
}
const CUR = new Array(16).fill(null);
function find(face, a, b, level) {
  const t = C.finest(V.wt, face, a, b, level, V.frame);
  const q = mapOf(t);
  if (q.up === null && t.parent !== null) q.up = mapOf(t.parent);
  CUR[level] = q;
  return q;
}
const TAB = 2048;
const tLevel = new Int32Array(TAB + 2), tMix = new Float64Array(TAB + 2), tWide = new Float64Array(TAB + 2), tLong = new Float64Array(TAB + 2), tHaze = new Int32Array(TAB + 2);
const INK_KINDS = 64, INK_TINTS = 8, HAZES = 32;
const INKS = new Int32Array(INK_KINDS * INK_TINTS * 4 * HAZES);
// The picture's numbers.
let W = 0, HH = 0, px = null, Cx = 0, Cy = 0, Cz = 0, Rx = 0, Ry = 0, Rz = 0, Dx = 0, Dy = 0, Dz = 0, Fx = 0, Fy = 0, Fz = 0, uk = 0, u0 = 0, vk = 0, v0 = 0, bF = 0, bR = 0, bD = 0, cc = 0, near = 0, tk = 0, lift = 0, back = false;
let rowOf = new Int32Array(0), footOf = new Float64Array(0);
/** What the last question found: z, how far the next change is, wide, long, and the two numbers of the lift. */
const Q = new Float64Array(6);
let qInk = 0, qHit = false;
const POWER = Float64Array.from({ length: 24 }, (_, n) => 2 ** (n - 20));
/** The land under a cell of the sea's own picture (x, y in cells). */
function ask(sx, sy) {
  asks += 1;
  const u = u0 + sx * uk, v = v0 + sy * vk;
  const b = bF + u * bR + v * bD, a2 = 1 + u * u + v * v, disc = b * b - a2 * cc;
  if (disc < 0) { qHit = false; return; }
  qHit = true;
  const t = (-b - Math.sqrt(disc)) / a2;
  const x = Cx + t * (Fx + u * Rx + v * Dx), y = Cy + t * (Fy + u * Ry + v * Dy), z = Cz + t * (Fz + u * Rz + v * Dz);
  Q[4] = x * Fx + y * Fy + z * Fz;
  Q[5] = x * Dx + y * Dy + z * Dz;
  const d = t * Math.sqrt(a2);
  const n = (Math.sqrt(d > near ? d - near : 0) * tk) | 0;
  Q[2] = tWide[n];
  Q[3] = tLong[n];
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, az = z < 0 ? -z : z;
  const face = ax >= ay && ax >= az ? (x >= 0 ? 0 : 1) : ay >= az ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5;
  const f = face * 9, q1 = 1 / (x * FX[f] + y * FX[f + 1] + z * FX[f + 2]);
  const a = (x * FX[f + 3] + y * FX[f + 4] + z * FX[f + 5]) * q1, bb = (x * FX[f + 6] + y * FX[f + 7] + z * FX[f + 8]) * q1;
  const level = tLevel[n];
  let m = CUR[level];
  if (m === null || m.face !== face || a < m.a0 || a > m.a0 + m.side || bb < m.b0 || bb > m.b0 + m.side) m = find(face, a, bb, level);
  let mix = tMix[n];
  if (m.up === null) mix = 1;
  const one = mix <= 0 ? m.up : m;
  let gu = (a - one.a0) * one.per, gv = (bb - one.b0) * one.per, i = gu | 0, j = gv | 0;
  if (i > 63) i = 63;
  if (j > 63) j = 63;
  let fx = gu - i, fy = gv - j, k = j * N + i;
  const here = (fy > 0.5 ? k + N : k) + (fx > 0.5 ? 1 : 0);
  let clear = (one.clear[here] - 1) / one.per, wet = 0, h = 0, L = one.step[here];
  const sureOne = clear > 0;
  let F = one.wet, A = one.h;
  if (sureOne) { wet = F[here]; h = A[here]; } else {
    const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
    wet = F[k] * w00 + F[k + 1] * w10 + F[k + N] * w01 + F[k + N + 1] * w11;
    h = A[k] * w00 + A[k + 1] * w10 + A[k + N] * w01 + A[k + N + 1] * w11;
  }
  if (mix > 0 && mix < 1) {
    const o = m.up;
    gu = (a - o.a0) * o.per; gv = (bb - o.b0) * o.per; i = gu | 0; j = gv | 0;
    if (i > 63) i = 63;
    if (j > 63) j = 63;
    fx = gu - i; fy = gv - j; k = j * N + i;
    const there = (fy > 0.5 ? k + N : k) + (fx > 0.5 ? 1 : 0), c2 = (o.clear[there] - 1) / o.per;
    F = o.wet; A = o.h;
    let both = false;
    if (sureOne && c2 > 0 && (wet > 127) === (F[there] > 127)) {
      // (Both sure: and on one sheet, or neither is.)
      const thin = POWER[Math.floor((L < o.step[there] ? L : o.step[there]) - 0.6) + 20];
      both = wet > 127 || Math.floor((h + 8) / thin) === Math.floor((A[there] + 8) / thin);
    }
    if (both) { if (c2 < clear) clear = c2; h = h * mix + A[there] * (1 - mix); wet = wet * mix + F[there] * (1 - mix); } else {
      clear = -1;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      wet = wet * mix + (F[k] * w00 + F[k + 1] * w10 + F[k + N] * w01 + F[k + N + 1] * w11) * (1 - mix);
      h = h * mix + (A[k] * w00 + A[k + 1] * w10 + A[k + N] * w01 + A[k + N + 1] * w11) * (1 - mix);
    }
    L = L * mix + o.step[there] * (1 - mix);
  }
  Q[1] = clear;
  const kind = one.kind[here] & 63, shade = one.shade[here] << 1;
  if (wet > 127) { Q[0] = -0.02; qInk = INKS[(((kind * INK_TINTS) << 2 | shade) << 5) | tHaze[n]]; return; }
  const whole = Math.floor(L), thin = POWER[whole + 20], s = Math.floor((h + 8) / thin);
  let zz = s;
  if ((s & 1) === 1) { let r = (0.9 - (L - whole)) * 1.25; r = r <= 0 ? 0 : r >= 1 ? 1 : r * r * (3 - 2 * r); zz = s - 1 + r; }
  zz = zz * thin - 8;
  Q[0] = zz < 0 ? 0 : zz;
  qInk = INKS[(((kind * INK_TINTS + ((s >> 1) & 7)) << 2 | shade) << 5) | tHaze[n]];
}
const hits = (sx, sy) => { const u = u0 + sx * uk, v = v0 + sy * vk, b = bF + u * bR + v * bD; return b * b - (1 + u * u + v * v) * cc >= 0; };
/** The row where the land at a cell's far edge (sx, sy) is seen, z high. */
function seen(sx, sy, z, gf, gd) {
  const u = u0 + sx * uk, v = v0 + sy * vk;
  const b = bF + u * bR + v * bD, a2 = 1 + u * u + v * v, disc = b * b - a2 * cc;
  const t = disc <= 0 ? -b / a2 : (-b - Math.sqrt(disc)) / a2;
  const up = z * lift;
  return ((t * v + up * gd) / (t + up * gf) - v0) / vk;
}
const darker = (c) => 0xff000000 | (((c & 0xff00ff) * 5) >>> 3) & 0xff00ff | (((c & 0xff00) * 5) >>> 3) & 0xff00;
/** Columns x to x + w - 1, h rows of land up from row edge j (j - h the far one). */
function region(x, w, j, h) {
  ask(x + (w - 1) / 2, back ? j + h / 2 - 0.5 : j - h / 2 - 0.5);
  if (!qHit) {
    if (w === 1 && h === 1) return;
    // (All sky: the horizon bends one way only, so its nearer corners and middle say so.)
    const e = back ? j - 0.5 : j - 0.5;
    if (!hits(x, e) && !hits(x + w - 1, e) && !hits(x + (w - 1) / 2, e)) return;
    if (h > 1) { const n = h >> 1; region(x, w, j, n); region(x, w, back ? j + n : j - n, h - n); } else { const n = w >> 1; region(x, n, j, h); region(x + n, w - n, j, h); }
    return;
  }
  if (w > 1 || h > 1) {
    const lat = w * 0.5 * Q[2], dep = h * 0.55 * Q[3];
    if (Q[1] * 0.85 < (lat > dep ? lat + 0.4 * dep : dep + 0.4 * lat)) {
      if (h > 1 && (dep > lat || w === 1)) { const n = h >> 1; region(x, w, j, n); region(x, w, back ? j + n : j - n, h - n); } else { const n = w >> 1; region(x, n, j, h); region(x + n, w - n, j, h); }
      return;
    }
  }
  const z = Q[0], ink = qInk, gf = Q[4], gd = Q[5], x1 = x + w - 1, far = back ? j + h - 0.5 : j - h - 0.5, by = back ? j - 0.5 : j - 0.5;
  const y0 = seen(x, far, z, gf, gd), dy = w > 1 ? (seen(x1, far, z, gf, gd) - y0) / (w - 1) : 0;
  if (back) {
    for (let q = x, y = y0; q <= x1; q += 1, y += dy) { let r = rowOf[q]; const end = y < HH - 1 ? y : HH - 1; for (let i = r * W + q; r <= end; r += 1, i += W) px[i] = ink; rowOf[q] = r; }
    return;
  }
  let wy = NaN;
  for (let q = x, y = y0; q <= x1; q += 1, y += dy) {
    let r = rowOf[q], i = r * W + q;
    if (z > footOf[q] + 1e-6) {
      if (wy !== wy) wy = seen(x, by, z, gf, gd);
      const dark = darker(ink), end = wy > 0 ? wy : 0;
      for (; r >= end; r -= 1, i -= W) if (r < HH) px[i] = dark;
    }
    footOf[q] = z;
    const end = y > 0 ? y : 0;
    for (; r >= end; r -= 1, i -= W) if (r < HH) px[i] = ink;
    rowOf[q] = r;
  }
}
function draw(v, c, w, h, out) {
  V = v; C = c; W = w; HH = h; px = out; lift = c.lift;
  if (rowOf.length < W) { rowOf = new Int32Array(W); footOf = new Float64Array(W); }
  const { CE, M, camK, cx, cy, r, D } = c;
  const turn = (o) => [M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2], M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2], M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]];
  [Cx, Cy, Cz] = turn(0); [Rx, Ry, Rz] = turn(3); [Dx, Dy, Dz] = turn(6); [Fx, Fy, Fz] = turn(9);
  uk = vk = camK / r; u0 = (0.5 - cx) * uk; v0 = (0.5 - cy) * vk;
  bF = Cx * Fx + Cy * Fy + Cz * Fz; bR = Cx * Rx + Cy * Ry + Cz * Rz; bD = Cx * Dx + Cy * Dy + Cz * Dz; cc = D * D - 1;
  near = D - 1;
  const most = Math.sqrt(cc) * 1.02 + 1e-6;
  tk = TAB / Math.sqrt(most - near);
  for (let n = 0; n <= TAB + 1; n += 1) {
    const d = near + (n / tk) ** 2, facing = Math.max(0, (cc - d * d) / (2 * d)), wide = d / v.focal, long = wide / Math.max(0.04, facing);
    tWide[n] = wide; tLong[n] = long;
    const l = Math.max(0, Math.min(12.99, Math.log2(0.125 / (1.2 * c.READ_APART * (wide / Math.sqrt(Math.max(0.12, facing))))) - 1 - Math.max(0, Math.min(1.2, 0.4 * (Math.log2(long / wide) - 1.2)))));
    tLevel[n] = l | 0;
    const m = (l - (l | 0) - 0.2) / 0.6;
    tMix[n] = m <= 0 ? 0 : m >= 1 ? 1 : m * m * (3 - 2 * m);
    tHaze[n] = Math.min(HAZES - 1, ((d - near) / (most - near)) * HAZES) | 0;
  }
  CUR.fill(null);
  // The nadir's row: from it up, and (seen from above) from it down.
  const down = bD / bF, nadir = bF < -1e-9 ? (down - v0) / vk : 1e9;
  let from = Math.max(-1, Math.min(HH - 1 + 160, Math.floor(nadir)));
  // (Land nearer than the picture's foot that stands up into it: as far down as the highest near sheet needs.)
  rowOf.fill(Math.min(HH - 1, from), 0, W);
  footOf.fill(-1, 0, W);
  back = false;
  for (let j = from; j >= 0; j -= 8) for (let x = 0; x < W; x += 16) region(x, Math.min(16, W - x), j, Math.min(8, j + 1));
  if (nadir < HH - 1) {
    back = true;
    rowOf.fill(from + 1, 0, W);
    for (let j = from + 1; j < HH; j += 8) for (let x = 0; x < W; x += 16) region(x, Math.min(16, W - x), j, Math.min(8, HH - j));
  }
}
module.exports = { draw };
if (require.main === module) {
  [W, HH] = [Number(process.argv[2] ?? 480), Number(process.argv[3] ?? 270)];
  const L = load({ plants, bare: true }), old = load({ bare: true }), read = load({ bare: true });
  for (const l of [L, old, read]) l.FIN.READ.on = true;
  L.PAPER.on = old.PAPER.on = true;
  O = L.PAPERS.OPEN;
  const mid = (a, at = 0.5) => { const s = a.slice().sort((p, q) => p - q); return +s[Math.floor(s.length * at)].toFixed(2); };
  const rows = [];
  const only = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : [0, 1, 2, 3, 4, 5];
  const w0 = W, h0 = HH;
  for (const [kind, nth, away, way] of [['temperate', 0, 1.012, 'drag'], ['temperate', 0, 1.05, 'drag'], ['temperate', 0, 2.2, 'drag'], ['desert', 4, 1.012, 'drag'], ['desert', 4, 1.5, 'drag'], ['temperate', 0, 1.006, 'down']].filter((_, n) => only.includes(n))) {
    const conf = { kind, nth, away, path: way, frames: way === 'down' ? 150 : 90, skip: way === 'down' ? 0 : 40, W: w0, H: h0, clouds: false };
    const times = [];
    let sum = 0;
    const out = new Uint32Array(w0 * h0);
    bakes = 0; bakeMs = 0;
    globalThis.STEADY = (v, c) => { asks = 0; const b = bakeMs; c.relief = O.reliefOf(v.world); if (times.length === 0) for (let n = 0; n < INKS.length; n += 1) { const haze = n & 31, k = n >> 5, wet = O.WATER[(k >> 2) / INK_TINTS | 0]; let q = v.pal[((k >> 2) / INK_TINTS | 0) * 4 + 2] ?? 0; q = O.cool(q, k & 2 ? 1 : wet ? 0 : 0.1 * ((k >> 2) & 1)); INKS[n] = c.blend(q, 0xffd8a8a0, haze / 45) | 0; } out.fill(0xff806050); const t = performance.now(); draw(v, c, w0, h0, out); times.push(performance.now() - t - (bakeMs - b)); sum += asks; if (performance.now() - t > 5000) throw new Error('a picture took 5 s'); };
    fly(L, conf, () => {});
    globalThis.STEADY = undefined;
    if (process.argv[4]) { require('node:fs').mkdirSync(process.argv[4], { recursive: true }); require('node:fs').appendFileSync(process.argv[4] + '/lean2.rgba', Buffer.from(out.buffer)); }
    const whole = (l) => { const T0 = l.T.terrainDraw, tt = []; l.T = { ...l.T, terrainDraw: (...a) => { const t = performance.now(); const o = T0(...a); tt.push(performance.now() - t); return o; } }; fly(l, conf, () => {}); l.T = { ...l.T, terrainDraw: T0 }; return tt.slice(way === 'down' ? 20 : -60); };
    const mine = times.slice(way === 'down' ? 20 : -60), a = whole(old), b = whole(read);
    rows.push({ view: `${kind} ${away} ${way}`, 'questions': Math.round(sum / times.length), 'maps drawn: mid / 95%': `${mid(mine)} / ${mid(mine, 0.95)}`, 'a map baked, ms': +(bakeMs / Math.max(1, bakes)).toFixed(2), maps: bakes, "today's paper": `${mid(a)} / ${mid(a, 0.95)}`, readable: `${mid(b)} / ${mid(b, 0.95)}` });
  }
  console.table(rows);
}
