// THE SIDE HANDED DOWN: the broadest map on which a step can be seen (level 4) says which side of it a place lies on; each finer one may move the edge by two of its own cells and no more. So nothing large goes away or
// comes, and an edge still gets its finer bends. (net4, tried first, read it all from one map at level 6; the broader tiles had answered before it, and a tower they showed was gone.)
// net3 with its cure for things that go away on the way down: WHICH SIDE of a great step a place lies on is read from ONE map of the land (level 6, samples 0.002 apart, the same as `falls`), whatever tile is
// drawn; the land's own height stays the tile's. net2 with THINK GROUND's GREAT STEPS in the place of the even sheets (brief NEW GROUND, part 4, point 1): cut where height / 0.36 passes a half; each side stands at land + falls x (its step - land), `falls` a
// smooth number over the land by its broad slope. So a piece is no longer level: each corner has its own height. A wall is the GAP a step leaves, not a difference of two heights.
// THE NET LAID ON THE LAND, its snips KEPT with it: how a patch is cut hangs on nothing but the land and how far between two maps it is (in sixteenths), so it is cut once and set down in every picture after.
// The land's own tiles, sixteen patches a side, from the nearest to the farthest. A patch with no edge in it is one flat piece of paper; one with an edge is snipped straight through where the
// edge crosses its sides. Where an edge lies is a place on the land: nothing here asks how the picture's cells fall. Each column of the picture is filled upward once, so what is nearer hides what is behind it, and a
// rise of the land is a wall.
//   node Temp/paper-steady/net2.cjs W H [outdir]     timed beside today's paper and the readable ground, in turns, on one machine; as a plant of run.cjs (`net2`) it is flown and measured
const { load, fly } = require('../terrain-readable/lib.cjs');
const { plants } = require('./cured.cjs');
const N = 65, S = 16;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const SET = { rows: 10, floor: 0.04, flat: 0.5, cap: 1.6, straight: 0.25, fine: -1.2, sunny: 1.17, shady: 0.68, steeper: 6, step: 0.36, falls: 2.1, whole: 3.6, first: 4, move: 2 };
for (const p of (process.env.SET ?? '').split(',').filter(Boolean)) { const [k, x] = p.split(':'); SET[k] = Number(x); }
let O = null, V = null, C = null;
const COUNT = { behind: 0, cut: 0, tiles: 0, asked: 0, hidden: 0, flat: 0, snipped: 0, pieces: 0, baked: 0, bakeMs: 0 };
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const BAKED = new WeakMap();
/** What a tile keeps for the drawing, worked out once (a helper's work). */
const o1 = (t) => (t.parent === null ? 1 : 64 / t.parent.side);
function netOf(t) {
  const s = O.sheetOf(V.wt, t, O.FAMILY, V.frame, V.clock);
  let b = BAKED.get(s);
  if (b !== undefined && b.cast === t.cast) return b;
  const from = performance.now();
  const at = b?.at ?? new Float32Array(N * N * 3), H = s.height, F = s.pool, up = new Float32Array(N * N), upWet = new Float32Array(N * N), over = new Float32Array(N * N), light = new Float32Array(N * N), falls = new Float32Array(N * N), side = new Float32Array(N * N), sideUp = new Float32Array(N * N);
  const handed = t.level > SET.first ? netOf(t.parent).side : null, cellHere = (t.side / 16) / (2 * C.READ_APART), perPlace = o1(t);
  const f = FACES[t.face], o = t.parent, os = o === null ? s : O.sheetOf(V.wt, o, O.FAMILY, V.frame, V.clock);
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const a = t.a0 + (i / 64) * t.side, c = t.b0 + (j / 64) * t.side, l = 1 / Math.sqrt(1 + a * a + c * c);
    at[k * 3] = (f[0] + a * f[3] + c * f[6]) * l; at[k * 3 + 1] = (f[1] + a * f[4] + c * f[7]) * l; at[k * 3 + 2] = (f[2] + a * f[5] + c * f[8]) * l;
    if (o === null) { up[k] = H[k]; upWet[k] = F[k]; } else {
      const u = Math.min(63.999, ((a - o.a0) / o.side) * 64), w = Math.min(63.999, ((c - o.b0) / o.side) * 64), x = u - (u | 0), y = w - (w | 0), q = (w | 0) * N + (u | 0), P = os.height, G = os.pool;
      up[k] = (P[q] * (1 - x) + P[q + 1] * x) * (1 - y) + (P[q + N] * (1 - x) + P[q + N + 1] * x) * y;
      upWet[k] = (G[q] * (1 - x) + G[q + 1] * x) * (1 - y) + (G[q + N] * (1 - x) + G[q + N + 1] * x) * y;
    }
    if (handed === null) { side[k] = H[k]; sideUp[k] = up[k]; } else {
      const o2 = t.parent, u = Math.min(63.999, ((a - o2.a0) / o2.side) * 64), w = Math.min(63.999, ((c - o2.b0) / o2.side) * 64), x = u - (u | 0), y = w - (w | 0), q = (w | 0) * N + (u | 0);
      const p00 = handed[q], p10 = handed[q + 1], p01 = handed[q + N], p11 = handed[q + N + 1], was = (p00 * (1 - x) + p10 * x) * (1 - y) + (p01 * (1 - x) + p11 * x) * y;
      const most = SET.move * cellHere * Math.hypot((p10 - p00) * (1 - y) + (p11 - p01) * y, (p01 - p00) * (1 - x) + (p11 - p10) * x) * perPlace, by = H[k] - was;
      sideUp[k] = was; side[k] = was + (by > most ? most : by < -most ? -most : by);
    }
    over[k] = Math.max(-0.2, Math.min(0.2, O.castAt(t, a, c, 1, V.clock) - Math.max(0, H[k]) - 0.03));
  }
  let q = t;
  for (let n = 0; n < 3 && q.parent !== null; n += 1) q = q.parent;
  const R = q.rise ?? O.risesOf(q), SL = q.slope;
  // THE LIGHT the land's own broad slope has there, over what level ground has: the sun never taken higher than 40 degrees, the relief steeper the farther off this map is made for (PAPER FITS 3a).
  let q1 = t;
  if (q1.parent !== null) q1 = q1.parent;
  const S1 = q1.slope;
  let q2 = q1;
  while (q2.level > 6 && q2.parent !== null) q2 = q2.parent;
  const R2 = q2.rise ?? O.risesOf(q2);
  const cellOf = (t.side / 16) / (2 * C.READ_APART), steeper = 1 + (SET.steeper - 1) * smooth((Math.log2(cellOf / 4e-4)) / 3);
  for (let j = 0, k = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, k += 1) {
    const a = t.a0 + (i / 64) * t.side, c = t.b0 + (j / 64) * t.side, u = Math.min(15.999, ((a - q1.a0) / q1.side) * 16), w = Math.min(15.999, ((c - q1.b0) / q1.side) * 16), x = u - (u | 0), y = w - (w | 0), g = (w | 0) * 17 + (u | 0);
    const X = at[k * 3], Y = at[k * 3 + 1], Z = at[k * 3 + 2], mu = X * V.Px + Y * V.Py + Z * V.Pz, out = 1 / Math.sqrt(Math.max(4e-4, 1 - mu * mu));
    let to = 0;
    for (let n = 0; n < 3; n += 1) { const e = ((n === 0 ? V.Px : n === 1 ? V.Py : V.Pz) - mu * at[k * 3 + n]) * out; to += e * ((S1[g * 3 + n] * (1 - x) + S1[g * 3 + 3 + n] * x) * (1 - y) + (S1[(g + 17) * 3 + n] * (1 - x) + S1[(g + 18) * 3 + n] * x) * y); }
    const s = Math.min(0.64, Math.max(0.1, mu)), slope = -to * C.lift * steeper;
    { const u2 = Math.min(15.999, ((a - q2.a0) / q2.side) * 16), w2 = Math.min(15.999, ((c - q2.b0) / q2.side) * 16), x2 = u2 - (u2 | 0), y2 = w2 - (w2 | 0), g2 = (w2 | 0) * 17 + (u2 | 0); falls[k] = smooth(((R2[g2] * (1 - x2) + R2[g2 + 1] * x2) * (1 - y2) + (R2[g2 + 17] * (1 - x2) + R2[g2 + 18] * x2) * y2 - SET.falls) / (SET.whole - SET.falls)); }
    light[k] = (1 + slope * Math.sqrt(1 - s * s) / s) / Math.sqrt(1 + slope * slope);
  }
  const n2 = S * S, low = new Float32Array(n2), top = new Float32Array(n2), how = new Uint8Array(n2), kind = new Uint8Array(n2), edges = new Uint8Array(n2), wetKind = new Uint8Array(n2), lake = new Float32Array(n2), fall = new Float32Array(n2), cLow = new Float32Array(n2), cTop = new Float32Array(n2), broad = new Float32Array(n2), lie = new Float32Array(3), sun = new Float32Array(n2), tone = new Int8Array(n2), bare = new Float32Array(n2), bend = new Float32Array(n2);
  for (let j = 0, p = 0; j < S; j += 1) for (let i = 0; i < S; i += 1, p += 1) {
    let lo = 99, hi = -99, wl = 999, wh = -1, ol = 9, oh = -9, ll = 9, lh = -9, wk = O.SHELF, wettest = -1, lk = 0, pf = 0, cl = 99, ch = -99;
    const m = (j * 4 + 2) * N + i * 4 + 2, votes = {};
    let kd = s.kind[m], best = 0, all = true;
    const c0 = j * 4 * N + i * 4, c1 = c0 + 4, c2 = c0 + 4 * N, c3 = c2 + 4;
    let off = 0;
    for (let y = 0; y <= 4; y += 1) for (let x = 0; x <= 4; x += 1) {
      const k = (j * 4 + y) * N + i * 4 + x;
      lo = Math.min(lo, H[k], up[k]); hi = Math.max(hi, H[k], up[k]); wl = Math.min(wl, F[k], upWet[k]); wh = Math.max(wh, F[k], upWet[k]);
      if (falls[k] > pf) pf = falls[k];
      cl = Math.min(cl, side[k], sideUp[k]); ch = Math.max(ch, side[k], sideUp[k]);
      ol = Math.min(ol, over[k]); oh = Math.max(oh, over[k]); ll = Math.min(ll, light[k]); lh = Math.max(lh, light[k]);
      if (O.WATER[s.kind[k]] !== 1) { const v = (votes[s.kind[k]] = (votes[s.kind[k]] ?? 0) + 1); if (v > best) { best = v; kd = s.kind[k]; } } else wk = s.kind[k];
      if (F[k] > wettest) { wettest = F[k]; lk = H[k]; }
      if (s.kind[k] !== s.kind[m]) all = false;
      const u = x / 4, w = y / 4;
      off = Math.max(off, Math.abs(H[k] - ((H[c0] * (1 - u) + H[c1] * u) * (1 - w) + (H[c2] * (1 - u) + H[c3] * u) * w)), Math.abs(up[k] - ((up[c0] * (1 - u) + up[c1] * u) * (1 - w) + (up[c2] * (1 - u) + up[c3] * u) * w)));
    }
    low[p] = lo; top[p] = hi; how[p] = wl > 127 ? 1 : wh <= 127 ? 2 : 0; kind[p] = all ? s.kind[m] : best > 0 ? kd | 128 : s.kind[m]; edges[p] = (ol > 0 ? 1 : 0) | (oh > 0 && ol <= 0 ? 2 : 0) | (lh < SET.shady ? 4 : ll > SET.sunny ? 8 : ll < SET.shady || lh > SET.sunny ? 16 : 0); wetKind[p] = wk; fall[p] = pf; cLow[p] = cl; cTop[p] = ch; lake[p] = lk > 0.005 ? Math.round(lk * 64) / 64 : 0; bend[p] = off;
    const a = t.a0 + ((i + 0.5) / S) * t.side, c = t.b0 + ((j + 0.5) / S) * t.side, u = Math.min(15.999, ((a - q.a0) / q.side) * 16), w = Math.min(15.999, ((c - q.b0) / q.side) * 16), x = u - (u | 0), y = w - (w | 0), k = (w | 0) * 17 + (u | 0);
    const read4 = (A, st, o2) => (A[k * st + o2] * (1 - x) + A[(k + 1) * st + o2] * x) * (1 - y) + (A[(k + 17) * st + o2] * (1 - x) + A[(k + 18) * st + o2] * x) * y;
    broad[p] = Math.max(1e-6, read4(R, 1, 0));
    for (let n = 0; n < 3; n += 1) lie[n] = read4(SL, 3, n);
    const e = m * 3, X = at[e], Y = at[e + 1], Z = at[e + 2], mu = X * V.Px + Y * V.Py + Z * V.Pz;
    const to = -(lie[0] * (V.Px - mu * X) + lie[1] * (V.Py - mu * Y) + lie[2] * (V.Pz - mu * Z)) / Math.sqrt(Math.max(4e-4, 1 - mu * mu)) / Math.sqrt(lie[0] * lie[0] + lie[1] * lie[1] + lie[2] * lie[2] + 1e-12) * 1.7;
    sun[p] = mu; tone[p] = Math.round(to < -1 ? -2 : to > 1 ? 2 : to * 2) || -1; bare[p] = smooth((broad[p] - 7) / 6);
  }
  // (Four patches together, where they are one flat piece: least, most, what they are; 255: not one.)
  const G = 8, gLow = new Float32Array(G * G), gTop = new Float32Array(G * G), gcLow = new Float32Array(G * G), gcTop = new Float32Array(G * G), gOne = new Uint8Array(G * G);
  const bTop = new Float32Array(16);
  for (let j = 0; j < G; j += 1) for (let i = 0; i < G; i += 1) {
    const g = j * G + i, p0 = j * 2 * S + i * 2, four = [p0, p0 + 1, p0 + S, p0 + S + 1];
    gLow[g] = Math.min(...four.map((p) => low[p])); gTop[g] = Math.max(...four.map((p) => top[p]));
    gcLow[g] = Math.min(...four.map((p) => cLow[p])); gcTop[g] = Math.max(...four.map((p) => cTop[p]));
    gOne[g] = four.every((p) => how[p] === how[p0] && how[p] !== 0 && kind[p] === kind[p0] && edges[p] === edges[p0] && (edges[p] & 18) === 0 && broad[p] < 3) ? 1 : 0;
    const e = (j >> 1) * 4 + (i >> 1);
    if (gTop[g] > bTop[e]) bTop[e] = gTop[g];
  }
  b = { gcLow, gcTop, cLow, cTop, side, sideUp, gLow, gTop, gOne, bTop, at, h: H, up, wet: F, upWet, over, light, falls, k: s.kind, low, top, how, kind, edges, wetKind, lake, fall, broad, sun, tone, bare, bend, key: new Int32Array(n2).fill(-1), off: new Int32Array(n2), len: new Int32Array(n2), pool: null, fill: 0, turn: -1, level: t.level, t, cast: t.cast };
  BAKED.set(s, b);
  COUNT.baked += 1;
  COUNT.bakeMs += performance.now() - from;
  return b;
}
// ---- the picture's numbers
let lb = null; // (What lies in each cell, for kept.cjs: a kind of ground, 100 water, 200 a wall.)
let W = 0, HH = 0, px = null, zb = null, lift = 0, above = false, near = 0, tk = 0, dMost = 0, horizon = 0, FLOOR2 = 0;
const CAM = new Float64Array(16), HERE = [0, 0, 0];
let rowOf = new Int32Array(0), foot = new Float32Array(0), TOP = new Float64Array(0), LOW = new Float64Array(0);
const TAB = 2048, tL = new Float32Array(TAB + 2), tLong = new Float32Array(TAB + 2), tTall = new Float32Array(TAB + 2), tPart = new Float32Array(TAB + 2);
const POWER = Float64Array.from({ length: 24 }, (_, n) => 2 ** (n - 20));
// ---- a patch's inks, mixed when first asked for: its sheet by its height, its wall, each in the sun and in the shade; night, dusk and haze by the patch
const INK = { kind: 0, tone: 0, bare: 0, mu: 1, part: 0, gi: 0, n: 0 };
/** lit: 0 plain, 1 sunlit, 2 turned away or in a shadow: one tone, so that they join into one shape. */
const last = (c, lit) => (lit === 1 ? C.blend(c, V.white, 0.2 * O.shadeBy(INK.mu)) : lit === 2 ? O.cool(c, O.shadeBy(INK.mu)) : c);
const HUES = new Uint8Array(64 * 64 * 4);
/** (In steps of a sixteenth of height and an eighth of sun; kept for the picture.) */
const kindOf = (kind, h, mu) => { const s = (((kind & 63) * 64 + Math.max(0, Math.min(63, ((h + 0.5) * 32) | 0))) << 2) | Math.max(0, Math.min(3, ((mu + 1) * 2) | 0)); if (HUES[s] === 0) HUES[s] = kindFor(kind, h, mu) + 1; return HUES[s] - 1; };
const kindFor = (kind, h, mu) => { const b = O.BEDS_FROM / O.TINTS / O.PARTS / 2; return O.LIKE[kind < b && O.WATER[kind] === 0 && (O.HUE.by ? h + 8 < O.HUE.at === O.HUE.below : O.shareAt(O.hueOf(V.world), h, mu) > 0.5) ? kind + b : kind]; };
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
  // (Kept for the picture: by what it is, the haze in 48 steps, its sixteenth of the sky; the line into night and dusk in steps of a hundredth of the sun.)
  const hz = (INK.part * 80) | 0, sun = INK.mu >= V.lowFrom && INK.mu >= 0.07 ? 511 : Math.max(0, Math.min(510, ((INK.mu + 1) * 255) | 0));
  const k1 = ((what << 7) | (at << 2) | shaded) | (INK.kind << 9) | ((INK.tone + 2) << 15) | (((INK.bare * 4) | 0) << 18) | (hz << 21), k2 = (sun << 7) | (INK.gi >> 3) | 1 << 20;
  const slot = (Math.imul(k1 ^ Math.imul(k2, 0x9e3779b1), 0x85ebca6b) >>> 19);
  if (MEMO1[slot] === k1 && MEMO2[slot] === k2) return MEMO[slot];
  const { kind, tone, bare } = INK;
  let c;
  if (what === 0 || what === 2) c = raw((kind * O.TINTS + at) * O.PARTS);
  else if (bare > 0) { const b0 = O.BEDS_FROM + at * O.TINTS * O.PARTS; c = T5(raw(b0), raw(b0 + 1), raw(b0 + 2), tone); if (bare < 1) { const b1 = (kind * O.TINTS + 3) * O.PARTS; c = C.blend(T5(raw(b1), raw(b1 + 1), raw(b1 + 2), tone), c, bare); } }
  else { const b0 = (kind * O.TINTS + 3) * O.PARTS; c = T5(raw(b0), raw(b0 + 1), raw(b0 + 2), tone); }
  c = finish(last(c, shaded), kind, what === 1 ? (tone > 0 ? 2 : 0) : 1);
  MEMO1[slot] = k1; MEMO2[slot] = k2; MEMO[slot] = c;
  return c;
}
const MEMO = new Int32Array(8192), MEMO1 = new Int32Array(8192), MEMO2 = new Int32Array(8192);
// ---- a piece: a convex bit of the land's net, flat, z high. Its corners' places: PT (x y z each), `count` of them.
const PT = new Float64Array(5 * 16), XY = new Float64Array(2 * 16);
function piece(PT1, from0, count, stands, ink, wall) {
  COUNT.pieces += 1;
  const M = CAM;
  let z = 0;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9;
  for (let n = 0; n < count; n += 1) {
    const o = from0 + n * 5, hz = PT1[o + 3] + PT1[o + 4] * stands, up = 1 + hz * lift, x = PT1[o] * up - M[0], y = PT1[o + 1] * up - M[1], zz = PT1[o + 2] * up - M[2];
    z += hz / count;
    let f = x * M[9] + y * M[10] + zz * M[11];
    if (f < 1e-7) f = 1e-7;
    f = M[12] / f;
    const sx = (x * M[3] + y * M[4] + zz * M[5]) * f + M[13], sy = (x * M[6] + y * M[7] + zz * M[8]) * f + M[14];
    XY[n * 2] = sx; XY[n * 2 + 1] = sy;
    if (sx < x0) x0 = sx;
    if (sx > x1) x1 = sx;
    if (sy < y0) y0 = sy;
  }
  let from = Math.ceil(x0), to = Math.ceil(x1) - 1;
  if (from < 0) from = 0;
  if (to >= W) to = W - 1;
  if (from > to) return;
  // (Behind what is drawn already, all of it: only how high the land lies there is noted.)
  if (!above) { let hid = true; for (let n = from; n <= to; n += 1) if (rowOf[n] >= y0) { hid = false; break; } if (hid) { COUNT.behind += 1; for (let n = from; n <= to; n += 1) foot[n] = z; return; } }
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
      let y = Math.ceil(TOP[x] - 0.5), e = Math.ceil(LOW[x] + 0.5) - 1; // (Half a cell over either way: two sheets a step apart leave a gap between them, seen from above.)
      if (y < 0) y = 0;
      if (e >= HH) e = HH - 1;
      for (let i = y * W + x; y <= e; y += 1, i += W) { px[i] = ink; if (zb !== null) { zb[i] = z; lb[i] = ST.label; } }
    }
    return;
  }
  for (let x = from; x <= to; x += 1) {
    let r = rowOf[x], i = r * W + x;
    if (r - LOW[x] > 0.02) {
      let e = Math.ceil(LOW[x]);
      if (e < 0) e = 0;
      // (A rise of under a row and a half is no wall to see: its sheet's own ink.)
      // (A gap of under a row is only two patches cut a little otherwise; and one the land's own rise doesn't account for is a column some nearer patch missed: the piece's own ink, or grass had posts on it.)
      const gap = r + 1 - LOW[x], under = foot[x], from1 = r, rows = (z - under) * ST.tall > 0.5 * gap ? gap : 0, c = rows > 2 || ink === wall ? wall : rows > 1.1 ? (((ink >>> 1) & 0x7f7f7f) + ((wall >>> 1) & 0x7f7f7f)) | 0xff000000 : ink;
      for (; r >= e; r -= 1, i -= W) { px[i] = c; if (lb !== null) lb[i] = rows > 2 ? 200 : ST.label; if (zb !== null) zb[i] = rows > 0 ? under + ((z - under) * (from1 - r + 0.5)) / Math.max(1, gap) : z; } // (Where on the wall this row lies: the meter follows it.)
    }
    foot[x] = z;
    let e = Math.ceil(TOP[x]);
    if (e < 0) e = 0;
    for (; r >= e; r -= 1, i -= W) { px[i] = ink; if (zb !== null) { zb[i] = z; lb[i] = ST.label; } }
    rowOf[x] = r;
  }
}
/** The part of a piece where its field is at least `cut` (keep 1) or under it (keep 0): into OUT. Corners as x y z height wet. */
const IN = [new Float64Array(9 * 16), new Float64Array(9 * 16), new Float64Array(9 * 16), new Float64Array(9 * 16)];
function snip(A, count, field, cut, keep, OUT) {
  let n = 0, pa = (count - 1) * 9, va = A[pa + field] - cut;
  for (let k = 0; k < count; k += 1) {
    const pb = k * 9, vb = A[pb + field] - cut;
    if (va >= 0 !== vb >= 0) { const t = va / (va - vb); for (let c = 0; c < 9; c += 1) OUT[n * 9 + c] = A[pa + c] + (A[pb + c] - A[pa + c]) * t; OUT[n * 9 + field] = cut; n += 1; }
    if (vb >= 0 === (keep === 1)) { for (let c = 0; c < 9; c += 1) OUT[n * 9 + c] = A[pb + c]; n += 1; }
    pa = pb; va = vb;
  }
  return n;
}
/**
 * WHICH SIDE OF A SNIP IS THE NEARER: the side of its LINE we stand on. A bit's fields are carried on as straight as they lie over it to the place the columns run from (EF: height, wet, shade, light there):
 * over the cut there, the high side is the nearer. Lines through the world's middle are straight on a face, so this is exact.
 */
