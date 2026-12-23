// What the cured walk COSTS, written lean: the same walk over the same tiles (two levels, the sheets' edges, the shores, the walls, the shade), its inks out of a table. Beside today's paper on the same
// machine, in turns. Not a verdict (that is the laptop's): does the way of drawing fit a picture's time at all?
//   node Temp/paper-steady/lean.cjs [W H]
const { load, fly } = require('../terrain-readable/lib.cjs');
const { plants } = require('./cured.cjs');
const N = 65, SIDE = 64, FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const FX = Float64Array.from(FACES.flat());
const TAB = 1024;
const tWide = new Float64Array(TAB + 2), tLong = new Float64Array(TAB + 2), tTall = new Float64Array(TAB + 2), tLevel = new Int32Array(TAB + 2), tMix = new Float64Array(TAB + 2), tGo = new Float64Array(TAB + 2), tHaze = new Int32Array(TAB + 2);
let points = 0, leaps = 0;
/** What is baked with a tile, once: height, how steep it lies broadly, its kind, how far each place is from anything that changes (edges at the finest step, shores, kinds, shade). */
const BAKED = new WeakMap();
function bakedOf(O, v, t) {
  const s = O.sheetOf(v.wt, t, O.FAMILY, v.frame, v.clock);
  let b = BAKED.get(s);
  if (b !== undefined) return b;
  const broad = new Float32Array(N * N), shade = new Uint8Array(N * N);
  let q = t;
  for (let n = 0; n < 2 && q.parent !== null; n += 1) q = q.parent;
  const R = q.rise ?? O.risesOf(q);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const a = t.a0 + (i / SIDE) * t.side, c = t.b0 + (j / SIDE) * t.side;
    const u = Math.min(15.999, ((a - q.a0) / q.side) * 16), w = Math.min(15.999, ((c - q.b0) / q.side) * 16), x = u % 1, y = w % 1, k = (w | 0) * 17 + (u | 0);
    broad[j * N + i] = (R[k] * (1 - x) + R[k + 1] * x) * (1 - y) + (R[k + 17] * (1 - x) + R[k + 18] * x) * y;
    shade[j * N + i] = O.castAt(t, a, c, 1, v.clock) > s.height[j * N + i] + 0.03 ? 1 : 0;
  }
  // (In places, by a chamfer both ways: a leap of so many can pass nothing.)
  const clear = new Uint8Array(N * N);
  const H = s.height, F = s.pool, K = s.kind, st = 1 / 32;
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const k = j * N + i;
    let same = i > 0 && j > 0 && i < SIDE && j < SIDE ? 30 : 0;
    for (let y = -1; y <= 1 && same > 0; y += 1) for (let x = -1; x <= 1; x += 1) { const o = k + y * N + x; if (Math.floor(H[o] / st) !== Math.floor(H[k] / st) || F[o] > 127 !== F[k] > 127 || K[o] !== K[k] || shade[o] !== shade[k]) { same = 0; break; } }
    clear[k] = same;
  }
  for (let y = 1; y < SIDE; y += 1) for (let x = 1; x < SIDE; x += 1) { const k = y * N + x; clear[k] = Math.min(clear[k], clear[k - 1] + 1, clear[k - N] + 1, clear[k - N - 1] + 1, clear[k - N + 1] + 1); }
  for (let y = SIDE - 1; y > 0; y -= 1) for (let x = SIDE - 1; x > 0; x -= 1) { const k = y * N + x; clear[k] = Math.min(clear[k], clear[k + 1] + 1, clear[k + N] + 1, clear[k + N + 1] + 1, clear[k + N - 1] + 1); }
  b = { h: H, wet: F, kind: K, broad, shade, clear, face: t.face, a0: t.a0, b0: t.b0, side: t.side, per: SIDE / t.side, up: null, tile: t };
  BAKED.set(s, b);
  return b;
}
const INKS = new Int32Array(1 << 14);
const CUR = new Array(16).fill(null);
function find(O, v, c, face, a, b, level) {
  const t = c.finest(v.wt, face, a, b, level, v.frame);
  const q = bakedOf(O, v, t);
  if (q.up === null && t.parent !== null) q.up = bakedOf(O, v, t.parent);
  CUR[level] = q;
  return q;
}
function walk(O, v, c, W, H, px) {
  const { CE, M, camK, cx, cy, r, D, lift } = c;
  const turn = (o) => [M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2], M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2], M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]];
  const [Cx, Cy, Cz] = turn(0), [Rx, Ry, Rz] = turn(3), [Dx, Dy, Dz] = turn(6), [Fx, Fy, Fz] = turn(9);
  // BY DISTANCE ALONE, so once a picture: how much ground a cell covers, the level, how far on the walk goes, the haze.
  const near = D - 1, dMost = Math.sqrt(D * D - 1) * 1.6 + 0.1, tk = TAB / Math.sqrt(dMost - near);
  for (let n = 0; n <= TAB + 1; n += 1) {
    const d = near + (n / tk) ** 2, facing = Math.max(0.0, (D * D - 1 - d * d) / (2 * d)), wide = d / v.focal, long = wide / Math.max(0.04, facing);
    tWide[n] = wide; tLong[n] = long; tTall[n] = (lift / wide) * Math.sqrt(Math.max(0, 1 - Math.min(1, facing * facing)));
    const l = Math.max(1, Math.min(13, Math.log2(0.125 / (1.2 * c.READ_APART * (wide / Math.sqrt(Math.max(0.12, facing))))) - 1 - Math.max(0, Math.min(1.2, 0.4 * (Math.log2(long / wide) - 1.2)))));
    tLevel[n] = l | 0;
    const g = l - (l | 0), m = (g - 0.3) / 0.6; tMix[n] = m <= 0 ? 0 : m >= 1 ? 1 : m * m * (3 - 2 * m);
    tGo[n] = Math.min(long, (0.125 / 2 ** (l | 0)) * 0.35);
    tHaze[n] = Math.min(7, (d / dMost) * 8) | 0;
  }
  const y0 = cy - 0.5;
  for (let X = 0; X < W; X += 1) {
    const u = ((X + 0.5 - cx) / r) * camK;
    const ax = Fx + u * Rx, ay = Fy + u * Ry, az = Fz + u * Rz, alen = Math.sqrt(ax * ax + ay * ay + az * az);
    const e0 = ax / alen, e1 = ay / alen, e2 = az / alen;
    const nx = e1 * Dz - e2 * Dy, ny = e2 * Dx - e0 * Dz, nz = e0 * Dy - e1 * Dx;
    const s = nx * Cx + ny * Cy + nz * Cz;
    if (s * s >= 0.999999) continue;
    const rho = Math.sqrt(1 - s * s), m0 = Math.sqrt(D * D - s * s);
    const I0 = (Cx - s * nx) / m0, I1 = (Cy - s * ny) / m0, I2 = (Cz - s * nz) / m0;
    const ka = (alen / camK) * r;
    const thT = Math.acos(rho / m0), end = thT + Math.acos(rho / Math.sqrt((1 + 1.35 * lift) ** 2 - s * s));
    for (let side = 0; side < 2; side += 1) {
      const sg = side === 0 ? 1 : -1;
      const J0 = (ny * I2 - nz * I1) * sg, J1 = (nz * I0 - nx * I2) * sg, J2 = (nx * I1 - ny * I0) * sg;
      const g0 = s * nx, g1 = s * ny, g2 = s * nz;
      // (In the column's own plane: a ahead, b down the screen.)
      const a0 = (g0 - Cx) * e0 + (g1 - Cy) * e1 + (g2 - Cz) * e2, b0 = (g0 - Cx) * Dx + (g1 - Cy) * Dy + (g2 - Cz) * Dz;
      const aI = rho * (I0 * e0 + I1 * e1 + I2 * e2), bI = rho * (I0 * Dx + I1 * Dy + I2 * Dz), aJ = rho * (J0 * e0 + J1 * e1 + J2 * e2), bJ = rho * (J0 * Dx + J1 * Dy + J2 * Dz);
      const g = g0 * e0 + g1 * e1 + g2 * e2, gd = g0 * Dx + g1 * Dy + g2 * Dz; // (what the lift moves)
      const rowOf = (cc, ss, z) => { const pa = a0 + aI * cc + aJ * ss + z * lift * (g + aI * cc + aJ * ss), pb = b0 + bI * cc + bJ * ss + z * lift * (gd + bI * cc + bJ * ss); return pa > 1e-9 ? (pb / pa) * ka + y0 : pb > 0 ? 1e6 : -1e6; };
      const nadir = rowOf(1, 0, 0), up = rowOf(Math.cos(1e-3 * near), Math.sin(1e-3 * near), 0) < nadir;
      if (up ? nadir < 0 : nadir > H) continue;
      if (!up && nadir > 9e5) continue;
      let tau = 0;
      const edge = up ? H + 1 : -2;
      if (up ? nadir > edge : nadir < edge) { let lo = 0, hi = thT; for (let n = 0; n < 16; n += 1) { const mid = (lo + hi) / 2, yy = rowOf(Math.cos(mid), Math.sin(mid), 1.35); if (up ? yy > edge : yy < edge) lo = mid; else hi = mid; } tau = lo; }
      let row = up ? Math.min(H - 1, Math.floor(nadir)) : Math.max(0, Math.floor(nadir) + 1);
      let cc = Math.cos(tau), ss = Math.sin(tau), id = -1, was = 0, wasWet = false, wasShade = 0, first = true, foot = 0, ink = 0;
      const stop = up ? -1 : H, way = up ? -1 : 1;
      for (let guard = 0; guard < 2500 && row !== stop && tau < end; guard += 1) {
        points += 1;
        const x = g0 + rho * (cc * I0 + ss * J0), y = g1 + rho * (cc * I1 + ss * J1), z = g2 + rho * (cc * I2 + ss * J2);
        const ex = x - Cx, ey = y - Cy, ez = z - Cz, d = Math.sqrt(ex * ex + ey * ey + ez * ez);
        const n = (Math.sqrt(d > near ? d - near : 0) * tk) | 0;
        const px0 = x < 0 ? -x : x, py0 = y < 0 ? -y : y, pz0 = z < 0 ? -z : z;
        const face = px0 >= py0 && px0 >= pz0 ? (x >= 0 ? 0 : 1) : py0 >= pz0 ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5;
        const f = face * 9, q1 = 1 / (x * FX[f] + y * FX[f + 1] + z * FX[f + 2]);
        const a = (x * FX[f + 3] + y * FX[f + 4] + z * FX[f + 5]) * q1, b = (x * FX[f + 6] + y * FX[f + 7] + z * FX[f + 8]) * q1;
        const level = tLevel[n];
        let t = CUR[level];
        if (t === null || t.face !== face || a < t.a0 || a > t.a0 + t.side || b < t.b0 || b > t.b0 + t.side) t = find(O, v, c, face, a, b, level);
        let gu = (a - t.a0) * t.per, gv = (b - t.b0) * t.per;
        let i = gu | 0, j = gv | 0;
        if (i > 63) i = 63;
        if (j > 63) j = 63;
        let fu = gu - i, fv = gv - j, k = j * N + i;
        let A = t.h;
        let h = (A[k] * (1 - fu) + A[k + 1] * fu) * (1 - fv) + (A[k + N] * (1 - fu) + A[k + N + 1] * fu) * fv;
        let F = t.wet;
        let wet = (F[k] * (1 - fu) + F[k + 1] * fu) * (1 - fv) + (F[k + N] * (1 - fu) + F[k + N + 1] * fu) * fv;
        const mix = tMix[n];
        let free = t.clear[k] / t.per;
        if (mix < 1 && t.up !== null) {
          const o = t.up;
          gu = (a - o.a0) * o.per; gv = (b - o.b0) * o.per;
          i = gu | 0; j = gv | 0;
          if (i > 63) i = 63;
          if (j > 63) j = 63;
          fu = gu - i; fv = gv - j;
          const k2 = j * N + i;
          A = o.h; F = o.wet;
          h = h * mix + ((A[k2] * (1 - fu) + A[k2 + 1] * fu) * (1 - fv) + (A[k2 + N] * (1 - fu) + A[k2 + N + 1] * fu) * fv) * (1 - mix);
          wet = wet * mix + ((F[k2] * (1 - fu) + F[k2 + 1] * fu) * (1 - fv) + (F[k2 + N] * (1 - fu) + F[k2 + N + 1] * fu) * fv) * (1 - mix);
          const f2 = o.clear[k2] / o.per;
          if (f2 < free) free = f2;
        }
        const long = tLong[n], tall = tTall[n];
        const st = 10 / (1 / (t.broad[k] * long + 1e-9) + tall);
        const lg = Math.min(-2.01, 0.5 * Math.log2(0.0016 + st * st)), whole = Math.floor(lg), thin = 2 ** whole;
        let rise = (0.9 - (lg - whole)) / 0.8;
        rise = rise <= 0 ? 0 : rise >= 1 ? 1 : rise * rise * (3 - 2 * rise);
        const isWet = wet > 127, isShade = t.shade[k];
        const id1 = Math.floor((h + 8) / thin);
        const z1 = isWet ? -0.02 : ((id1 & 1) === 0 ? id1 : id1 - 1 + rise) * thin - 8;
        if (first) { first = false; id = id1; foot = z1; was = h; wasWet = isWet; wasShade = isShade; }
        // THE TREAD to here on the sheet it was on, then the wall up to this one's.
        const same = id1 === id && isWet === wasWet && isShade === wasShade;
        let c2 = cc, s2 = ss;
        const ty = rowOf(c2, s2, foot);
        const kind = t.kind[k] & 31;
        const at = (kind << 9) | ((id1 & 7) << 6) | (tHaze[n] << 3) | (isShade << 2) | (wasWet ? 2 : 0);
        ink = INKS[at];
        if (up) { while (row >= ty && row >= 0) { px[row * W + X] = ink; row -= 1; } } else while (row <= ty && row < H) { px[row * W + X] = ink; row += 1; }
        if (!same) {
          if (z1 > foot) {
            const wy = rowOf(c2, s2, z1), w = INKS[at | 1];
            if (up) { while (row >= wy && row >= 0) { px[row * W + X] = w; row -= 1; } } else while (row <= wy && row < H) { px[row * W + X] = w; row += 1; }
          }
          id = id1; wasWet = isWet; wasShade = isShade;
        }
        foot = z1; was = h;
        // ON: a row's worth, or as far as the land says nothing changes.
        let go = tGo[n];
        free = free * 0.6 * 0.7; if (free > go) { go = free < go * 12 ? free : go * 12; leaps += 1; }
        const dt = go / rho, d2 = dt * dt, cd = 1 - d2 * (0.5 - d2 / 24), sd = dt * (1 - d2 * (1 / 6 - d2 / 120));
        tau += dt;
        const c3 = cc * cd - ss * sd;
        ss = ss * cd + cc * sd;
        cc = c3;
      }
    }
  }
}
const [W, H] = [Number(process.argv[2] ?? 480), Number(process.argv[3] ?? 270)];
const L = load({ plants, bare: true });
const old = load({ bare: true });
for (const l of [L, old]) { l.FIN.READ.on = true; l.PAPER.on = true; }
const read = load({ bare: true });
read.FIN.READ.on = true;
for (let n = 0; n < INKS.length; n += 1) INKS[n] = 0xff000000 | (Math.imul(n, 0x9e3779b1) >>> 8);
const mid = (a) => { const s = a.slice().sort((p, q) => p - q); return +s[s.length >> 1].toFixed(2); };
const rows = [];
for (const [kind, nth, away, way] of [['temperate', 0, 1.012, 'drag'], ['temperate', 0, 1.05, 'drag'], ['temperate', 0, 1.5, 'drag'], ['temperate', 0, 2.2, 'drag'], ['desert', 4, 1.012, 'drag'], ['desert', 4, 1.5, 'drag']]) {
  const conf = { kind, nth, away, path: way, frames: 90, skip: 40, W, H, clouds: false, white: true };
  const times = [];
  let pts = 0, lp = 0, count = 0;
  const px = new Uint32Array(W * H);
  globalThis.STEADY = (v, c) => { points = 0; leaps = 0; CUR.fill(null); const O = L.PAPERS.OPEN; const t = performance.now(); walk(O, v, c, W, H, px); times.push(performance.now() - t); pts += points; lp += leaps; count += 1; };
  fly(L, conf, () => {});
  globalThis.STEADY = undefined;
  if (process.argv[4]) { require('node:fs').mkdirSync(process.argv[4], { recursive: true }); require('node:fs').appendFileSync(process.argv[4] + '/lean.rgba', Buffer.from(px.buffer)); }
  const lean = mid(times.slice(-60));
  // (Today's, whole ground, and the readable one: the whole call, by the same clock.)
  const whole = (l) => { const T0 = l.T.terrainDraw, tt = []; l.T = { ...l.T, terrainDraw: (...a) => { const t = performance.now(); const o = T0(...a); tt.push(performance.now() - t); return o; } }; fly(l, conf, () => {}); l.T = { ...l.T, terrainDraw: T0 }; return mid(tt.slice(-60)); };
  rows.push({ world: kind, away, 'points a picture': Math.round(pts / count), 'leaps': Math.round(lp / count), 'the walk, ms': lean, "today's paper, whole ground, ms": whole(old), 'readable, whole ground, ms': whole(read) });
}
console.table(rows);
