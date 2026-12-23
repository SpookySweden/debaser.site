// THE NET LAID ON THE LAND, not on the screen: the land's own tiles, sixteen patches a side, from the nearest to the farthest. A patch with no edge in it is one flat piece of paper: a few corners set down and filled.
// One with an edge in it is looked at place by place (four by four). Each column of the picture is filled upward once, so what is nearer hides what is behind and a rise of the land is a wall.
//   node Temp/paper-steady/net.cjs W H [outdir]     timed beside today's paper and the readable ground, in turns, on one machine
const { load, fly } = require('../terrain-readable/lib.cjs');
const { plants } = require('./cured.cjs');
const N = 65, S = 16, HAZES = 32, TINTS = 8;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
let O = null, V = null, C = null;
const COUNT = { tiles: 0, flat: 0, cut: 0, bits: 0, baked: 0, bakeMs: 0 };
const INKS = new Int32Array(64 * TINTS * 4 * HAZES);
const BAKED = new WeakMap();
/** What a tile keeps for the drawing, worked out once (a helper's work): where its places lie, its height and its parent's at each, how wet, and of each patch the least and most of both and whether it is all of a kind. */
function netOf(t) {
  const s = O.sheetOf(V.wt, t, O.FAMILY, V.frame, V.clock);
  let b = BAKED.get(s);
  if (b !== undefined) return b;
  const from = performance.now();
  const at = new Float32Array(N * N * 3), H = s.height, F = s.pool, up = new Float32Array(N * N), upWet = new Float32Array(N * N), wet = Float32Array.from(F), shade = new Uint8Array(N * N);
  const f = FACES[t.face], o = t.parent, os = o === null ? s : O.sheetOf(V.wt, o, O.FAMILY, V.frame, V.clock);
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const a = t.a0 + (i / 64) * t.side, c = t.b0 + (j / 64) * t.side, l = 1 / Math.sqrt(1 + a * a + c * c);
    at[k * 3] = (f[0] + a * f[3] + c * f[6]) * l; at[k * 3 + 1] = (f[1] + a * f[4] + c * f[7]) * l; at[k * 3 + 2] = (f[2] + a * f[5] + c * f[8]) * l;
    if (o === null) { up[k] = H[k]; upWet[k] = F[k]; } else {
      const u = Math.min(63.999, ((a - o.a0) / o.side) * 64), w = Math.min(63.999, ((c - o.b0) / o.side) * 64), x = u - (u | 0), y = w - (w | 0), q = (w | 0) * N + (u | 0);
      const P = os.height, G = os.pool;
      up[k] = (P[q] * (1 - x) + P[q + 1] * x) * (1 - y) + (P[q + N] * (1 - x) + P[q + N + 1] * x) * y;
      upWet[k] = (G[q] * (1 - x) + G[q + 1] * x) * (1 - y) + (G[q + N] * (1 - x) + G[q + N + 1] * x) * y;
    }
    shade[k] = O.castAt(t, a, c, 1, V.clock) > H[k] + 0.05 ? 1 : 0;
  }
  let q = t;
  for (let n = 0; n < 2 && q.parent !== null; n += 1) q = q.parent;
  const R = q.rise ?? O.risesOf(q);
  // (Per patch: least and most height, wet all through 1, dry 2, both 0, one kind or 255, one shade or 255, how steep it lies broadly.)
  const low = new Float32Array(S * S), top = new Float32Array(S * S), how = new Uint8Array(S * S), kind = new Uint8Array(S * S), dark = new Uint8Array(S * S), broad = new Float32Array(S * S);
  let most = 0;
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let lo = 99, hi = -99, wl = 999, wh = -1, k1 = s.kind[(j * 4 + 1) * N + i * 4 + 1], d1 = shade[(j * 4 + 1) * N + i * 4 + 1];
    for (let y = 0; y <= 4; y += 1) for (let x = 0; x <= 4; x += 1) {
      const k = (j * 4 + y) * N + i * 4 + x;
      lo = Math.min(lo, H[k], up[k]); hi = Math.max(hi, H[k], up[k]); wl = Math.min(wl, F[k], upWet[k]); wh = Math.max(wh, F[k], upWet[k]);
      if (s.kind[k] !== k1) k1 = 255;
      if (shade[k] !== d1) d1 = 255;
    }
    low[p] = lo; top[p] = hi; how[p] = wl > 127 ? 1 : wh <= 127 ? 2 : 0; kind[p] = k1; dark[p] = d1;
    if (hi > most) most = hi;
    const a = t.a0 + ((i + 0.5) / S) * t.side, c = t.b0 + ((j + 0.5) / S) * t.side, u = Math.min(15, (((a - q.a0) / q.side) * 16) | 0), w = Math.min(15, (((c - q.b0) / q.side) * 16) | 0);
    broad[p] = Math.max(1e-6, R[w * 17 + u]);
  }
  const m = (32 * N + 32) * 3;
  const r = Math.hypot(at[0] - at[m], at[1] - at[m + 1], at[2] - at[m + 2]);
  const r2 = Math.max(r, Math.hypot(at[64 * 3] - at[m], at[64 * 3 + 1] - at[m + 1], at[64 * 3 + 2] - at[m + 2]));
  b = { at, h: H, up, wet, upWet, shade, k: s.kind, low, top, how, kind, dark, broad, most, x: at[m], y: at[m + 1], z: at[m + 2], r: r2 * 1.02, level: t.level, t };
  BAKED.set(s, b);
  COUNT.baked += 1;
  COUNT.bakeMs += performance.now() - from;
  return b;
}
// The picture's numbers.
let W = 0, HH = 0, px = null, lift = 0, above = false;
const CAM = new Float64Array(16);
let rowOf = new Int32Array(0), foot = new Float32Array(0);
const TAB = 2048, tL = new Float32Array(TAB + 2), tLong = new Float32Array(TAB + 2), tTall = new Float32Array(TAB + 2), tHaze = new Uint8Array(TAB + 2);
const POWER = Float64Array.from({ length: 24 }, (_, n) => 2 ** (n - 20));
let near = 0, tk = 0, dMost = 0;
/** Corners set down on the screen: x, y each. */
const XY = new Float64Array(8);
const darker = (c) => 0xff000000 | (((((c & 0xff00ff) * 5) >>> 3) & 0xff00ff) | ((((c & 0xff00) * 5) >>> 3) & 0xff00));
/** One flat four-cornered piece, z high, its corners the places a b c d of the net (round it in order). */
function piece(A, a, b, c, d, z, ink) {
  const up = 1 + z * lift, M = CAM;
  let x0 = 1e9, x1 = -1e9;
  for (let n = 0; n < 4; n += 1) {
    const q = n === 0 ? a : n === 1 ? b : n === 2 ? c : d;
    const x = A[q] * up - M[0], y = A[q + 1] * up - M[1], zz = A[q + 2] * up - M[2];
    let f = x * M[9] + y * M[10] + zz * M[11];
    if (f < 1e-7) f = 1e-7;
    const sx = (x * M[3] + y * M[4] + zz * M[5]) / f * M[12] + M[13], sy = (x * M[6] + y * M[7] + zz * M[8]) / f * M[12] + M[14];
    XY[n * 2] = sx; XY[n * 2 + 1] = sy;
    if (sx < x0) x0 = sx;
    if (sx > x1) x1 = sx;
  }
  let from = Math.ceil(x0), to = Math.ceil(x1) - 1;
  if (from < 0) from = 0;
  if (to >= W) to = W - 1;
  if (from > to) return;
  // Its upper and lower edge over each column.
  for (let n = from; n <= to; n += 1) { TOP[n] = 1e9; LOW[n] = -1e9; }
  for (let n = 0; n < 4; n += 1) {
    let ax = XY[n * 2], ay = XY[n * 2 + 1], bx = XY[(n * 2 + 2) & 7], by = XY[(n * 2 + 3) & 7];
    if (ax > bx) { let s = ax; ax = bx; bx = s; s = ay; ay = by; by = s; }
    let i = Math.ceil(ax), e = Math.ceil(bx) - 1;
    if (i < from) i = from;
    if (e > to) e = to;
    if (i > e) continue;
    const g = (by - ay) / (bx - ax);
    for (let y = ay + (i - ax) * g; i <= e; i += 1, y += g) { if (y < TOP[i]) TOP[i] = y; if (y > LOW[i]) LOW[i] = y; }
  }
  if (above) {
    for (let x = from; x <= to; x += 1) {
      let y = Math.ceil(TOP[x]), e = Math.ceil(LOW[x]) - 1;
      if (y < 0) y = 0;
      if (e >= HH) e = HH - 1;
      for (let i = y * W + x; y <= e; y += 1, i += W) px[i] = ink;
    }
    return;
  }
  for (let x = from; x <= to; x += 1) {
    let r = rowOf[x], i = r * W + x;
    if (z > foot[x] + 1e-5) {
      let e = Math.ceil(LOW[x]);
      if (e < 0) e = 0;
      const wall = darker(ink);
      for (; r >= e; r -= 1, i -= W) px[i] = wall;
    }
    foot[x] = z;
    let e = Math.ceil(TOP[x]);
    if (e < 0) e = 0;
    for (; r >= e; r -= 1, i -= W) px[i] = ink;
    rowOf[x] = r;
  }
}
let TOP = new Float64Array(0), LOW = new Float64Array(0);
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** Whether a ball about a place can be in the picture at all. */
function seen(x, y, z, r) {
  const M = CAM, dx = x - M[0], dy = y - M[1], dz = z - M[2];
  const f = dx * M[9] + dy * M[10] + dz * M[11];
  if (f < -r) return false;
  const a = dx * M[3] + dy * M[4] + dz * M[5], b = dx * M[6] + dy * M[7] + dz * M[8];
  // (The sides, and the top; the foot by how much land can stand up into it.)
  const kx = (W / 2) / M[12], ky = (HH / 2) / M[12], lx = Math.sqrt(1 + kx * kx), ly = Math.sqrt(1 + ky * ky);
  return Math.abs(a) - kx * f <= r * lx && -b - ky * f <= r * ly && b - ky * f <= (r + 1.35 * lift) * ly;
}
function visit(t) {
  const n0 = t.level;
  // (Where it lies, without its net: by the middle of its square.)
  const f = FACES[t.face], a = t.a0 + t.side / 2, c = t.b0 + t.side / 2, l0 = 1 / Math.sqrt(1 + a * a + c * c);
  const x = (f[0] + a * f[3] + c * f[6]) * l0, y = (f[1] + a * f[4] + c * f[7]) * l0, z = (f[2] + a * f[5] + c * f[8]) * l0, r = t.side * 0.72 * l0 + 1e-6;
  if (n0 > 0 && !seen(x, y, z, r * 1.1)) return;
  const M = CAM, dx = x - M[0], dy = y - M[1], dz = z - M[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (d - r > dMost) return;
  const dn = d - r > near ? d - r : near, n = Math.min(TAB, (Math.sqrt(dn - near) * tk) | 0);
  if (tL[n] >= n0 + 1 && n0 < 13) {
    // Its four quarters, the nearest first: by which side of its middle lines we stand over.
    const e = M[15] === t.face ? [HERE[1] >= a ? 1 : 0, HERE[2] >= c ? 1 : 0] : [0, 0].map((_, q) => { const w = q === 0 ? 3 : 6; return (M[0] - x) * f[w] + (M[1] - y) * f[w + 1] + (M[2] - z) * f[w + 2] > 0 ? 1 : 0; });
    const order = [e[0] + e[1] * 2, (1 - e[0]) + e[1] * 2, e[0] + (1 - e[1]) * 2, (1 - e[0]) + (1 - e[1]) * 2];
    let ready = true;
    for (let q = 0; q < 4; q += 1) {
      const k = t.children[q];
      if (k === null || k.asked) { ready = false; C.finest(V.wt, t.face, t.a0 + ((q & 1) + 0.5) * t.side / 2, t.b0 + ((q >> 1) + 0.5) * t.side / 2, n0 + 1, V.frame); }
    }
    if (ready) { for (const q of order) { t.children[q].used = V.frame; visit(t.children[q]); } return; }
  }
  tile(netOf(t));
}
const HERE = [0, 0, 0];
function tile(b) {
  COUNT.tiles += 1;
  const M = CAM, A = b.at, { t, level } = b, f = FACES[t.face];
  // From the near corner on, along each side.
  const side = (w, at0, half) => (M[15] === t.face ? HERE[w === 3 ? 1 : 2] >= half : (M[0] - b.x) * f[w] + (M[1] - b.y) * f[w + 1] + (M[2] - b.z) * f[w + 2] > 0);
  // (Standing over the tile itself: out from where we stand, both ways.)
  const over = M[15] === t.face, u0 = over ? Math.floor(((HERE[1] - t.a0) / t.side) * S) : side(3, t.a0, t.a0 + t.side / 2) ? S : -1, v0 = over ? Math.floor(((HERE[2] - t.b0) / t.side) * S) : side(6, t.b0, t.b0 + t.side / 2) ? S : -1;
  for (let jn = 0; jn < S; jn += 1) {
    const j = v0 < 0 ? jn : v0 >= S ? S - 1 - jn : jn <= v0 ? v0 - jn : jn;
    for (let im = 0; im < S; im += 1) {
      const i = u0 < 0 ? im : u0 >= S ? S - 1 - im : im <= u0 ? u0 - im : im;
      const p = j * S + i, k = (j * 4 * N + i * 4) * 3, mid = ((j * 4 + 2) * N + i * 4 + 2) * 3;
      const x = A[mid] - M[0], y = A[mid + 1] - M[1], z = A[mid + 2] - M[2];
      const fw = x * M[9] + y * M[10] + z * M[11];
      const d = Math.sqrt(x * x + y * y + z * z), n = Math.min(TAB, (Math.sqrt(d > near ? d - near : 0) * tk) | 0);
      const reach = b.r * 0.09;
      if (fw < -reach) continue;
      const sx = (x * M[3] + y * M[4] + z * M[5]) / Math.max(fw, 1e-7) * M[12] + M[13], pad = reach / Math.max(fw, 1e-7) * M[12] + 1;
      if (sx < -pad || sx > W + pad) continue;
      const g = tL[n] - level, m = smooth((g - 0.2) / 0.6);
      const st = 10 / (1 / (b.broad[p] * tLong[n]) + tTall[n]), L = Math.min(-2.01, 0.5 * Math.log2(FLOOR2 + st * st)), whole = Math.floor(L), thin = POWER[whole + 20];
      const rr = smooth((0.9 - (L - whole)) * 1.25);
      const how = b.how[p], lo = Math.floor((b.low[p] + 8) / thin), hi = Math.floor((b.top[p] + 8) / thin);
      const K = b.kind[p], D = b.dark[p];
      if (K !== 255 && D !== 255 && (how === 1 || (how === 2 && lo === hi))) {
        COUNT.flat += 1;
        const zz = how === 1 ? -0.02 : Math.max(0, ((lo & 1) === 0 ? lo : lo - 1 + rr) * thin - 8);
        piece(A, k, k + 12, k + 12 + 12 * N, k + 12 * N, zz, INKS[((((K & 63) * TINTS + (how === 1 ? 0 : (lo >> 1) & 7)) << 2 | D << 1) << 5) | tHaze[n]]);
        continue;
      }
      COUNT.cut += 1;
      const { h, up, wet, upWet } = b;
      for (let yn = 0; yn < 4; yn += 1) {
        const y1 = v0 < 0 || (over && j > v0) ? yn : 3 - yn;
        // (Places side by side on one sheet are one piece.)
        let was = -1, wz = 0, wi = 0, start = 0, last = 0;
        for (let xn = 0; xn < 4; xn += 1) {
          const x1 = u0 < 0 || (over && i > u0) ? xn : 3 - xn;
          const q = (j * 4 + y1) * N + i * 4 + x1;
          const w1 = (wet[q] + wet[q + 1] + wet[q + N] + wet[q + N + 1]) * m + (upWet[q] + upWet[q + 1] + upWet[q + N] + upWet[q + N + 1]) * (1 - m);
          const kd = b.k[q] & 63, dk = b.shade[q];
          let zz, ink;
          if (w1 > 510) { zz = -0.02; ink = INKS[((kd * TINTS) << 2 | dk << 1) << 5 | tHaze[n]]; } else {
            const h1 = ((h[q] + h[q + 1] + h[q + N] + h[q + N + 1]) * m + (up[q] + up[q + 1] + up[q + N] + up[q + N + 1]) * (1 - m)) * 0.25, s1 = Math.floor((h1 + 8) / thin);
            zz = ((s1 & 1) === 0 ? s1 : s1 - 1 + rr) * thin - 8;
            if (zz < 0) zz = 0;
            ink = INKS[((kd * TINTS + ((s1 >> 1) & 7)) << 2 | dk << 1) << 5 | tHaze[n]];
          }
          if (was >= 0 && zz === wz && ink === wi) { last = x1; continue; }
          if (was >= 0) bits(A, j * 4 + y1, i * 4 + (start < last ? start : last), i * 4 + (start < last ? last : start) + 1, wz, wi);
          was = 1; wz = zz; wi = ink; start = last = x1;
        }
        bits(A, j * 4 + y1, i * 4 + (start < last ? start : last), i * 4 + (start < last ? last : start) + 1, wz, wi);
      }
    }
  }
}
let FLOOR2 = 0;
function bits(A, y, x0, x1, z, ink) { COUNT.bits += 1; const a = (y * N + x0) * 3, b = (y * N + x1) * 3; piece(A, a, b, b + 3 * N, a + 3 * N, z, ink); }
function draw(v, c, w, h, out) {
  V = v; C = c; W = w; HH = h; px = out; lift = c.lift;
  if (rowOf.length < W) { rowOf = new Int32Array(W); foot = new Float32Array(W); TOP = new Float64Array(W); LOW = new Float64Array(W); }
  const { CE, M, D } = c;
  for (let o = 0; o < 12; o += 3) { CAM[o] = M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2]; CAM[o + 1] = M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2]; CAM[o + 2] = M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]; }
  CAM[12] = c.r / c.camK; CAM[13] = c.cx - 0.5; CAM[14] = c.cy - 0.5;
  FLOOR2 = (0.04 * c.relief) ** 2;
  near = Math.max(1e-6, D - 1 - 0.6 * lift);
  const horizon = Math.sqrt(D * D - 1);
  dMost = horizon + Math.sqrt(2 * 1.35 * lift);
  tk = TAB / Math.sqrt(dMost - near);
  for (let n = 0; n <= TAB + 1; n += 1) {
    const d = near + (n / tk) ** 2, facing = Math.min(1, Math.max(0, (D * D - 1 - d * d) / (2 * d))), wide = d / CAM[12], long = wide / Math.max(0.04, facing);
    tL[n] = Math.max(0, Math.log2(0.125 / (1.2 * c.READ_APART * (wide / Math.sqrt(Math.max(0.12, facing))))) - 1 - Math.max(0, Math.min(1.2, 0.4 * (Math.log2(long / wide) - 1.2))));
    tLong[n] = long; tTall[n] = (lift / wide) * Math.sqrt(Math.max(0, 1 - facing * facing));
    tHaze[n] = Math.min(HAZES - 1, ((d - near) / (horizon - near)) * HAZES) | 0;
  }
  // The place we stand over: its face, and where on it. Faces from the nearest.
  const m = [CAM[0] / D, CAM[1] / D, CAM[2] / D];
  const dots = FACES.map((f, n) => [m[0] * f[0] + m[1] * f[1] + m[2] * f[2], n]).sort((p, q) => q[0] - p[0]);
  const f = FACES[dots[0][1]], q = dots[0][0];
  CAM[15] = dots[0][1];
  HERE[1] = (m[0] * f[3] + m[1] * f[4] + m[2] * f[5]) / q; HERE[2] = (m[0] * f[6] + m[1] * f[7] + m[2] * f[8]) / q;
  // (Seen from above, the ground under us is in the picture: nothing hides anything there but by a cell, and each piece fills its own.)
  const fw = -(m[0] * CAM[9] + m[1] * CAM[10] + m[2] * CAM[11]), dn = -(m[0] * CAM[6] + m[1] * CAM[7] + m[2] * CAM[8]);
  above = fw > 0 && (dn / fw) * CAM[12] + CAM[14] < HH + 2;
  rowOf.fill(HH - 1, 0, W);
  foot.fill(9, 0, W);
  for (const [dot, n] of dots) if (dot > -0.75) visit(V.wt.roots[n]);
}
module.exports = { draw };
if (require.main === module) {
  [W, HH] = [Number(process.argv[2] ?? 480), Number(process.argv[3] ?? 270)];
  const w0 = W, h0 = HH;
  const L = load({ plants, bare: true }), old = load({ bare: true }), read = load({ bare: true });
  for (const l of [L, old, read]) l.FIN.READ.on = true;
  L.PAPER.on = old.PAPER.on = true;
  O = L.PAPERS.OPEN;
  const mid = (a, at = 0.5) => { const s = a.slice().sort((p, q) => p - q); return +s[Math.floor(s.length * at)].toFixed(2); };
  const rows = [], only = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : [0, 1, 2, 3, 4, 5];
  for (const [kind, nth, away, way] of [['temperate', 0, 1.012, 'drag'], ['temperate', 0, 1.05, 'drag'], ['temperate', 0, 2.2, 'drag'], ['desert', 4, 1.012, 'drag'], ['desert', 4, 1.5, 'drag'], ['temperate', 0, 1.006, 'down']].filter((_, n) => only.includes(n))) {
    const down = way === 'down', conf = { kind, nth, away, path: way, frames: down ? 150 : 90, skip: down ? 0 : 40, W: w0, H: h0, clouds: false };
    const times = [], out = new Uint32Array(w0 * h0);
    let inked = false;
    for (const k of Object.keys(COUNT)) COUNT[k] = 0;
    globalThis.STEADY = (v, c) => {
      c.relief = O.reliefOf(v.world);
      if (!inked) { inked = true; for (let n = 0; n < INKS.length; n += 1) { const k = n >> 7, b = (k / TINTS) | 0; let q = O.INK.length > (b * O.TINTS + 3) * O.PARTS && b < 40 ? O.inkOf(v, (b * O.TINTS + (O.WATER[b] ? 0 : 1 + (k & 7) % 6)) * O.PARTS) : 0; if ((n >> 6) & 1) q = O.cool(q, 1); INKS[n] = c.blend(q, 0xffe0a8a0, (n & 31) / 60) | 0; } }
      out.fill(0xffc09080);
      const b = COUNT.bakeMs, t = performance.now();
      draw(v, c, w0, h0, out);
      const took = performance.now() - t - (COUNT.bakeMs - b);
      if (took > 5000) throw new Error('a picture took 5 s');
      times.push(took);
    };
    fly(L, conf, () => {});
    globalThis.STEADY = undefined;
    if (process.argv[4]) { require('node:fs').mkdirSync(process.argv[4], { recursive: true }); require('node:fs').appendFileSync(process.argv[4] + '/net.rgba', Buffer.from(out.buffer)); }
    const whole = (l) => { const T0 = l.T.terrainDraw, tt = []; l.T = { ...l.T, terrainDraw: (...a) => { const t = performance.now(); const o = T0(...a); tt.push(performance.now() - t); return o; } }; fly(l, conf, () => {}); l.T = { ...l.T, terrainDraw: T0 }; return tt.slice(down ? 20 : -60); };
    const mine = times.slice(down ? 20 : -60), a = whole(old), b = whole(read), per = (k) => Math.round(COUNT[k] / times.length);
    rows.push({ view: `${kind} ${away} ${way}`, tiles: per('tiles'), 'flat patches': per('flat'), 'cut ones': per('cut'), pieces: per('bits'), 'THE NET, ms: mid / 95%': `${mid(mine)} / ${mid(mine, 0.95)}`, 'baked once, ms a tile': +(COUNT.bakeMs / Math.max(1, COUNT.baked)).toFixed(2), "today's paper, whole": `${mid(a)} / ${mid(a, 0.95)}`, 'readable, whole': `${mid(b)} / ${mid(b, 0.95)}` });
  }
  console.table(rows);
}