const EF = new Float64Array(9);
/** The patch being cut: its pieces go into its tile's own store: how many corners, what it is (0 a sheet, 2 water), which, its light, and the corners. */
const REC = { to: null, at: 0 };
function give(A, count, what, which) {
  const P = REC.to;
  if (REC.at + 4 + count * 5 > P.length) { REC.at = 1e9; return; }
  let o = REC.at;
  P[o] = count; P[o + 1] = what; P[o + 2] = which; P[o + 3] = ST.shaded;
  o += 4;
  for (let k = 0; k < count; k += 1, o += 5) { const h = A[k * 9 + 3] < 0 ? 0 : A[k * 9 + 3]; P[o] = A[k * 9]; P[o + 1] = A[k * 9 + 1]; P[o + 2] = A[k * 9 + 2]; P[o + 3] = what === 2 ? ST.lake : h; P[o + 4] = what === 2 ? 0 : A[k * 9 + 7] * (which * SET.step - h); }
  REC.at = o;
}
const SEA_AT = [0.07, 0.18, 0.36, 0.62];
const ST = { thin: 0, rise: 0, shaded: 0, wetKind: 1, edges: 0, tall: 0, lake: 0, level: false, label: 0 };
/** A piece by its shadow and its light: up to three tones, the nearer first. `next` draws each. */
const CUTS = [0, 1, 2, 3].map(() => new Float64Array(9 * 16));
function toned(A, count, next, deep) {
  if ((ST.edges & 2) !== 0) { const hn = EF[5] >= 0; for (let q = 0; q < 2; q += 1) { const hi = q === 0 ? hn : !hn, n = snip(A, count, 5, 0, hi ? 1 : 0, CUTS[0]); if (n < 3) continue; if (hi) { ST.shaded = 2; next(CUTS[0], n); } else lights(CUTS[0], n, next, deep); } return; }
  if ((ST.edges & 1) !== 0) { ST.shaded = 2; next(A, count); return; }
  lights(A, count, next, deep);
}
function lights(A, count, next, deep) {
  if (deep || (ST.edges & 16) === 0) { ST.shaded = deep ? 0 : (ST.edges & 4) !== 0 ? 2 : (ST.edges & 8) !== 0 ? 1 : 0; next(A, count); return; }
  const pe = EF[6] < SET.shady ? 0 : EF[6] < SET.sunny ? 1 : 2;
  for (let q = 0; q < 3; q += 1) {
    const part = nth(q, 3, pe); // (0 turned away, 1 plain, 2 sunlit; the one we stand on first)
    let B = A, n = count;
    if (part < 2) { n = snip(B, n, 6, part === 0 ? SET.shady : SET.sunny, 0, CUTS[1]); B = CUTS[1]; }
    if (n > 2 && part > 0) { n = snip(B, n, 6, part === 1 ? SET.shady : SET.sunny, 1, CUTS[2]); B = CUTS[2]; }
    if (n < 3) continue;
    ST.shaded = part === 0 ? 2 : part === 2 ? 1 : 0;
    next(B, n);
  }
}
function waterPiece(A, count) { let h = 0; for (let k = 0; k < count; k += 1) h += A[k * 9 + 3]; h /= count; const d = -h, tint = d < SEA_AT[0] ? 0 : d < SEA_AT[1] ? 1 : d < SEA_AT[2] ? 2 : d < SEA_AT[3] ? 3 : 4; give(A, count, 2, tint); }
const bedOf = (z) => ((Math.round(z * 16) % 7) + 7) % 7;
/** A dry piece by its sheets. */
function landPiece(A, count) {
  let lo = 99, hi = -99;
  for (let k = 0; k < count; k += 1) { const h = A[k * 9 + 8]; if (h < lo) lo = h; if (h > hi) hi = h; }
  const s0 = Math.max(0, Math.floor(lo / SET.step + 0.5)), s1 = Math.max(0, Math.floor((hi - 1e-7) / SET.step + 0.5));
  if (s0 === s1 || ST.level) { sheet(A, count, s0); return; }
  const se = Math.floor(EF[8] / SET.step + 0.5) - s0, many = s1 - s0 + 1;
  for (let q = 0; q < many; q += 1) {
    const s = s0 + nth(q, many, se);
    let B = A, n = count;
    if (s > s0) { n = snip(B, n, 8, (s - 0.5) * SET.step, 1, IN[2]); B = IN[2]; }
    if (n > 2 && s < s1) { n = snip(B, n, 8, (s + 0.5) * SET.step, 0, IN[3]); B = IN[3]; }
    if (n > 2) sheet(B, n, s);
  }
}
function sheet(A, count, s) { give(A, count, 0, s); }
/** One four-cornered bit of a patch with something in it. */
function bit(A, b, q, stepX, stepY, m, eu, ev) {
  const { at, h, up, wet, upWet, over, light, falls, side, sideUp } = b, Q = IN[0];
  for (let k = 0; k < 4; k += 1) {
    const c = q + (k === 1 || k === 2 ? stepX : 0) + (k > 1 ? stepY * N : 0), o = k * 9;
    Q[o] = at[c * 3]; Q[o + 1] = at[c * 3 + 1]; Q[o + 2] = at[c * 3 + 2];
    Q[o + 3] = h[c] * m + up[c] * (1 - m); Q[o + 4] = wet[c] * m + upWet[c] * (1 - m); Q[o + 5] = over[c]; Q[o + 6] = light[c]; Q[o + 7] = falls[c]; Q[o + 8] = side[c] * m + sideUp[c] * (1 - m);
  }
  for (let c = 3; c < 9; c += 1) EF[c] = Q[c] + (Q[9 + c] - Q[c] + Q[18 + c] - Q[27 + c]) * 0.5 * eu + (Q[27 + c] - Q[c] + Q[18 + c] - Q[9 + c]) * 0.5 * ev;
  let n = 0;
  for (let k = 0; k < 4; k += 1) if (Q[k * 9 + 4] >= 127.5) n += 1;
  if (n === 4) { toned(Q, 4, waterPiece, true); return; }
  if (n === 0) { toned(Q, 4, landPiece, false); return; }
  const wetNear = EF[4] >= 127.5;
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
/** Where we stand along a face's two axes, as its own places have it (a face turned away: far off on the side that is the nearer). */
const STAND = new Float64Array(12);
const EYE = new Float64Array(3);
/**
 * The picture's columns all run over the land from ONE place: where a line from the eye straight down the SCREEN meets the land (under us when we look level, behind us when we look down). By that
 * place goes the order; by the place under us, columns at the sides crossed two patches the wrong way round, and walls had teeth.
 */
function standAll() {
  const M = CAM, b = M[0] * M[6] + M[1] * M[7] + M[2] * M[8], disc = b * b - (M[0] * M[0] + M[1] * M[1] + M[2] * M[2] - 1), t = b >= 0 ? 0 : disc > 0 ? -b - Math.sqrt(disc) : -b; // (It passes the world by: from where it comes nearest.)
  const px1 = M[0] + t * M[6], py1 = M[1] + t * M[7], pz1 = M[2] + t * M[8];
  EYE[0] = px1; EYE[1] = py1; EYE[2] = pz1;
  for (let n = 0; n < 6; n += 1) {
    const f = FACES[n], cn = px1 * f[0] + py1 * f[1] + pz1 * f[2], cu = px1 * f[3] + py1 * f[4] + pz1 * f[5], cv = px1 * f[6] + py1 * f[7] + pz1 * f[8];
    STAND[n * 2] = cn > 1e-3 ? cu / cn : cu > 0 ? 1e6 : -1e6;
    STAND[n * 2 + 1] = cn > 1e-3 ? cv / cn : cv > 0 ? 1e6 : -1e6;
  }
}
const sideOf = (t, axis) => STAND[t.face * 2 + axis] - ((axis === 0 ? t.a0 : t.b0) + t.side / 2);
/** The order of n parts of a stretch, each so wide, for one who stands at `c` parts from its start: the nearest first, along every way of looking. */
const nth = (k, n, c) => { const at = c < 0 ? 0 : c >= n ? n - 1 : c | 0; return k <= at ? at - k : k; };
function tile(b) {
  COUNT.tiles += 1;
  const M = CAM, A = b.at, { t, level } = b, r = t.side / S * 0.75;
  const cu = ((STAND[t.face * 2] - t.a0) / t.side) * S, cv = ((STAND[t.face * 2 + 1] - t.b0) / t.side) * S;
  const kx = W / 2 / M[12] + 0.01;
  // (Far from where the columns run from, all of a tile is looked at from one side.)
  b.turn = Math.abs(cu - 8) + Math.abs(cv - 8) > 120 ? ((Math.atan2(cv - 8, cu - 8) + 3.2) * 10.18) | 0 : -1;
  /** Whether a square of it (its middle place, half as wide as rr, its highest) can't be seen: aside, under the foot, or behind what is drawn. */
  const gone = (mid, rr, high) => {
    const X = A[mid], Y = A[mid + 1], Z = A[mid + 2], x = X - M[0], y = Y - M[1], z = Z - M[2], fw = x * M[9] + y * M[10] + z * M[11];
    if (fw < -rr) return true;
    const rt = x * M[3] + y * M[4] + z * M[5];
    if ((rt < 0 ? -rt : rt) > kx * fw + rr * 1.5) return true;
    if (above) return x * x + y * y + z * z > (horizon + rr) * (horizon + rr);
    const e = ((high > 0 ? high : 0) + 0.5 * SET.step) * lift, tf = fw + e * (X * M[9] + Y * M[10] + Z * M[11]);
    if (tf <= rr * 1.01) return false;
    const tw = x * M[6] + y * M[7] + z * M[8] + e * (X * M[6] + Y * M[7] + Z * M[8]) - rr, near1 = tw / (tf - rr), far1 = tw / (tf + rr), top1 = (near1 < far1 ? near1 : far1) * M[12] + M[14];
    if (top1 > HH) return true;
    const sx = (rt / fw) * M[12] + M[13], pad = ((rr * 1.2) / (tf - rr)) * M[12] + 1, l = sx - pad < 0 ? 0 : (sx - pad) | 0, q1 = sx + pad >= W ? W - 1 : (sx + pad) | 0;
    for (let q = l; q <= q1; q += 1) if (rowOf[q] >= top1) return false;
    return true;
  };
  for (let bj = 0; bj < 4; bj += 1) { const J = nth(bj, 4, cv / 4); for (let bi = 0; bi < 4; bi += 1) { const I = nth(bi, 4, cu / 4);
    COUNT.asked += 1;
    if (gone(((J * 16 + 8) * N + I * 16 + 8) * 3, r * 4, b.bTop[J * 4 + I])) { COUNT.hidden += 1; continue; }
    for (let gj = 0; gj < 2; gj += 1) { const jj = J * 2 + nth(gj, 2, cv / 2 - J * 2); for (let gi = 0; gi < 2; gi += 1) { const ii = I * 2 + nth(gi, 2, cu / 2 - I * 2), g = jj * 8 + ii;
      COUNT.asked += 1;
      if (gone(((jj * 8 + 4) * N + ii * 8 + 4) * 3, r * 2, b.gTop[g])) { COUNT.hidden += 1; continue; }
      if (b.gOne[g] === 1 && patch(b, level, jj * 2 * S + ii * 2, (jj * 8 * N + ii * 8), 8, b.gLow[g], b.gTop[g], 0, 0, b.gcLow[g], b.gcTop[g])) continue;
      for (let pj = 0; pj < 2; pj += 1) { const j = jj * 2 + nth(pj, 2, cv - jj * 2); for (let pi = 0; pi < 2; pi += 1) { const i = ii * 2 + nth(pi, 2, cu - ii * 2), p = j * S + i;
        COUNT.asked += 1;
        if (gone(((j * 4 + 2) * N + i * 4 + 2) * 3, r, b.top[p])) { COUNT.hidden += 1; continue; }
        patch(b, level, p, j * 4 * N + i * 4, 4, b.low[p], b.top[p], (cu - i) * 2, (cv - j) * 2, b.cLow[p], b.cTop[p]);
      } }
    } }
  } }
}
/** One patch, or four that are one (wide 8: drawn if it is one flat piece, else false). cu, cv: where we stand, in its halves. */
function patch(b, level, p, k, wide, low, top, cu, cv, cutLow, cutTop) {
  const M = CAM, A = b.at, mid = (k + (wide >> 1) * N + (wide >> 1)) * 3, X = A[mid], Y = A[mid + 1], Z = A[mid + 2], x = X - M[0], y = Y - M[1], z = Z - M[2];
  const fw = x * M[9] + y * M[10] + z * M[11], rt = x * M[3] + y * M[4] + z * M[5], d = Math.sqrt(x * x + y * y + z * z);
      const n = Math.min(TAB, (Math.sqrt(d > near ? d - near : 0) * tk) | 0);
      const mq = Math.round(16 * smooth((tL[n] - level - 0.2) / 0.6)), m = mq / 16;
      const st = SET.rows / (1 / (b.broad[p] * tLong[n]) + tTall[n]), L = Math.min(-2.01, 0.5 * Math.log2(FLOOR2 + st * st)), whole = Math.floor(L), thin = POWER[whole + 20];
      ST.thin = thin;
      ST.rise = smooth((0.9 - (L - whole)) * 1.25);
      const how = b.how[p], K = b.kind[p] & 127, E = b.edges[p];
      ST.edges = E; ST.tall = tTall[n]; ST.wetKind = b.wetKind[p]; ST.lake = b.lake[p] - 0.02; ST.level = b.fall[p] < 0.02; ST.label = how === 1 ? 100 : K;
      // THE PATCH'S OWN INKS: its kind, its sun, its haze; the light on its walls by how squarely the land lies to the sun, in five tones.
      const mu = b.sun[p];
      INK.kind = O.WATER[K] === 1 ? K : kindOf(K, (b.low[p] + b.top[p]) / 2, mu); INK.mu = mu; INK.part = tPart[n] < 0 ? -tPart[n] : tPart[n] * C.air.light[Math.max(0, Math.min(C.AIR_BINS - 1, Math.round(((mu - C.AIR_LOW) / (1 - C.AIR_LOW)) * (C.AIR_BINS - 1))))]; INK.gi = Math.min(V.GW - 1, Math.max(0, (((rt / Math.max(fw, 1e-7)) * M[12] + M[13]) / V.SN) | 0));
      INK.tone = b.tone[p]; INK.bare = b.bare[p];
      const s0 = Math.max(0, Math.floor(cutLow / SET.step + 0.5)), s1 = Math.max(0, Math.floor(cutTop / SET.step + 0.5));
      // (How far the steps stand, by how tall one is here: from two and a half cells, whole at five; under that they lie down into the slope.)
      const stands = smooth((SET.step * tTall[n] - 2.5) / 2.5);
      ST.shaded = (E & 1) !== 0 || (how !== 1 && (E & 4) !== 0) ? 2 : how !== 1 && (E & 8) !== 0 ? 1 : 0;
      if ((E & 2) === 0 && ((E & 16) === 0 || how === 1) && (how === 1 ? top > 0 || low > -0.07 || top - low < 0.06 : how === 2 && (s0 === s1 || ST.level) && b.bend[p] * tTall[n] < 1.5 && (wide === 4 || top - low < 0.08))) {
        COUNT.flat += 1;
        for (let q = 0; q < 4; q += 1) { const c = k + (q === 1 || q === 2 ? wide : 0) + (q > 1 ? wide * N : 0), o = q * 5, hh = Math.max(0, b.h[c] * m + b.up[c] * (1 - m)); PT[o] = A[c * 3]; PT[o + 1] = A[c * 3 + 1]; PT[o + 2] = A[c * 3 + 2]; PT[o + 3] = how === 1 ? ST.lake : hh; PT[o + 4] = how === 1 ? 0 : b.falls[c] * (s0 * SET.step - hh); }
        if (how === 1) { const dd = -(low + top) / 2, c = inkFor(2, dd < SEA_AT[0] ? 0 : dd < SEA_AT[1] ? 1 : dd < SEA_AT[2] ? 2 : dd < SEA_AT[3] ? 3 : 4, ST.shaded); piece(PT, 0, 4, 0, c, c); } else piece(PT, 0, 4, stands, inkFor(0, 3, ST.shaded), inkFor(1, INK.bare > 0 ? bedOf(s0 * SET.step) : 0, ST.shaded));
        return true;
      }
      if (wide === 8) return false;
      COUNT.snipped += 1;
      // CUT, unless it is kept as it is wanted: by the map, the step, and from which side we look (its order).
      const turn = Math.abs(cu) < 6 && Math.abs(cv) < 6 ? (cu | 0) * 13 + (cv | 0) + 200 : (b.turn >= 0 ? b.turn : ((Math.atan2(cv, cu) + 3.2) * 10.18) | 0), key = mq | turn << 10;
      if (b.pool === null) b.pool = new Float32Array(26000);
      if (b.key[p] !== key) {
        COUNT.cut += 1;
        for (let go = 0; go < 2; go += 1) {
          REC.to = b.pool; REC.at = b.fill;
          if (how !== 0 && b.bend[p] * tTall[n] < 1.5 && b.bend[p] < 0.06) bit(A, b, k, 4, 4, m, cu / 2, cv / 2);
          else for (let yn = 0; yn < 2; yn += 1) for (let xn = 0; xn < 2; xn += 1) { const y1 = nth(yn, 2, cv), x1 = nth(xn, 2, cu); bit(A, b, k + y1 * 2 * N + x1 * 2, 2, 2, m, cu - x1, cv - y1); }
          if (REC.at < 1e9) break;
          // (Its store is full of cuts gone by: emptied.)
          b.key.fill(-1); b.fill = 0;
        }
        b.key[p] = key; b.off[p] = b.fill; b.len[p] = REC.at < 1e9 ? REC.at - b.fill : 0; b.fill += b.len[p];
      }
      const P = b.pool;
      for (let o = b.off[p], end = o + b.len[p]; o < end;) {
        const count = P[o], which = P[o + 2], lit = P[o + 3];
        if (P[o + 1] === 2) { const own = INK.kind; if (O.WATER[own] !== 1) INK.kind = ST.wetKind; const c = inkFor(2, which, lit); INK.kind = own; ST.label = 100; piece(P, o + 4, count, 0, c, c); ST.label = K; } else {
          ST.label = K;
          const zz = which * SET.step;
          piece(P, o + 4, count, stands, inkFor(0, 3, lit), inkFor(1, INK.bare > 0 ? bedOf(zz) : 0, lit));
        }
        o += 4 + count * 5;
      }
      return true;
}
function draw(v, c, w, h, out, heights = null) {
  V = v; C = c; W = w; HH = h; px = out; zb = heights; lift = c.lift;
  if (rowOf.length < W) { rowOf = new Int32Array(W); foot = new Float32Array(W); TOP = new Float64Array(W); LOW = new Float64Array(W); }
  const { CE, M, D } = c;
  for (let o = 0; o < 12; o += 3) { CAM[o] = M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2]; CAM[o + 1] = M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2]; CAM[o + 2] = M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]; }
  CAM[12] = c.r / c.camK; CAM[13] = c.cx - 0.5; CAM[14] = c.cy - 0.5;
  MEMO2.fill(0);
  HUES.fill(0);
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
  standAll();
  above = fw > 0 && (dn / fw) * CAM[12] + CAM[14] < HH + 2;
  rowOf.fill(HH - 1, 0, W);
  foot.fill(9, 0, W);
  for (const [dot, n] of dots) if (dot > -0.75) visit(V.wt.roots[n]);
}
/** As a plant of run.cjs: over the engine's own sky, and where every cell lies on the land. */
const FRAME = { P: null, ms: 0 };
function plant(v, c) {
  O = plant.PAPERS.OPEN;
  lb = FRAME.labels = new Uint8Array(v.width * v.height).fill(255);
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
  // (Under the net today's sheets are neither worked out nor painted; the engine's own samples and its sky still are.)
  const none = [['paper.ts', 'export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {', 'export function paperBlock(v: PaperView, xs: number, xe: number, ys: number, ye: number, s00: number): void {\n  if (s00 > -1) return;'], ['paper.ts', 'export function paperHeights(v: PaperView): void {', 'export function paperHeights(v: PaperView): void {\n  INK.fill(0); STAMP.is += 1; hueFor(v.world);\n  if (v.GW > 0) return;']];
  const L = load({ plants: [...plants, ...none], bare: true }), old = load({ bare: true }), read = load({ bare: true });
  for (const l of [L, old, read]) l.FIN.READ.on = true;
  L.PAPER.on = old.PAPER.on = true;
  O = L.PAPERS.OPEN;
  const mid = (a, at = 0.5) => { const s = a.slice().sort((p, q) => p - q); return +s[Math.floor(s.length * at)].toFixed(2); };
  const rows = [], only = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : [0, 1, 2, 3, 4, 5];
  for (const [kind, nth, away, way] of [['temperate', 0, 1.012, 'drag'], ['temperate', 0, 1.05, 'drag'], ['temperate', 0, 2.2, 'drag'], ['desert', 4, 1.012, 'drag'], ['desert', 4, 1.5, 'drag'], ['temperate', 0, 1.006, 'down']].filter((_, n) => only.includes(n))) {
    const down = way === 'down', conf = { kind, nth, away, path: way, frames: down ? 150 : 90, skip: down ? 0 : 40, W: w0, H: h0, clouds: false };
    const times = [], wholes = [];
    for (const k of Object.keys(COUNT)) COUNT[k] = 0;
    let lastPx = null;
    globalThis.STEADY = (v, c) => {
      const b = COUNT.bakeMs, t = performance.now();
      draw(v, c, v.width, v.height, v.pixels);
      const took = performance.now() - t - (COUNT.bakeMs - b);
      if (took > 5000) throw new Error('a picture took 5 s');
      times.push(took);
    };
    const T1 = L.T.terrainDraw;
    L.T = { ...L.T, terrainDraw: (...a) => { const b = COUNT.bakeMs, t = performance.now(), o = T1(...a); wholes.push(performance.now() - t - (COUNT.bakeMs - b)); return o; } };
    fly(L, conf, (f) => { lastPx = f.px; });
    L.T = { ...L.T, terrainDraw: T1 };
    globalThis.STEADY = undefined;
    if (process.argv[4]) { require('node:fs').mkdirSync(process.argv[4], { recursive: true }); require('node:fs').appendFileSync(process.argv[4] + '/net2.rgba', Buffer.from(lastPx.buffer.slice(0))); }
    const whole = (l) => { const T0 = l.T.terrainDraw, tt = []; l.T = { ...l.T, terrainDraw: (...a) => { const t = performance.now(); const o = T0(...a); tt.push(performance.now() - t); return o; } }; fly(l, conf, () => {}); l.T = { ...l.T, terrainDraw: T0 }; return tt.slice(down ? 20 : -60); };
    const mine = times.slice(down ? 20 : -60), mineAll = wholes.slice(down ? -130 : -60), a = whole(old), b = whole(read), per = (k) => Math.round(COUNT[k] / times.length);
    rows.push({ view: `${kind} ${away} ${way}`, tiles: per('tiles'), asked: per('asked'), hidden: per('hidden'), flat: per('flat'), snipped: per('snipped'), 'cut anew': per('cut'), pieces: per('pieces'), behind: per('behind'), 'THE NET, ms: mid / 95%': `${mid(mine)} / ${mid(mine, 0.95)}`, 'WHOLE, with the net': `${mid(mineAll)} / ${mid(mineAll, 0.95)}`, 'bake, ms a tile': +(COUNT.bakeMs / Math.max(1, COUNT.baked)).toFixed(2), "today's paper, whole": `${mid(a)} / ${mid(a, 0.95)}`, 'readable, whole': `${mid(b)} / ${mid(b, 0.95)}` });
  }
  console.table(rows);
}
