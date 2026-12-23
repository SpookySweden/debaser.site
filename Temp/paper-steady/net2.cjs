// THE NET LAID ON THE LAND. The land's own tiles, sixteen patches a side, from the nearest to the farthest. A patch with no edge in it is one flat piece of paper; one with an edge is snipped straight through where the
// edge crosses its sides. Where an edge lies is a place on the land: nothing here asks how the picture's cells fall. Each column of the picture is filled upward once, so what is nearer hides what is behind it, and a
// rise of the land is a wall.
//   node Temp/paper-steady/net2.cjs W H [outdir]     timed beside today's paper and the readable ground, in turns, on one machine; as a plant of run.cjs (`net2`) it is flown and measured
const { load, fly } = require('../terrain-readable/lib.cjs');
const { plants } = require('./cured.cjs');
const N = 65, S = 16;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const SET = { rows: 10, floor: 0.04, flat: 0.5, cap: 1.6, straight: 0.25, fine: -1, sunny: 1.17, shady: 0.68, steeper: 6 };
for (const p of (process.env.SET ?? '').split(',').filter(Boolean)) { const [k, x] = p.split(':'); SET[k] = Number(x); }
let O = null, V = null, C = null;
const COUNT = { tiles: 0, asked: 0, hidden: 0, flat: 0, snipped: 0, pieces: 0, baked: 0, bakeMs: 0 };
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const BAKED = new WeakMap();
/** What a tile keeps for the drawing, worked out once (a helper's work). */
function netOf(t) {
  const s = O.sheetOf(V.wt, t, O.FAMILY, V.frame, V.clock);
  let b = BAKED.get(s);
  if (b !== undefined && b.cast === t.cast) return b;
  const from = performance.now();
  const at = b?.at ?? new Float32Array(N * N * 3), H = s.height, F = s.pool, up = new Float32Array(N * N), upWet = new Float32Array(N * N), over = new Float32Array(N * N), light = new Float32Array(N * N);
  const f = FACES[t.face], o = t.parent, os = o === null ? s : O.sheetOf(V.wt, o, O.FAMILY, V.frame, V.clock);
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const a = t.a0 + (i / 64) * t.side, c = t.b0 + (j / 64) * t.side, l = 1 / Math.sqrt(1 + a * a + c * c);
    at[k * 3] = (f[0] + a * f[3] + c * f[6]) * l; at[k * 3 + 1] = (f[1] + a * f[4] + c * f[7]) * l; at[k * 3 + 2] = (f[2] + a * f[5] + c * f[8]) * l;
    if (o === null) { up[k] = H[k]; upWet[k] = F[k]; } else {
      const u = Math.min(63.999, ((a - o.a0) / o.side) * 64), w = Math.min(63.999, ((c - o.b0) / o.side) * 64), x = u - (u | 0), y = w - (w | 0), q = (w | 0) * N + (u | 0), P = os.height, G = os.pool;
      up[k] = (P[q] * (1 - x) + P[q + 1] * x) * (1 - y) + (P[q + N] * (1 - x) + P[q + N + 1] * x) * y;
      upWet[k] = (G[q] * (1 - x) + G[q + 1] * x) * (1 - y) + (G[q + N] * (1 - x) + G[q + N + 1] * x) * y;
    }
    over[k] = Math.max(-0.2, Math.min(0.2, O.castAt(t, a, c, 1, V.clock) - Math.max(0, H[k]) - 0.03));
  }
  let q = t;
  for (let n = 0; n < 3 && q.parent !== null; n += 1) q = q.parent;
  const R = q.rise ?? O.risesOf(q), SL = q.slope;
  // THE LIGHT the land's own broad slope has there, over what level ground has: the sun never taken higher than 40 degrees, the relief steeper the farther off this map is made for (PAPER FITS 3a).
  const cellOf = (t.side / 16) / (2 * C.READ_APART), steeper = 1 + (SET.steeper - 1) * smooth((Math.log2(cellOf / 4e-4)) / 3);
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const a = t.a0 + (i / 64) * t.side, c = t.b0 + (j / 64) * t.side, u = Math.min(15.999, ((a - q.a0) / q.side) * 16), w = Math.min(15.999, ((c - q.b0) / q.side) * 16), x = u - (u | 0), y = w - (w | 0), g = (w | 0) * 17 + (u | 0);
    const X = at[k * 3], Y = at[k * 3 + 1], Z = at[k * 3 + 2], mu = X * V.Px + Y * V.Py + Z * V.Pz, out = 1 / Math.sqrt(Math.max(4e-4, 1 - mu * mu));
    let to = 0;
    for (let n = 0; n < 3; n += 1) { const e = ((n === 0 ? V.Px : n === 1 ? V.Py : V.Pz) - mu * at[k * 3 + n]) * out; to += e * ((SL[g * 3 + n] * (1 - x) + SL[g * 3 + 3 + n] * x) * (1 - y) + (SL[(g + 17) * 3 + n] * (1 - x) + SL[(g + 18) * 3 + n] * x) * y); }
    const s = Math.min(0.64, Math.max(0.1, mu)), slope = -to * C.lift * steeper;
    light[k] = (1 + slope * Math.sqrt(1 - s * s) / s) / Math.sqrt(1 + slope * slope);
  }
  const n2 = S * S, low = new Float32Array(n2), top = new Float32Array(n2), how = new Uint8Array(n2), kind = new Uint8Array(n2), edges = new Uint8Array(n2), wetKind = new Uint8Array(n2), broad = new Float32Array(n2), lie = new Float32Array(n2 * 3), bend = new Float32Array(n2);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let lo = 99, hi = -99, wl = 999, wh = -1, ol = 9, oh = -9, ll = 9, lh = -9, wk = O.SHELF;
    const m = (j * 4 + 2) * N + i * 4 + 2, votes = {};
    let kd = s.kind[m], best = 0, all = true;
    const c0 = j * 4 * N + i * 4, c1 = c0 + 4, c2 = c0 + 4 * N, c3 = c2 + 4;
    let off = 0;
    for (let y = 0; y <= 4; y += 1) for (let x = 0; x <= 4; x += 1) {
      const k = (j * 4 + y) * N + i * 4 + x;
      lo = Math.min(lo, H[k], up[k]); hi = Math.max(hi, H[k], up[k]); wl = Math.min(wl, F[k], upWet[k]); wh = Math.max(wh, F[k], upWet[k]);
      ol = Math.min(ol, over[k]); oh = Math.max(oh, over[k]); ll = Math.min(ll, light[k]); lh = Math.max(lh, light[k]);
      if (O.WATER[s.kind[k]] !== 1) { const v = (votes[s.kind[k]] = (votes[s.kind[k]] ?? 0) + 1); if (v > best) { best = v; kd = s.kind[k]; } } else wk = s.kind[k];
      if (s.kind[k] !== s.kind[m]) all = false;
      const u = x / 4, w = y / 4;
      off = Math.max(off, Math.abs(H[k] - ((H[c0] * (1 - u) + H[c1] * u) * (1 - w) + (H[c2] * (1 - u) + H[c3] * u) * w)), Math.abs(up[k] - ((up[c0] * (1 - u) + up[c1] * u) * (1 - w) + (up[c2] * (1 - u) + up[c3] * u) * w)));
    }
    low[p] = lo; top[p] = hi; how[p] = wl > 127 ? 1 : wh <= 127 ? 2 : 0; kind[p] = all ? s.kind[m] : best > 0 ? kd | 128 : s.kind[m]; edges[p] = (ol > 0 ? 1 : 0) | (oh > 0 && ol <= 0 ? 2 : 0) | (lh < SET.shady ? 4 : ll > SET.sunny ? 8 : ll < SET.shady || lh > SET.sunny ? 16 : 0); wetKind[p] = wk; bend[p] = off;
    const a = t.a0 + ((i + 0.5) / S) * t.side, c = t.b0 + ((j + 0.5) / S) * t.side, u = Math.min(15.999, ((a - q.a0) / q.side) * 16), w = Math.min(15.999, ((c - q.b0) / q.side) * 16), x = u - (u | 0), y = w - (w | 0), k = (w | 0) * 17 + (u | 0);
    const read4 = (A, st, o2) => (A[k * st + o2] * (1 - x) + A[(k + 1) * st + o2] * x) * (1 - y) + (A[(k + 17) * st + o2] * (1 - x) + A[(k + 18) * st + o2] * x) * y;
    broad[p] = Math.max(1e-6, read4(R, 1, 0));
    for (let n = 0; n < 3; n += 1) lie[p * 3 + n] = read4(SL, 3, n);
  }
  b = { at, h: H, up, wet: F, upWet, over, light, k: s.kind, low, top, how, kind, edges, wetKind, broad, lie, bend, level: t.level, t, cast: t.cast };
  BAKED.set(s, b);
  COUNT.baked += 1;
  COUNT.bakeMs += performance.now() - from;
  return b;
}
// ---- the picture's numbers
let W = 0, HH = 0, px = null, zb = null, lift = 0, above = false, near = 0, tk = 0, dMost = 0, horizon = 0, FLOOR2 = 0;
const CAM = new Float64Array(16), HERE = [0, 0, 0];
let rowOf = new Int32Array(0), foot = new Float32Array(0), TOP = new Float64Array(0), LOW = new Float64Array(0);
const TAB = 2048, tL = new Float32Array(TAB + 2), tLong = new Float32Array(TAB + 2), tTall = new Float32Array(TAB + 2), tPart = new Float32Array(TAB + 2);
const POWER = Float64Array.from({ length: 24 }, (_, n) => 2 ** (n - 20));
// ---- a patch's inks, mixed when first asked for: its sheet by its height, its wall, each in the sun and in the shade; night, dusk and haze by the patch
const INK = { kind: 0, tone: 0, bare: 0, mu: 1, part: 0, gi: 0, n: 0 };
/** lit: 0 plain, 1 sunlit, 2 turned away or in a shadow: one tone, so that they join into one shape. */
const last = (c, lit) => (lit === 1 ? C.blend(c, V.white, 0.2 * O.shadeBy(INK.mu)) : lit === 2 ? O.cool(c, O.shadeBy(INK.mu)) : c);
const kindOf = (kind, h, mu) => { const b = O.BEDS_FROM / O.TINTS / O.PARTS / 2; return O.LIKE[kind < b && O.WATER[kind] === 0 && (O.HUE.by ? h + 8 < O.HUE.at === O.HUE.below : O.shareAt(O.hueOf(V.world), h, mu) > 0.5) ? kind + b : kind]; };
function finish(c, kind, tone) {
  const { mu, part } = INK, cc = C;
  if (mu < V.lowFrom) {
    if (mu < cc.NIGHT_TO + cc.NIGHT_SPAN) {
      const night = cc.starIn > 0 ? cc.blend(cc.nightPal[kind], cc.starPal[kind * cc.STARS + Math.min(cc.STARS - 1, tone)], cc.starIn) : cc.nightPal[kind];
      c = cc.blend(night, c, (mu - cc.NIGHT_TO) / cc.NIGHT_SPAN);
    }
    if (cc.thick > 0 && mu > -cc.DUSK_HALF) c = cc.blend(c, cc.dusk, 0.32 * (1 - Math.abs(mu) / cc.DUSK_HALF) * cc.duskK);
  }
  return part > 0.004 ? cc.veil(c, cc.hazeAt(INK.gi, mu, Math.max(0.04, part)), part) | 0 : c | 0;
}
const raw = (at) => { const c = O.INK[at]; return c !== 0 ? c : O.inkOf(V, at); };
const T5 = (sheet, lit, dark, tone) => (tone >= 0 ? C.blend(sheet, lit, tone / 2) : C.blend(sheet, dark, -tone / 2));
/** what: 0 a sheet, 1 its wall, 2 water; at: a sheet's tint or a water's, or a wall's bed; shaded. */
function inkFor(what, at, shaded) {
  const key = ((what << 7) | (at << 2) | shaded) + 1, kp = PATCH_INK;
  for (let n = 0; n < kp.n; n += 1) if (kp.key[n] === key) return kp.ink[n];
  const { kind, tone, bare } = INK;
  let c;
  if (what === 0 || what === 2) c = raw((kind * O.TINTS + at) * O.PARTS);
  else if (bare > 0) { const b0 = O.BEDS_FROM + at * O.TINTS * O.PARTS; c = T5(raw(b0), raw(b0 + 1), raw(b0 + 2), tone); if (bare < 1) { const b1 = (kind * O.TINTS + 3) * O.PARTS; c = C.blend(T5(raw(b1), raw(b1 + 1), raw(b1 + 2), tone), c, bare); } }
  else { const b0 = (kind * O.TINTS + 3) * O.PARTS; c = T5(raw(b0), raw(b0 + 1), raw(b0 + 2), tone); }
  c = finish(last(c, shaded), kind, what === 1 ? (tone > 0 ? 2 : 0) : 1);
  if (kp.n < 32) { kp.key[kp.n] = key; kp.ink[kp.n] = c; kp.n += 1; }
  return c;
}
const PATCH_INK = { n: 0, key: new Int32Array(32), ink: new Int32Array(32) };
// ---- a piece: a convex bit of the land's net, flat, z high. Its corners' places: PT (x y z each), `count` of them.
const PT = new Float64Array(3 * 16), XY = new Float64Array(2 * 16);
function piece(PT1, count, z, ink, wall) {
  const half = ink === wall ? ink : C.blend(ink, wall, 0.5) | 0;
  COUNT.pieces += 1;
  const up = 1 + z * lift, M = CAM;
  let x0 = 1e9, x1 = -1e9;
  for (let n = 0; n < count; n += 1) {
    const x = PT1[n * 3] * up - M[0], y = PT1[n * 3 + 1] * up - M[1], zz = PT1[n * 3 + 2] * up - M[2];
    let f = x * M[9] + y * M[10] + zz * M[11];
    if (f < 1e-7) f = 1e-7;
    f = M[12] / f;
    const sx = (x * M[3] + y * M[4] + zz * M[5]) * f + M[13], sy = (x * M[6] + y * M[7] + zz * M[8]) * f + M[14];
    XY[n * 2] = sx; XY[n * 2 + 1] = sy;
    if (sx < x0) x0 = sx;
    if (sx > x1) x1 = sx;
  }
  let from = Math.ceil(x0), to = Math.ceil(x1) - 1;
  if (from < 0) from = 0;
  if (to >= W) to = W - 1;
  if (from > to) return;
  for (let n = from; n <= to; n += 1) { TOP[n] = 1e9; LOW[n] = -1e9; }
  let ax = XY[count * 2 - 2], ay = XY[count * 2 - 1];
  for (let n = 0; n < count; n += 1) {
    const bx = XY[n * 2], by = XY[n * 2 + 1];
    if (ax !== bx) {
      const l = ax < bx ? ax : bx, ly = ax < bx ? ay : by, r = ax < bx ? bx : ax;
      let i = Math.ceil(l), e = Math.ceil(r) - 1;
      if (i < from) i = from;
      if (e > to) e = to;
      const g = (by - ay) / (bx - ax);
      for (let y = ly + (i - l) * g; i <= e; i += 1, y += g) { if (y < TOP[i]) TOP[i] = y; if (y > LOW[i]) LOW[i] = y; }
    }
    ax = bx; ay = by;
  }
  if (above) {
    for (let x = from; x <= to; x += 1) {
      let y = Math.ceil(TOP[x]), e = Math.ceil(LOW[x]) - 1;
      if (y < 0) y = 0;
      if (e >= HH) e = HH - 1;
      for (let i = y * W + x; y <= e; y += 1, i += W) { px[i] = ink; if (zb !== null) zb[i] = z; }
    }
    return;
  }
  for (let x = from; x <= to; x += 1) {
    let r = rowOf[x], i = r * W + x;
    if (z > foot[x] + 1e-5) {
      let e = Math.ceil(LOW[x]);
      if (e < 0) e = 0;
      // (A rise of under a row and a half is no wall to see: its sheet's own ink.)
      const rows = (z - foot[x]) * ST.tall, c = rows > 2 ? wall : rows > 1.1 ? half : ink;
      for (; r >= e; r -= 1, i -= W) { px[i] = c; if (zb !== null) zb[i] = z; }
    }
    foot[x] = z;
    let e = Math.ceil(TOP[x]);
    if (e < 0) e = 0;
    for (; r >= e; r -= 1, i -= W) { px[i] = ink; if (zb !== null) zb[i] = z; }
    rowOf[x] = r;
  }
}
/** The part of a piece where its field is at least `cut` (keep 1) or under it (keep 0): into OUT. Corners as x y z height wet. */
const IN = [new Float64Array(7 * 16), new Float64Array(7 * 16), new Float64Array(7 * 16), new Float64Array(7 * 16)];
function snip(A, count, field, cut, keep, OUT) {
  let n = 0, pa = (count - 1) * 7, va = A[pa + field] - cut;
  for (let k = 0; k < count; k += 1) {
    const pb = k * 7, vb = A[pb + field] - cut;
    if (va >= 0 !== vb >= 0) { const t = va / (va - vb); for (let c = 0; c < 7; c += 1) OUT[n * 7 + c] = A[pa + c] + (A[pb + c] - A[pa + c]) * t; OUT[n * 7 + field] = cut; n += 1; }
    if (vb >= 0 === (keep === 1)) { for (let c = 0; c < 7; c += 1) OUT[n * 7 + c] = A[pb + c]; n += 1; }
    pa = pb; va = vb;
  }
  return n;
}
/** Whether we stand on the higher side of a field's slope over a piece: then its high part is the nearer. */
function highNear(A, count, field) {
  // (Its slope's way over the piece, by its corners about their middle, against the way to where we stand.)
  let mx = 0, my = 0, mz = 0, mh = 0;
  for (let k = 0; k < count; k += 1) { mx += A[k * 7]; my += A[k * 7 + 1]; mz += A[k * 7 + 2]; mh += A[k * 7 + field]; }
  mx /= count; my /= count; mz /= count; mh /= count;
  const dx = CAM[0] - mx, dy = CAM[1] - my, dz = CAM[2] - mz;
  let s = 0;
  for (let k = 0; k < count; k += 1) s += (A[k * 7 + field] - mh) * ((A[k * 7] - mx) * dx + (A[k * 7 + 1] - my) * dy + (A[k * 7 + 2] - mz) * dz);
  return s > 0;
}
const give = (A, count, z, ink, wall) => { for (let k = 0; k < count; k += 1) { PT[k * 3] = A[k * 7]; PT[k * 3 + 1] = A[k * 7 + 1]; PT[k * 3 + 2] = A[k * 7 + 2]; } piece(PT, count, z, ink, wall); };
const SEA_AT = [0.07, 0.18, 0.36, 0.62];
const ST = { thin: 0, rise: 0, shaded: 0, wetKind: 1, edges: 0, tall: 0 };
/** A piece by its shadow and its light: up to three tones, the nearer first. `next` draws each. */
const CUTS = [0, 1, 2, 3].map(() => new Float64Array(7 * 16));
function toned(A, count, next, deep) {
  if ((ST.edges & 2) !== 0) { const hn = highNear(A, count, 5); for (let q = 0; q < 2; q += 1) { const hi = q === 0 ? hn : !hn, n = snip(A, count, 5, 0, hi ? 1 : 0, CUTS[0]); if (n < 3) continue; if (hi) { ST.shaded = 2; next(CUTS[0], n); } else lights(CUTS[0], n, next, deep); } return; }
  if ((ST.edges & 1) !== 0) { ST.shaded = 2; next(A, count); return; }
  lights(A, count, next, deep);
}
function lights(A, count, next, deep) {
  if (deep || (ST.edges & 16) === 0) { ST.shaded = deep ? 0 : (ST.edges & 4) !== 0 ? 2 : (ST.edges & 8) !== 0 ? 1 : 0; next(A, count); return; }
  const hn = highNear(A, count, 6);
  for (let q = 0; q < 3; q += 1) {
    const part = hn ? 2 - q : q; // (0 turned away, 1 plain, 2 sunlit)
    let B = A, n = count;
    if (part < 2) { n = snip(B, n, 6, part === 0 ? SET.shady : SET.sunny, 0, CUTS[1]); B = CUTS[1]; }
    if (n > 2 && part > 0) { n = snip(B, n, 6, part === 1 ? SET.shady : SET.sunny, 1, CUTS[2]); B = CUTS[2]; }
    if (n < 3) continue;
    ST.shaded = part === 0 ? 2 : part === 2 ? 1 : 0;
    next(B, n);
  }
}
function waterPiece(A, count) { let h = 0; for (let k = 0; k < count; k += 1) h += A[k * 7 + 3]; h /= count; const d = -h, tint = d < SEA_AT[0] ? 0 : d < SEA_AT[1] ? 1 : d < SEA_AT[2] ? 2 : d < SEA_AT[3] ? 3 : 4; const own = INK.kind; if (O.WATER[own] !== 1) INK.kind = ST.wetKind; const c = inkFor(2, tint, ST.shaded); INK.kind = own; give(A, count, -0.02, c, c); }
const tintAt = (z) => { const t = (z / 0.25 + 1) | 0; return t < 0 ? 0 : t > 9 ? 9 : t; };
const bedOf = (z) => ((Math.round(z * 16) % 7) + 7) % 7;
/** A dry piece by its sheets. */
function landPiece(A, count) {
  const { thin, rise, shaded } = ST;
  let lo = 99, hi = -99;
  for (let k = 0; k < count; k += 1) { const h = A[k * 7 + 3]; if (h < lo) lo = h; if (h > hi) hi = h; }
  const s0 = Math.max(0, Math.floor(lo / thin)), s1 = Math.max(0, Math.floor((hi - 1e-7) / thin));
  if (s0 === s1) { sheet(A, count, s0, thin, rise, shaded); return; }
  if (s1 - s0 > 12) { sheet(A, count, (s0 + s1) >> 1, thin, rise, shaded); return; }
  // (From the side we stand on.)
  if (highNear(A, count, 3)) {
    let B = A, n = count;
    for (let s = s1; s > s0; s -= 1) { const o = IN[2 + ((s1 - s) & 1)], top = snip(B, n, 3, s * thin, 1, TOPS); if (top > 2) sheet(TOPS, top, s, thin, rise, shaded); n = snip(B, n, 3, s * thin, 0, o); B = o; if (n < 3) return; }
    sheet(B, n, s0, thin, rise, shaded);
  } else {
    let B = A, n = count;
    for (let s = s0; s < s1; s += 1) { const o = IN[2 + ((s - s0) & 1)], low = snip(B, n, 3, (s + 1) * thin, 0, TOPS); if (low > 2) sheet(TOPS, low, s, thin, rise, shaded); n = snip(B, n, 3, (s + 1) * thin, 1, o); B = o; if (n < 3) return; }
    sheet(B, n, s1, thin, rise, shaded);
  }
}
const TOPS = new Float64Array(7 * 16);
function sheet(A, count, s, thin, rise, shaded) { const z = ((s & 1) === 0 ? s : s - 1 + rise) * thin; give(A, count, z, inkFor(0, tintAt(s * thin), shaded), inkFor(1, INK.bare > 0 ? bedOf(s * thin) : 0, shaded)); }
/** One four-cornered bit of a patch with something in it. */
function bit(A, b, q, stepX, stepY, m) {
  const { at, h, up, wet, upWet, over, light } = b, Q = IN[0];
  for (let k = 0; k < 4; k += 1) {
    const c = q + (k === 1 || k === 2 ? stepX : 0) + (k > 1 ? stepY * N : 0), o = k * 7;
    Q[o] = at[c * 3]; Q[o + 1] = at[c * 3 + 1]; Q[o + 2] = at[c * 3 + 2];
    Q[o + 3] = h[c] * m + up[c] * (1 - m); Q[o + 4] = wet[c] * m + upWet[c] * (1 - m); Q[o + 5] = over[c]; Q[o + 6] = light[c];
  }
  let n = 0;
  for (let k = 0; k < 4; k += 1) if (Q[k * 7 + 4] >= 127.5) n += 1;
  if (n === 4) { toned(Q, 4, waterPiece, true); return; }
  if (n === 0) { toned(Q, 4, landPiece, false); return; }
  const wetNear = highNear(Q, 4, 4);
  for (let part = 0; part < 2; part += 1) { const w = part === 0 ? wetNear : !wetNear, c = snip(Q, 4, 4, 127.5, w ? 1 : 0, IN[1]); if (c > 2) { if (w) toned(IN[1], c, waterPiece, true); else toned(IN[1], c, landPiece, false); } }
}
/** Whether a ball about a place can be in the picture at all. */
function seen(x, y, z, r) {
  const M = CAM, dx = x - M[0], dy = y - M[1], dz = z - M[2], f = dx * M[9] + dy * M[10] + dz * M[11];
  if (f < -r) return false;
  const a = dx * M[3] + dy * M[4] + dz * M[5], b = dx * M[6] + dy * M[7] + dz * M[8], kx = (W / 2) / M[12], ky = (HH / 2) / M[12], lx = Math.sqrt(1 + kx * kx), ly = Math.sqrt(1 + ky * ky);
  return Math.abs(a) - kx * f <= r * lx && -b - ky * f <= r * ly && b - ky * f <= (r + 1.35 * lift) * ly;
}
function visit(t) {
  const f = FACES[t.face], a = t.a0 + t.side / 2, c = t.b0 + t.side / 2, l0 = 1 / Math.sqrt(1 + a * a + c * c);
  const x = (f[0] + a * f[3] + c * f[6]) * l0, y = (f[1] + a * f[4] + c * f[7]) * l0, z = (f[2] + a * f[5] + c * f[8]) * l0, r = t.side * 0.78 * l0 + 1e-6;
  if (t.level > 0 && !seen(x, y, z, r)) return;
  const M = CAM, d = Math.sqrt((x - M[0]) ** 2 + (y - M[1]) ** 2 + (z - M[2]) ** 2);
  if (d - r > dMost) return;
  const dn = d - r > near ? d - r : near, n = Math.min(TAB, (Math.sqrt(dn - near) * tk) | 0);
  if (tL[n] >= t.level + 1 && t.level < 13) {
    let ready = true;
    for (let q = 0; q < 4; q += 1) { const k = t.children[q]; if (k === null || k.asked) { ready = false; C.finest(V.wt, t.face, t.a0 + ((q & 1) + 0.5) * t.side / 2, t.b0 + ((q >> 1) + 0.5) * t.side / 2, t.level + 1, V.frame); } }
    if (ready) {
      const e0 = sideOf(t, 0) > 0 ? 1 : 0, e1 = sideOf(t, 1) > 0 ? 1 : 0;
      for (let q = 0; q < 4; q += 1) { const k = t.children[((q & 1) ^ e0) + (((q >> 1) ^ e1) << 1)]; k.used = V.frame; visit(k); }
      return;
    }
  }
  tile(netOf(t));
}
/** Which side of a tile's middle line we stand over (along its first axis, or its second): over the side where it goes up, more than nought. */
function sideOf(t, axis) {
  if (CAM[15] === t.face) return axis === 0 ? HERE[1] - (t.a0 + t.side / 2) : HERE[2] - (t.b0 + t.side / 2);
  // (Another face: the plane through the world's middle and that line.)
  const f = FACES[t.face], v = axis === 0 ? t.a0 + t.side / 2 : t.b0 + t.side / 2, w = axis === 0 ? 3 : 6;
  return CAM[0] * (f[w] - v * f[0]) + CAM[1] * (f[w + 1] - v * f[1]) + CAM[2] * (f[w + 2] - v * f[2]);
}
function tile(b) {
  COUNT.tiles += 1;
  const M = CAM, A = b.at, { t, level } = b, f = FACES[t.face];
  const own = CAM[15] === t.face, r = t.side / S * 0.75;
  const place = (axis) => { if (own) return Math.floor((((axis === 0 ? HERE[1] : HERE[2]) - (axis === 0 ? t.a0 : t.b0)) / t.side) * S); return sideOf(t, axis) > 0 ? S : -1; };
  const u0 = place(0), v0 = place(1);
  const kx = W / 2 / M[12] + 0.01, ky = HH / 2 / M[12];
  for (let jn = 0; jn < S; jn += 1) {
    const j = v0 < 0 ? jn : v0 >= S ? S - 1 - jn : jn <= v0 ? v0 - jn : jn;
    for (let im = 0; im < S; im += 1) {
      const i = u0 < 0 ? im : u0 >= S ? S - 1 - im : im <= u0 ? u0 - im : im;
      const p = j * S + i, k = j * 4 * N + i * 4, mid = (k + 2 * N + 2) * 3;
      const X = A[mid], Y = A[mid + 1], Z = A[mid + 2], x = X - M[0], y = Y - M[1], z = Z - M[2];
      const fw = x * M[9] + y * M[10] + z * M[11];
      if (fw < -r) continue;
      COUNT.asked += 1;
      const rt = x * M[3] + y * M[4] + z * M[5];
      if ((rt < 0 ? -rt : rt) > kx * fw + r * 1.5) continue;
      const d = Math.sqrt(x * x + y * y + z * z);
      const dw = x * M[6] + y * M[7] + z * M[8];
      if (above) { if (d > horizon + r) continue; } else {
        // Under the picture's foot, or behind what is drawn already, however high it stands: (its top at its nearest, over three columns)
        const hi = 1 + Math.max(0, b.top[p]) * lift, tw = dw + (hi - 1) * (X * M[6] + Y * M[7] + Z * M[8]) - r, tf = fw + (hi - 1) * (X * M[9] + Y * M[10] + Z * M[11]);
        if (tf > r) {
          const up1 = Math.min(tw / (tf - r), tw / (tf + r)) * M[12] + M[14], sx = (rt / fw) * M[12] + M[13], pad = (r / (tf - r)) * M[12] + 1;
          if (up1 > HH) { COUNT.hidden += 1; continue; }
          const l = sx - pad < 0 ? 0 : (sx - pad) | 0, e = sx + pad >= W ? W - 1 : (sx + pad) | 0;
          let hid = l <= e;
          for (let q = l; q <= e; q += 1) if (rowOf[q] >= up1) { hid = false; break; }
          if (hid) { COUNT.hidden += 1; continue; }
        }
      }
      const n = Math.min(TAB, (Math.sqrt(d > near ? d - near : 0) * tk) | 0);
      const m = smooth((tL[n] - level - 0.2) / 0.6);
      const st = SET.rows / (1 / (b.broad[p] * tLong[n]) + tTall[n]), L = Math.min(-2.01, 0.5 * Math.log2(FLOOR2 + st * st)), whole = Math.floor(L), thin = POWER[whole + 20];
      ST.thin = thin;
      ST.rise = smooth((0.9 - (L - whole)) * 1.25);
      const how = b.how[p], K = b.kind[p] & 127, E = b.edges[p];
      ST.edges = E; ST.tall = tTall[n]; ST.wetKind = b.wetKind[p];
      // THE PATCH'S OWN INKS: its kind, its sun, its haze; the light on its walls by how squarely the land lies to the sun, in five tones.
      const mu = X * V.Px + Y * V.Py + Z * V.Pz, lx = b.lie[p * 3], ly = b.lie[p * 3 + 1], lz = b.lie[p * 3 + 2];
      const to = -(lx * (V.Px - mu * X) + ly * (V.Py - mu * Y) + lz * (V.Pz - mu * Z)) / Math.sqrt(Math.max(4e-4, 1 - mu * mu)) / Math.sqrt(lx * lx + ly * ly + lz * lz + 1e-12) * 1.7;
      INK.kind = O.WATER[K] === 1 ? K : kindOf(K, (b.low[p] + b.top[p]) / 2, mu); INK.mu = mu; INK.part = tPart[n] < 0 ? -tPart[n] : tPart[n] * C.air.light[Math.max(0, Math.min(C.AIR_BINS - 1, Math.round(((mu - C.AIR_LOW) / (1 - C.AIR_LOW)) * (C.AIR_BINS - 1))))]; INK.gi = Math.min(V.GW - 1, Math.max(0, (((rt / Math.max(fw, 1e-7)) * M[12] + M[13]) / V.SN) | 0));
      INK.tone = Math.round(to < -1 ? -2 : to > 1 ? 2 : to * 2) || -1; INK.bare = smooth((b.broad[p] - 7) / 6);
      PATCH_INK.n = 0;
      const s0 = Math.max(0, Math.floor(b.low[p] / thin)), s1 = Math.max(0, Math.floor(b.top[p] / thin));
      ST.shaded = (E & 1) !== 0 || (how !== 1 && (E & 4) !== 0) ? 2 : how !== 1 && (E & 8) !== 0 ? 1 : 0;
      if ((E & 2) === 0 && ((E & 16) === 0 || how === 1) && (how === 1 ? b.top[p] > 0 || b.low[p] > -0.07 || b.top[p] - b.low[p] < 0.06 : how === 2 && s0 === s1)) {
        COUNT.flat += 1;
        PT[0] = A[k * 3]; PT[1] = A[k * 3 + 1]; PT[2] = A[k * 3 + 2];
        let q = (k + 4) * 3; PT[3] = A[q]; PT[4] = A[q + 1]; PT[5] = A[q + 2];
        q = (k + 4 * N + 4) * 3; PT[6] = A[q]; PT[7] = A[q + 1]; PT[8] = A[q + 2];
        q = (k + 4 * N) * 3; PT[9] = A[q]; PT[10] = A[q + 1]; PT[11] = A[q + 2];
        if (how === 1) { const dd = -(b.low[p] + b.top[p]) / 2, c = inkFor(2, dd < SEA_AT[0] ? 0 : dd < SEA_AT[1] ? 1 : dd < SEA_AT[2] ? 2 : dd < SEA_AT[3] ? 3 : 4, ST.shaded); piece(PT, 4, -0.02, c, c); } else piece(PT, 4, ((s0 & 1) === 0 ? s0 : s0 - 1 + ST.rise) * thin, inkFor(0, tintAt(s0 * thin), ST.shaded), inkFor(1, INK.bare > 0 ? bedOf(s0 * thin) : 0, ST.shaded));
        continue;
      }
      COUNT.snipped += 1;
      // (Straight enough to be snipped in one, unless a shadow's edge or a shore with bends runs through it.)
      if (how !== 0 && b.bend[p] < SET.straight * thin) { bit(A, b, k, 4, 4, m); continue; }
      const fine = 2, many = 4 / fine;
      for (let yn = 0; yn < many; yn += 1) {
        const y1 = (v0 < 0 || (own && j > v0) ? yn : many - 1 - yn) * fine;
        for (let xn = 0; xn < many; xn += 1) {
          const x1 = (u0 < 0 || (own && i > u0) ? xn : many - 1 - xn) * fine, q = k + y1 * N + x1;
          bit(A, b, q, fine, fine, m);
        }
      }
    }
  }
}
function draw(v, c, w, h, out, heights = null) {
  V = v; C = c; W = w; HH = h; px = out; zb = heights; lift = c.lift;
  if (rowOf.length < W) { rowOf = new Int32Array(W); foot = new Float32Array(W); TOP = new Float64Array(W); LOW = new Float64Array(W); }
  const { CE, M, D } = c;
  for (let o = 0; o < 12; o += 3) { CAM[o] = M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2]; CAM[o + 1] = M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2]; CAM[o + 2] = M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]; }
  CAM[12] = c.r / c.camK; CAM[13] = c.cx - 0.5; CAM[14] = c.cy - 0.5;
  FLOOR2 = (SET.floor * O.reliefOf(v.world)) ** 2;
  near = Math.max(1e-6, D - 1 - 0.6 * lift);
  horizon = Math.sqrt(D * D - 1);
  dMost = horizon + Math.sqrt(2 * 1.35 * lift);
  tk = TAB / Math.sqrt(dMost - near);
  for (let n = 0; n <= TAB + 1; n += 1) {
    const d = near + (n / tk) ** 2, facing = Math.min(1, Math.max(0, (D * D - 1 - d * d) / (2 * d))), wide = d / CAM[12], long = wide / Math.max(0.04, facing);
    tL[n] = Math.max(0, Math.log2(0.125 / (1.2 * c.READ_APART * (wide / Math.sqrt(Math.max(0.12, facing))))) + SET.fine - Math.max(0, Math.min(SET.cap, SET.flat * (Math.log2(long / wide) - 1.2))));
    tLong[n] = long; tTall[n] = (lift / wide) * Math.sqrt(Math.max(0, 1 - facing * facing));
    let part = 0;
    if (c.thick > 0) { const zz = c.hazeK / (facing + 0.06); part = Math.min(0.6, zz / (1 + zz)); if (c.farHaze > 0) { const way = (d / c.skyline - c.hazeFrom) / (1 - c.hazeFrom); const far = way <= 0 ? 0 : way >= 1 ? c.farHaze : way * c.farHaze; if (far > part * 0.8) part = -far; } }
    tPart[n] = part;
  }
  const m = [CAM[0] / D, CAM[1] / D, CAM[2] / D];
  const dots = FACES.map((f, n) => [m[0] * f[0] + m[1] * f[1] + m[2] * f[2], n]).sort((p, q) => q[0] - p[0]);
  const f = FACES[dots[0][1]], q = dots[0][0];
  CAM[15] = dots[0][1];
  HERE[1] = (m[0] * f[3] + m[1] * f[4] + m[2] * f[5]) / q; HERE[2] = (m[0] * f[6] + m[1] * f[7] + m[2] * f[8]) / q;
  const fw = -(m[0] * CAM[9] + m[1] * CAM[10] + m[2] * CAM[11]), dn = -(m[0] * CAM[6] + m[1] * CAM[7] + m[2] * CAM[8]);
  above = fw > 0 && (dn / fw) * CAM[12] + CAM[14] < HH + 2;
  rowOf.fill(HH - 1, 0, W);
  foot.fill(9, 0, W);
  for (const [dot, n] of dots) if (dot > -0.75) visit(V.wt.roots[n]);
}
/** As a plant of run.cjs: over the engine's own sky, and where every cell lies on the land. */
const FRAME = { P: null, ms: 0 };
function plant(v, c) {
  O = plant.PAPERS.OPEN;
  const z = new Float32Array(v.width * v.height).fill(NaN), b = COUNT.bakeMs, t = performance.now();
  draw(v, c, v.width, v.height, v.pixels, z);
  FRAME.ms = performance.now() - t - (COUNT.bakeMs - b);
  const P = (FRAME.P = new Float32Array(z.length * 3).fill(NaN)), M = CAM, CC = M[0] * M[0] + M[1] * M[1] + M[2] * M[2];
  for (let i = 0; i < z.length; i += 1) {
    if (Number.isNaN(z[i])) continue;
    const u = ((i % W) - M[13]) / M[12], w = (((i / W) | 0) - M[14]) / M[12];
    const x = M[9] + u * M[3] + w * M[6], y = M[10] + u * M[4] + w * M[7], q = M[11] + u * M[5] + w * M[8];
    const a = x * x + y * y + q * q, bb = x * M[0] + y * M[1] + q * M[2], R1 = 1 + z[i] * lift, disc = bb * bb - a * (CC - R1 * R1);
    if (disc < 0) continue;
    const d = (-bb - Math.sqrt(disc)) / a;
    P[i * 3] = M[0] + x * d; P[i * 3 + 1] = M[1] + y * d; P[i * 3 + 2] = M[2] + q * d;
  }
}
module.exports = { draw: plant, plants, FRAME };
if (require.main === module) {
  const w0 = Number(process.argv[2] ?? 480), h0 = Number(process.argv[3] ?? 270);
  const L = load({ plants, bare: true }), old = load({ bare: true }), read = load({ bare: true });
  for (const l of [L, old, read]) l.FIN.READ.on = true;
  L.PAPER.on = old.PAPER.on = true;
  O = L.PAPERS.OPEN;
  const mid = (a, at = 0.5) => { const s = a.slice().sort((p, q) => p - q); return +s[Math.floor(s.length * at)].toFixed(2); };
  const rows = [], only = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : [0, 1, 2, 3, 4, 5];
  for (const [kind, nth, away, way] of [['temperate', 0, 1.012, 'drag'], ['temperate', 0, 1.05, 'drag'], ['temperate', 0, 2.2, 'drag'], ['desert', 4, 1.012, 'drag'], ['desert', 4, 1.5, 'drag'], ['temperate', 0, 1.006, 'down']].filter((_, n) => only.includes(n))) {
    const down = way === 'down', conf = { kind, nth, away, path: way, frames: down ? 150 : 90, skip: down ? 0 : 40, W: w0, H: h0, clouds: false };
    const times = [];
    for (const k of Object.keys(COUNT)) COUNT[k] = 0;
    let lastPx = null;
    globalThis.STEADY = (v, c) => {
      const b = COUNT.bakeMs, t = performance.now();
      draw(v, c, v.width, v.height, v.pixels);
      const took = performance.now() - t - (COUNT.bakeMs - b);
      if (took > 5000) throw new Error('a picture took 5 s');
      times.push(took);
    };
    fly(L, conf, (f) => { lastPx = f.px; });
    globalThis.STEADY = undefined;
    if (process.argv[4]) { require('node:fs').mkdirSync(process.argv[4], { recursive: true }); require('node:fs').appendFileSync(process.argv[4] + '/net2.rgba', Buffer.from(lastPx.buffer.slice(0))); }
    const whole = (l) => { const T0 = l.T.terrainDraw, tt = []; l.T = { ...l.T, terrainDraw: (...a) => { const t = performance.now(); const o = T0(...a); tt.push(performance.now() - t); return o; } }; fly(l, conf, () => {}); l.T = { ...l.T, terrainDraw: T0 }; return tt.slice(down ? 20 : -60); };
    const mine = times.slice(down ? 20 : -60), a = whole(old), b = whole(read), per = (k) => Math.round(COUNT[k] / times.length);
    rows.push({ view: `${kind} ${away} ${way}`, tiles: per('tiles'), asked: per('asked'), hidden: per('hidden'), flat: per('flat'), snipped: per('snipped'), pieces: per('pieces'), 'THE NET, ms: mid / 95%': `${mid(mine)} / ${mid(mine, 0.95)}`, 'bake, ms a tile': +(COUNT.bakeMs / Math.max(1, COUNT.baked)).toFixed(2), "today's paper, whole": `${mid(a)} / ${mid(a, 0.95)}`, 'readable, whole': `${mid(b)} / ${mid(b, 0.95)}` });
  }
  console.table(rows);
}
