// ONE VALLEY, drawn. A mesh of the ground, finer the nearer (its corners always stand on the same places of the land and glide into the coarser mesh, so nothing jumps), and on it every stone, tuft and reed near
// enough to be told, each at its own place for good. Each cell of the picture is the middle of `ss` x `ss` looks. The shadows are one sun's: worked out over all the land for what is far, and by looking from the sun for what is near.
const { rnd, hash, clamp, smooth, lerp, noise } = require('./num.cjs');
const { FINE, WIDE, WD } = require('./make.cjs');
const { ON } = require('./land.cjs'), makeSky = require('./sky.cjs');
const K = { NONE: 0, GROUND: 1, STONE: 2, LEAF: 3 };

/** The inks: as the site's new ground has them under a sun like ours (its `ground-inks.ts`), three more of my own between them. */
const INK = [];
INK[ON.ROCK] = [112, 108, 116]; INK[ON.GRAVEL] = [150, 147, 138]; INK[ON.SCREE] = [128, 122, 126]; INK[ON.SAND] = [200, 180, 140]; INK[ON.SOIL] = [116, 95, 76]; INK[ON.GRASS] = [106, 150, 62];
INK[ON.DRY] = [172, 158, 84]; INK[ON.HEATH] = [132, 124, 72]; INK[ON.SEDGE] = [96, 128, 52]; INK[ON.REED] = [122, 128, 62]; INK[ON.SNOW] = [214, 220, 234]; INK[ON.MOSS] = [120, 136, 70];
const DEEP = [20, 58, 74], FOAM = [226, 236, 240];

module.exports = function drawer(land, W, H, ss = 3) {
  const { L, M } = land, SW = W * ss, SH = H * ss, N = SW * SH, seed = land.seed;
  const ZB = new Float32Array(N), A0 = new Float32Array(N), A1 = new Float32Array(N), A2 = new Float32Array(N), VB = new Float32Array(N), KB = new Uint8Array(N), IB = new Uint8Array(N);
  const WB = new Float32Array(N), W0 = new Float32Array(N), W1 = new Float32Array(N), W2 = new Float32Array(N), WU = new Uint8Array(N);
  const out = new Uint32Array(W * H);

  // ---- Three corners filled in. `P`: x, y on the screen and one over the way there, then three numbers to carry over.
  const P = new Float64Array(18);
  function fill(kind, ink, own, zb, a0, a1, a2, kb) {
    const x0 = P[0], y0 = P[1], x1 = P[6], y1 = P[7], x2 = P[12], y2 = P[13], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (area === 0 || area !== area) return;
    let xs = Math.ceil(Math.min(x0, x1, x2) - 0.5), xe = Math.floor(Math.max(x0, x1, x2) - 0.5), ys = Math.ceil(Math.min(y0, y1, y2) - 0.5), ye = Math.floor(Math.max(y0, y1, y2) - 0.5);
    if (xs < 0) xs = 0; if (ys < 0) ys = 0; if (xe >= SW) xe = SW - 1; if (ye >= SH) ye = SH - 1;
    if (xs > xe || ys > ye) return;
    const q = 1 / area, w0 = P[2], w1 = P[8], w2 = P[14], b1x = (y2 - y0) * q, b1y = -(x2 - x0) * q, b2x = -(y1 - y0) * q, b2y = (x1 - x0) * q;
    for (let y = ys; y <= ye; y += 1) {
      const fy = y + 0.5 - y0;
      let b1 = (xs + 0.5 - x0) * b1x + fy * b1y, b2 = (xs + 0.5 - x0) * b2x + fy * b2y;
      for (let i = y * SW + xs, e = y * SW + xe; i <= e; i += 1, b1 += b1x, b2 += b2x) {
        const b0 = 1 - b1 - b2;
        if (b0 < -1e-9 || b1 < -1e-9 || b2 < -1e-9) continue;
        const w = b0 * w0 + b1 * w1 + b2 * w2;
        if (w <= zb[i]) continue;
        const z = 1 / w, c0 = b0 * w0 * z, c1 = b1 * w1 * z, c2 = b2 * w2 * z;
        zb[i] = w; a0[i] = c0 * P[3] + c1 * P[9] + c2 * P[15]; a1[i] = c0 * P[4] + c1 * P[10] + c2 * P[16]; a2[i] = c0 * P[5] + c1 * P[11] + c2 * P[17];
        kb[i] = kind; if (kb === KB) { VB[i] = own; IB[i] = ink; }
      }
    }
  }
  // ---- The same from the sun: how near to it the nearest thing is. Two squares: close round the eye, and wider.
  const SM = 2048, near = [{ r: 13, map: new Float32Array(SM * SM) }, { r: 75, map: new Float32Array(SM * SM) }];
  const T = new Float64Array(9);
  function shade3(s) {
    const map = s.map, x0 = T[0], y0 = T[1], x1 = T[3], y1 = T[4], x2 = T[6], y2 = T[7], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (area === 0 || area !== area) return;
    let xs = Math.ceil(Math.min(x0, x1, x2) - 0.5), xe = Math.floor(Math.max(x0, x1, x2) - 0.5), ys = Math.ceil(Math.min(y0, y1, y2) - 0.5), ye = Math.floor(Math.max(y0, y1, y2) - 0.5);
    if (xs < 0) xs = 0; if (ys < 0) ys = 0; if (xe >= SM) xe = SM - 1; if (ye >= SM) ye = SM - 1;
    if (xs > xe || ys > ye) return;
    const q = 1 / area;
    for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
      const b1 = ((x + 0.5 - x0) * (y2 - y0) - (y + 0.5 - y0) * (x2 - x0)) * q, b2 = ((y + 0.5 - y0) * (x1 - x0) - (x + 0.5 - x0) * (y1 - y0)) * q, b0 = 1 - b1 - b2;
      if (b0 < 0 || b1 < 0 || b2 < 0) continue;
      const d = b0 * T[2] + b1 * T[5] + b2 * T[8], i = y * SM + x;
      if (d > map[i]) map[i] = d;
    }
  }

  // ---- The far shadows: over every column, how high the sun's lowest ray passes.
  let farFor = '', FS = null, WS = null;
  function farShadow(sun) {
    const name = sun.join();
    if (farFor === name) return;
    farFor = name;
    const long = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1]) || 1e-6, dx = sun[0] / long, dy = sun[1] / long, fallBy = sun[2] / long;
    const run = (Z, n, cell, start) => {
      const S = new Float32Array(n * n), ax = Math.abs(dx) > Math.abs(dy), k = 1 / Math.max(Math.abs(dx), Math.abs(dy)), side = ax ? dy * k : dx * k, by = (ax ? dx : dy) > 0 ? 1 : -1, drop = fallBy * k * cell;
      for (let a = by > 0 ? n - 1 : 0; a >= 0 && a < n; a -= by) for (let b = 0; b < n; b += 1) {
        const i = ax ? a * 1 + b * n : a * n + b, a2 = a + by, b2 = b + side, c = Math.floor(b2), t = b2 - c;
        if (a2 < 0 || a2 >= n || c < 0 || c + 1 >= n) { S[i] = start ? start(i % n, (i / n) | 0) : -1e9; continue; }
        const p = ax ? a2 + c * n : a2 * n + c, q = ax ? p + n : p + 1;
        S[i] = Math.max(Z[p] * (1 - t) + Z[q] * t, S[p] * (1 - t) + S[q] * t) - drop;
      }
      return S;
    };
    WS = run(L.wide.Z, WIDE, WD, null);
    const h = FINE / 2; FS = run(land.carved(), FINE, 1, (i, j) => { const X = clamp(Math.round((i - h + L.ox) / WD), 0, WIDE - 1), Y = clamp(Math.round((j - h + L.oy) / WD), 0, WIDE - 1); return WS[Y * WIDE + X]; });
  }
  const readS = (S, n, x, y) => { x = clamp(x, 0, n - 1.01); y = clamp(y, 0, n - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * n + i; return (S[k] * (1 - u) + S[k + 1] * u) * (1 - v) + (S[k + n] * (1 - u) + S[k + n + 1] * u) * v; };
  const farLit = (x, y, z) => { const s = land.share(x, y); if (M.dug !== null) z += M.dug.depth(x, y); /* (what was dug since casts its shadow in the near squares only) */ let v = 0; if (s > 0) v += s * smooth((z - readS(FS, FINE, x + FINE / 2, y + FINE / 2) + 0.35) / 0.7); if (s < 1) v += (1 - s) * smooth((z - readS(WS, WIDE, (x + L.ox) / WD, (y + L.oy) / WD) + 6) / 9); return v; };

  // ---- The ground's mesh, a tile at a time: 32 x 32 squares; kept while they are wanted.
  const TL = 32, TN = TL + 1, FINEST = 0.125, tiles = new Map(), G = { z: 0, cut: 0, soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0 };
  let turn = 0;
  const tileKey = (l, i, j) => l * 1e12 + (i + 5e5) * 1e6 + j + 5e5;
  function tile(l, i, j) {
    const key = tileKey(l, i, j);
    let t = tiles.get(key);
    if (t === undefined) {
      const q = FINEST * 2 ** l, m = TN + 2, z = new Float32Array(m * m), v = new Float32Array(TN * TN * 6);
      let [lo, hi] = [1e9, -1e9];
      for (let b = 0; b < m; b += 1) for (let a = 0; a < m; a += 1) {
        land.ground((i * TL + a - 1) * q, (j * TL + b - 1) * q, G, q); z[b * m + a] = G.z;
        if (a > 0 && b > 0 && a <= TN && b <= TN) { const k = ((b - 1) * TN + a - 1) * 6; v[k] = G.z; v[k + 3] = G.cut; if (G.z < lo) lo = G.z; if (G.z > hi) hi = G.z; }
      }
      // (What the coarser mesh says at the corners the two share: this one glides into it.)
      for (let b = 0; b < TN; b += 2) for (let a = 0; a < TN; a += 2) { land.ground((i * TL + a) * q, (j * TL + b) * q, G, 2 * q); const k = (b * TN + a) * 6; v[k + 4] = G.z; v[k + 5] = G.cut; }
      for (let b = 0; b < TN; b += 1) for (let a = 0; a < TN; a += 1) { const k = (b + 1) * m + a + 1, gx = (z[k - 1] - z[k + 1]) / (2 * q), gy = (z[k - m] - z[k + m]) / (2 * q), n = 1 / Math.sqrt(1 + gx * gx + gy * gy), o = (b * TN + a) * 6; v[o + 1] = gx * n; v[o + 2] = gy * n; }
      t = { v, lo, hi, used: 0 }; tiles.set(key, t);
    }
    t.used = turn;
    return t;
  }
  const forget = () => { if (tiles.size > 9000) for (const [k, t] of tiles) if (t.used < turn - 40) tiles.delete(k); if (lists.size > 60000) for (const [k, t] of lists) if (t.used < turn - 40) lists.delete(k); };

  /** What was kept of a stretch of ground whose matter has moved is thrown away. */
  function forgetIn(b) {
    const hit = (x, y, size) => x < b[2] && y < b[3] && x + size > b[0] && y + size > b[1], ij = (k) => [Math.floor((k % 1e12) / 1e6) - 5e5, (k % 1e6) - 5e5];
    for (const k of tiles.keys()) { const size = TL * FINEST * 2 ** Math.floor(k / 1e12), [i, j] = ij(k); if (hit(i * size - 1, j * size - 1, size + 2)) tiles.delete(k); }
    for (const k of lists.keys()) { const c = Math.floor(k / 1e12), [i, j] = ij(k); if (c >= 70) { lists.delete(k); continue; } const size = c === 60 ? TNET * TCH : c === 39 ? 32 : SIZES[c - 40] * 1.55 * CH; if (hit(i * size, j * size, size)) lists.delete(k); }
  }
  let dugWas = -1;
  // ---- Stones. Seven sizes, each on its own net of places; whether one lies there is asked of the ground: broken ones where stone has fallen, round ones where water has rolled them. The great ones that rolled down from the faces have their own list.
  const lists = new Map(), SIZES = [0.035, 0.065, 0.12, 0.23, 0.45, 0.85];
  const LIES = { [ON.GRAVEL]: [0.75, 0.75, 0.6, 0.28, 0.05, 0.004], [ON.SCREE]: [0.8, 0.85, 0.8, 0.62, 0.34, 0.1], [ON.ROCK]: [0.12, 0.15, 0.12, 0.08, 0.03, 0.01], [ON.SAND]: [0.05, 0.04, 0.015, 0.004, 0, 0], [ON.SOIL]: [0.12, 0.09, 0.05, 0.02, 0.004, 0], [ON.HEATH]: [0, 0.02, 0.03, 0.03, 0.025, 0.006], [ON.DRY]: [0, 0, 0.008, 0.008, 0.007, 0.002], [ON.GRASS]: [0, 0, 0.001, 0.001, 0.0015, 0.0006], [ON.SEDGE]: [0, 0, 0, 0.001, 0.002, 0], [ON.REED]: [0, 0, 0, 0, 0, 0], [ON.SNOW]: [0, 0, 0, 0.004, 0.01, 0.01], [ON.MOSS]: [0, 0, 0, 0, 0, 0] };
  const STR = 8, CH = 8; // (numbers a stone; places a side in one list)
  function steepAt(x, y, z) { const a = land.ground(x + 0.15, y, G).z - z, b = land.ground(x, y + 0.15, G).z - z; return { gx: a / 0.15, gy: b / 0.15 }; }
  function stonesIn(c, i, j) {
    const key = (c + 40) * 1e12 + (i + 5e5) * 1e6 + j + 5e5; let s = lists.get(key);
    if (s === undefined) {
      const size = SIZES[c], net = size * 1.55, a = [];
      for (let b = 0; b < CH; b += 1) for (let d = 0; d < CH; d += 1) {
        const I = i * CH + d, J = j * CH + b, r = rnd(I, J, seed + 300 + c); if (r > 0.86) continue;
        const x = (I + 0.15 + 0.7 * rnd(I, J, seed + 310 + c)) * net, y = (J + 0.15 + 0.7 * rnd(I, J, seed + 320 + c)) * net;
        land.ground(x, y, G); const z = G.z, cut = G.cut; land.matter(x, y, G); const g = { ...G }, { gx, gy } = steepAt(x, y, z), steep = Math.sqrt(gx * gx + gy * gy);
        if (steep > 1.3) continue;
        const on = land.top(g, x, y, cut, steep, 0.05);
        // (They lie in heaps and strings, not evenly. On broken ground the great ones lie farther down: they rolled on.)
        const many = LIES[on][c] * clamp(1 + 0.9 * noise(x / (size * 14), y / (size * 14), seed + 330 + c));
        if (r > many) continue;
        const n = 1 / Math.sqrt(1 + gx * gx + gy * gy), round = on === ON.GRAVEL || (cut > 0.05 && g.worn > 0) ? 1 : 0;
        a.push(x, y, z, size * (0.62 + 0.75 * rnd(I, J, seed + 340 + c)), round, hash(I, J, seed + 350 + c), -gx * n, -gy * n);
      }
      s = { a: Float64Array.from(a), used: 0 }; lists.set(key, s);
    }
    s.used = turn; return s.a;
  }
  // (And those that look out of a cut bank: the river has washed the sand from round them.)
  const BK = [0, 0, 0, 0, 0], WALL = 0.1;
  function wallIn(reach, i, side) {
    const key = (70 + reach * 2 + side) * 1e12 + i; let s = lists.get(key);
    if (s === undefined) {
      const a = [];
      for (let d = 0; d < 20; d += 1) for (let b = 0; b < 30; b += 1) {
        const I = i * 20 + d, J = b + side * 40, r = rnd(I, J, seed + 360 + reach); if (r > 0.5) continue;
        if (!land.bank(reach, (I + rnd(I, J, seed + 361)) * WALL, -0.25 + (b + rnd(I, J, seed + 362)) * WALL, side ? 1 : -1, BK)) continue;
        land.ground(BK[0] + BK[3] * -0.03, BK[1] + BK[4] * -0.03, G); const cut = G.cut; if (cut < 0.1) continue; land.matter(BK[0], BK[1], G);
        const under = cut - G.soil - G.sand, many = under > 0 ? 0.5 : cut < G.soil ? 0.02 : 0; if (r > many) continue;
        if (M.dug !== null && M.dug.has(BK[0] - BK[3] * 0.4, BK[1] - BK[4] * 0.4)) continue;
        const b2 = rnd(I, J, seed + 363), size = 0.04 + 0.26 * b2 * b2 * b2, sunk = size * (0.05 + 0.3 * rnd(I, J, seed + 365)), clump = noise(I * WALL / 1.3, (J - side * 40) * WALL / 0.35, seed + 366);
        if (clump < -0.12) continue; // (A flood leaves its coarse stones in lenses, finer gravel between.)
        a.push(BK[0] - BK[3] * sunk, BK[1] - BK[4] * sunk, BK[2] - size * 0.2, size, 1, hash(I, J, seed + 364), BK[3] * 0.35, BK[4] * 0.35);
      }
      // (What has fallen out lies at its foot, the more the higher the bank.)
      for (let d = 0; d < 26; d += 1) {
        const I = i * 26 + d, high = 0.15; if (rnd(I, side, seed + 367) > 0.62 || !land.bank(reach, i * 2 + 2 * rnd(I, side, seed + 368), high, side ? 1 : -1, BK)) continue;
        const b2 = rnd(I, side, seed + 369), size = 0.06 + 0.3 * b2 * b2, out = 0.05 + 0.75 * rnd(I, side, seed + 370) * rnd(I, side, seed + 371) + size * 0.4, x = BK[0] + BK[3] * out, y = BK[1] + BK[4] * out;
        land.ground(x, y, G); const z = G.z; if (z > BK[2] + 0.3) continue; a.push(x, y, z, size, 1, hash(I, side, seed + 372), 0, 0);
      }
      s = { a: Float64Array.from(a), used: 0 }; lists.set(key, s);
    }
    s.used = turn; return s.a;
  }
  const rolledIn = new Map();
  for (let q = 0; q < L.rolled.length; q += 4) { const k = `${Math.floor(L.rolled[q] / 32)},${Math.floor(L.rolled[q + 1] / 32)}`; if (!rolledIn.has(k)) rolledIn.set(k, []); rolledIn.get(k).push(q); }
  function rolledAt(i, j) {
    const key = 39e12 + (i + 5e5) * 1e6 + j + 5e5; let s = lists.get(key);
    if (s === undefined) { const a = []; for (const q of rolledIn.get(`${i},${j}`) ?? []) { const [x, y, size, no] = L.rolled.subarray(q, q + 4); land.ground(x, y, G); const z = G.z, { gx, gy } = steepAt(x, y, z), n = 1 / Math.sqrt(1 + gx * gx + gy * gy); a.push(x, y, z, size, 0, hash(no, 7, seed), -gx * n * 0.6, -gy * n * 0.6); } s = { a: Float64Array.from(a), used: 0 }; lists.set(key, s); }
    s.used = turn; return s.a;
  }
  // (A stone's shape: a ball of twenty faces, each corner pushed in or out by its own number; a round one has each face cut in four and rounded.)
  const g = (1 + Math.sqrt(5)) / 2, gl = Math.sqrt(1 + g * g), V12 = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((c) => c / gl));
  const F20 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const V42 = V12.slice(), F80 = [], mids = new Map(), midOf = (a, b) => { const k = a < b ? a * 99 + b : b * 99 + a; if (!mids.has(k)) { const v = [0, 1, 2].map((c) => (V12[a][c] + V12[b][c]) / 2), l = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2); V42.push(v.map((c) => c / l)); mids.set(k, [V42.length - 1, a, b]); } return mids.get(k)[0]; };
  for (const [a, b, c] of F20) { const x = midOf(a, b), y = midOf(b, c), z = midOf(c, a); F80.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]); }
  const from42 = [...mids.values()];
  const SV = new Float64Array(42 * 9);

  let cam, sky, sun, light, blow = 0;
  const pr = { x: 0, y: 0, w: 0 };
  let ex, ey, ez, rx, ry, dxx, dyy, dzz, fx, fy, fz, foc;
  function shadeSet(s, x, y, z, o) { T[o] = (x * s.ux + y * s.uy + s.ou) * s.k; T[o + 1] = (x * s.vx + y * s.vy + z * s.vz + s.ov) * s.k; T[o + 2] = x * sun[0] + y * sun[1] + z * sun[2] - s.base; }
  const inNear = (s, x, y, more) => { const X = x - ex, Y = y - ey, r = s.r * 0.98 - more; return X * X + Y * Y < r * r; };

  function stone(a, q, px) { // `px`: how many looks wide it is.
    const x = a[q], y = a[q + 1], z = a[q + 2], size = a[q + 3], round = a[q + 4], h = a[q + 5] >>> 0, nx = a[q + 6], ny = a[q + 7];
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), fine = px > 12, count = fine ? 42 : 12, grow = fine ? clamp((px - 12) / 12) : 0, flat = 0.5 + 0.35 * ((h >>> 8) & 255) / 255, wide = 0.72 + 0.28 * ((h >>> 16) & 255) / 255, spin = (h & 255) / 255, cu = 1 - 2 * spin, su = 2 * Math.sqrt(Math.max(0, spin * (1 - spin)));
    const R = size / 2, soften = round ? 0.13 : 0.34;
    for (let n = 0; n < count; n += 1) {
      const v = V42[n]; let r = 1 + soften * (rnd(h, n, 5) * 2 - 1.1);
      let vx = v[0], vy = v[1], vz = v[2];
      if (n >= 12) { const [, i0, i1] = from42[n - 12], a0 = 1 + soften * (rnd(h, i0, 5) * 2 - 1.1), a1 = 1 + soften * (rnd(h, i1, 5) * 2 - 1.1), t = grow * (round ? 0.9 : 0.35); vx = lerp((V12[i0][0] * a0 + V12[i1][0] * a1) / 2, v[0] * r, t); vy = lerp((V12[i0][1] * a0 + V12[i1][1] * a1) / 2, v[1] * r, t); vz = lerp((V12[i0][2] * a0 + V12[i1][2] * a1) / 2, v[2] * r, t); r = 1; }
      const lx = vx * r * R, ly = vy * r * R * wide, lz = vz * r * R * flat, X = lx * cu - ly * su, Y = lx * su + ly * cu;
      // (Leaned with the ground it lies on, and sunk in it a little.)
      const wx = x + X + lz * nx, wy = y + Y + lz * ny, wz = z + lz * nz + R * flat * 0.45 - (X * nx + Y * ny) / Math.max(0.5, nz), o = n * 9;
      SV[o] = wx; SV[o + 1] = wy; SV[o + 2] = wz;
      SV[o + 3] = v[0] * cu - v[1] * su; SV[o + 4] = v[0] * su + v[1] * cu; SV[o + 5] = v[2] / flat;
      const X2 = wx - ex, Y2 = wy - ey, Z2 = wz - ez, deep = X2 * fx + Y2 * fy + Z2 * fz; SV[o + 8] = deep < 0.12 ? 0 : 1 / deep; SV[o + 6] = SW / 2 + (X2 * rx + Y2 * ry) * foc * SV[o + 8]; SV[o + 7] = SH / 2 + (X2 * dxx + Y2 * dyy + Z2 * dzz) * foc * SV[o + 8];
    }
    const own = ((h >>> 24) & 255) / 255;
    for (const f of fine ? F80 : F20) {
      const a0 = f[0] * 9, b0 = f[1] * 9, c0 = f[2] * 9;
      if (SV[a0 + 8] === 0 || SV[b0 + 8] === 0 || SV[c0 + 8] === 0) continue;
      const ax = SV[b0] - SV[a0], ay = SV[b0 + 1] - SV[a0 + 1], az = SV[b0 + 2] - SV[a0 + 2], bx = SV[c0] - SV[a0], by = SV[c0 + 1] - SV[a0 + 1], bz = SV[c0 + 2] - SV[a0 + 2];
      let mx = ay * bz - az * by, my = az * bx - ax * bz, mz = ax * by - ay * bx; const ml = 1 / (Math.sqrt(mx * mx + my * my + mz * mz) || 1); mx *= ml; my *= ml; mz *= ml;
      if (mx * (ex - SV[a0]) + my * (ey - SV[a0 + 1]) + mz * (ez - SV[a0 + 2]) <= 0) continue;
      for (let n = 0; n < 3; n += 1) { const o = f[n] * 9, p = n * 6; P[p] = SV[o + 6]; P[p + 1] = SV[o + 7]; P[p + 2] = SV[o + 8]; if (round) { P[p + 3] = SV[o + 3] * 0.6 + mx * 0.4; P[p + 4] = SV[o + 4] * 0.6 + my * 0.4; P[p + 5] = SV[o + 5] * 0.6 + mz * 0.4; } else { P[p + 3] = mx; P[p + 4] = my; P[p + 5] = mz; } }
      fill(K.STONE, round, own, ZB, A0, A1, A2, KB);
    }
    for (const s of near) if (size * s.k > 2 && inNear(s, x, y, size)) for (const f of F20) { for (let n = 0; n < 3; n += 1) { const o = f[n] * 9; shadeSet(s, SV[o], SV[o + 1], SV[o + 2], n * 3); } shade3(s); }
  }

  // ---- What grows, a tuft at a time. How tall, how many blades, how wide a blade, how far they lean; how many places to the metre.
  const GROW = { [ON.GRASS]: { tall: 0.3, blades: 9, wide: 0.02, lean: 0.55, all: 1 }, [ON.DRY]: { tall: 0.38, blades: 11, wide: 0.014, lean: 0.75, all: 0.62 }, [ON.HEATH]: { tall: 0.34, blades: 13, wide: 0.026, lean: 0.95, all: 0.55 }, [ON.SEDGE]: { tall: 0.62, blades: 10, wide: 0.02, lean: 0.6, all: 0.75 }, [ON.REED]: { tall: 1.55, blades: 6, wide: 0.026, lean: 0.2, all: 0.7 } };
  const TNET = 0.2, TCH = 10, NEARBY = 15;
  function tuftsIn(i, j) {
    const key = 60e12 + (i + 5e5) * 1e6 + j + 5e5; let s = lists.get(key);
    if (s === undefined) {
      const a = [];
      for (let b = 0; b < TCH; b += 1) for (let d = 0; d < TCH; d += 1) {
        const I = i * TCH + d, J = j * TCH + b, x = (I + rnd(I, J, seed + 401)) * TNET, y = (J + rnd(I, J, seed + 402)) * TNET;
        land.ground(x, y, G); const z = G.z, cut = G.cut; if (cut > 0.3) continue; land.matter(x, y, G); const g2 = { ...G }, { gx, gy } = steepAt(x, y, z), steep = Math.sqrt(gx * gx + gy * gy), on = land.top(g2, x, y, cut, steep, 0.05), kind = GROW[on];
        if (kind === undefined || rnd(I, J, seed + 403) > kind.all * clamp(1.05 + 0.5 * noise(x / 1.1, y / 1.1, seed + 404))) continue;
        const c = land.channel(x, y); if (c.reach >= 0 && c.ws > z + (on === ON.REED ? 0.5 : 0.03)) continue;
        a.push(x, y, z, on, rnd(I, J, seed + 405), 0.7 + 0.6 * rnd(I, J, seed + 406) + 0.25 * noise(x / 3.1, y / 3.1, seed + 407), hash(I, J, seed + 408), 0);
      }
      s = { a: Float64Array.from(a), used: 0 }; lists.set(key, s);
    }
    s.used = turn; return s.a;
  }
  const put = (x, y, z, o, u, v, w) => { const X = x - ex, Y = y - ey, Z = z - ez, deep = X * fx + Y * fy + Z * fz; if (deep < 0.15) return false; const k = 1 / deep; P[o] = SW / 2 + (X * rx + Y * ry) * foc * k; P[o + 1] = SH / 2 + (X * dxx + Y * dyy + Z * dzz) * foc * k; P[o + 2] = k; P[o + 3] = u; P[o + 4] = v; P[o + 5] = w; return true; };
  function tuft(a, q, size, wideBy, px) {
    const x = a[q], y = a[q + 1], z = a[q + 2], on = a[q + 3], kind = GROW[on], h = a[q + 6] >>> 0, tall = kind.tall * a[q + 5] * size, n = kind.blades, own = ((h >>> 9) & 255) / 255;
    const least = 0.55 / px; // (No blade is thinner than half a look, or it would come and go.)
    const wide = Math.max(kind.wide * (0.6 + 0.4 * size) * wideBy, least);
    for (let b = 0; b < n; b += 1) {
      const r = rnd(h, b, 1), r2 = rnd(h, b, 2), r3 = rnd(h, b, 3), t = r * 4, i = t | 0, f = t - i, cx = [1 - f, -f, f - 1, f][i], cy = [f, 1 - f, -f, f - 1][i], cl = 1 / Math.sqrt(cx * cx + cy * cy), ux = cx * cl, uy = cy * cl;
      const up = tall * (0.55 + 0.45 * r2), lean = kind.lean * up * (0.25 + 0.75 * r3), base = 0.05 * wideBy * (0.4 + r3), sway = blow === null ? 0 : 0.05 * up * noise(x * 0.35 + blow * 0.9, y * 0.35 + r * 0.7, 77);
      const bx = x + ux * base, by = y + uy * base, mx = bx + ux * lean * 0.35, my = by + uy * lean * 0.35, mz = z + up * 0.62, tx = bx + ux * lean + sway, ty = by + uy * lean + sway * 0.5, tz = z + up * (1 - 0.18 * r3);
      // (Its broad side to the eye.)
      const wx = rx * wide * 0.5, wy = ry * wide * 0.5, tone = own * 0.6 + r2 * 0.4;
      if (!put(bx - wx, by - wy, z - 0.03, 0, ux, uy, 0) || !put(bx + wx, by + wy, z - 0.03, 6, ux, uy, 0) || !put(mx + wx * 0.85, my + wy * 0.85, mz, 12, ux, uy, 0.62)) continue;
      fill(K.LEAF, on, tone, ZB, A0, A1, A2, KB);
      const [s0, s1, s2] = [P[6], P[7], P[8]]; void s0; void s1; void s2;
      put(mx - wx * 0.85, my - wy * 0.85, mz, 6, ux, uy, 0.62); fill(K.LEAF, on, tone, ZB, A0, A1, A2, KB);
      put(tx, ty, tz, 0, ux, uy, 1); fill(K.LEAF, on, tone, ZB, A0, A1, A2, KB);
      for (const s of near) if (up * s.k > 3 && (s === near[0] || (b & 3) === 0) && inNear(s, x, y, 1)) { const w = Math.max(wide, 1.2 / s.k) * 0.5, lx = s.ux * w, ly = s.uy * w; shadeSet(s, bx - lx, by - ly, z, 0); shadeSet(s, bx + lx, by + ly, z, 3); shadeSet(s, mx + lx, my + ly, mz, 6); shade3(s); shadeSet(s, mx - lx, my - ly, mz, 3); shade3(s); shadeSet(s, tx, ty, tz, 0); shade3(s); }
    }
  }

  // ---- What the light and the grain make of a look.
  const Q = { z: 0, cut: 0, soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0 }, RGB = [0, 0, 0];
  const seen = (wave, px) => clamp((wave / px - 3.2) / 4); // (How much of a grain so fine is told where a look is so wide.)
  /** Each ground's own grain, -1 to 1: by it alone one can be told from the others, in grey. */
  function grain(on, x, y, z, nx, ny, px) {
    let s = 0, pit = 0;
    if (on === ON.GRAVEL && nx * nx + ny * ny > 0.42 && px < 0.06) pit = holes(Math.abs(nx) > Math.abs(ny) ? y : x, z);
    if (pit !== 0) return pit;
    // (On a face its grain is told across and up it, not from over it.)
    if (nx * nx + ny * ny > 0.42 && on !== ON.ROCK) { if (Math.abs(nx) > Math.abs(ny)) x = y; y = z; }
    if (on === ON.GRASS || on === ON.SEDGE || on === ON.REED) { let k = seen(5, px); if (k > 0) s += k * 0.28 * noise(x / 5, y / 5, seed + 501); k = seen(0.9, px); if (k > 0) s += k * 0.5 * noise(x / 0.9, y / 0.9, seed + 502); k = seen(0.16, px); if (k > 0) s += k * 0.6 * noise(x / 0.16, y / 0.16, seed + 503); }
    else if (on === ON.DRY || on === ON.HEATH) { let k = seen(3, px); if (k > 0) s += k * 0.4 * noise(x / 3, y / 3, seed + 504); k = seen(0.7, px); if (k > 0) { const v = noise(x / 0.7, y / 0.7, seed + 505); s += k * (v > 0.15 ? -0.75 : 0.22); } }
    else if (on === ON.GRAVEL) { let k = seen(6, px); if (k > 0) s += k * 0.2 * noise(x / 6, y / 1.8, seed + 506); k = seen(0.19, px); if (k > 0) s += k * dots(x / 0.21, y / 0.15, 507) * 0.7; k = seen(0.08, px); if (k > 0) s += k * dots(x / 0.08, y / 0.062, 508) * 0.8; }
    else if (on === ON.SCREE) { let k = seen(4, px); if (k > 0) s += k * 0.35 * noise(x / 4, y / 4, seed + 509); k = seen(0.7, px); if (k > 0) s += k * 0.55 * noise(x / 0.7, y / 0.7, seed + 510); k = seen(0.2, px); if (k > 0) { const v = noise(x / 0.2, y / 0.2, seed + 511); s += k * (v > 0.22 ? 0.5 : v < -0.3 ? -0.8 : 0); } }
    else if (on === ON.ROCK) { // (It breaks along its beds, which lie across it, and along cracks that run from one bed's foot to its head, nowhere evenly spaced. The great ledges are the ground's own shape (land.cjs); these are the finer ones.)
      const u = Math.abs(nx) > Math.abs(ny) ? y : x, pile = z + 0.05 * x + 0.5 * noise(u / 13, z / 9, seed + 512);
      for (let n = 0; n < 2; n += 1) {
        const size = n === 0 ? 1.9 : 0.52, k = seen(size * 0.8, px); if (k <= 0) continue;
        const t = pile / size + 0.9 * noise(pile / (size * 4.3), 0.5, seed + 513 + n), i = Math.floor(t), f = t - i, gone = noise(u / (size * 5), i * 7.7, seed + 515 + n);
        s += k * (rnd(i, n, seed + 517) - 0.5) * (n === 0 ? 0.75 : 0.5);
        if (f < 0.1 && gone > -0.25) s -= k * (n === 0 ? 1.1 : 0.7); else if (f > 0.9 && gone > -0.25) s += k * 0.45; // (Under a bed's lip it is dark, the lip itself catches the light.)
        const w = size * (1.1 + 2.6 * rnd(i, 9 + n, seed + 519)), c = u / w + 0.07 * noise(z / size, i * 3.3, seed + 520), j = Math.floor(c), at = 0.15 + 0.7 * rnd(i, j, seed + 521), d = Math.abs(c - j - at) * w;
        if (d < size * 0.035 + px * 0.35 && rnd(i, j, seed + 522) < 0.7) s -= k * 0.9; else s += k * (rnd(i, c - j > at ? j : j - 1, seed + 523) - 0.5) * 0.5;
      }
      const k = seen(9, px); if (k > 0) s += k * 0.3 * noise(u / 9, z / 7, seed + 514);
    } else if (on === ON.SAND) { let k = seen(0.5, px); if (k > 0) s += k * 0.22 * noise(x / 0.9 + y / 2.6, y / 0.22, seed + 516); k = seen(4, px); if (k > 0) s += k * 0.18 * noise(x / 4, y / 4, seed + 517); }
    else if (on === ON.SOIL) { let k = seen(0.35, px); if (k > 0) s += k * 0.5 * noise(x / 0.35, y / 0.35 + z / 0.2, seed + 518); k = seen(0.1, px); if (k > 0) { const v = noise(x / 0.1, y / 0.1 + z / 0.09, seed + 519); s += k * (v > 0.35 ? 0.7 : v < -0.4 ? -0.6 : 0); } }
    else if (on === ON.SNOW) { const k = seen(7, px); if (k > 0) s += k * 0.2 * noise(x / 7, y / 7, seed + 520); }
    return s;
  }
  /** In a bank of gravel: the hollows its fallen stones have left, dark under their upper lip, light on the lower. */
  function holes(x, y) {
    const i = Math.floor(x / 0.34), j = Math.floor(y / 0.34);
    for (let n = 0; n < 9; n += 1) { const I = i - 1 + (n % 3), J = j - 1 + ((n / 3) | 0), h = hash(I, J, seed + 531); if ((h & 255) > 60) continue; const r = 0.035 + 0.085 * ((h >>> 8) & 255) / 255 * ((h >>> 16) & 255) / 255, dx = (I + ((h >>> 12) & 1023) / 1023) * 0.34 - x, dy = (J + ((h >>> 22) & 1023) / 1023) * 0.34 - y, d = dx * dx + dy * dy * 1.7; if (d < r * r) return dy < r * 0.35 ? -2.2 : 0.9; }
    return 0;
  }
  function dots(x, y, no) { // (Round stones side by side, each its own tone, light above and dark below, dark between them.)
    const i = Math.floor(x), j = Math.floor(y); let [a, b, id, up] = [9, 9, 0, 0];
    for (let n = 0; n < 9; n += 1) { const I = i - 1 + (n % 3), J = j - 1 + ((n / 3) | 0), h = hash(I, J, no), dx = I + (h & 1023) / 1023 - x, dy = J + ((h >>> 10) & 1023) / 1023 - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = h; up = dy; } else if (d < b) b = d; }
    return b - a < 0.07 ? -0.6 : (((id >>> 20) & 255) / 255 - 0.45) * 0.7 - up * 0.9;
  }
  function chips(x, y, no) { const i = Math.floor(x), j = Math.floor(y); let [a, b, id] = [9, 9, 0]; for (let n = 0; n < 9; n += 1) { const I = i - 1 + (n % 3), J = j - 1 + ((n / 3) | 0), h = hash(I, J, no), dx = I + (h & 1023) / 1023 - x, dy = J + ((h >>> 10) & 1023) / 1023 - y, d = Math.abs(dx) + Math.abs(dy) * 1.3; if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d; } return b - a < 0.13 ? -1 : (((id >>> 20) & 3) - 1.3) * 0.5; }
  /** What stands on it darkens and roughens the tone of the ground it stands on; far off that tone is all of it. */
  const UNDER = []; UNDER[ON.GRASS] = 0.84; UNDER[ON.SEDGE] = 0.74; UNDER[ON.REED] = 0.7; UNDER[ON.DRY] = 0.94; UNDER[ON.HEATH] = 0.84; UNDER[ON.SCREE] = 0.84; UNDER[ON.GRAVEL] = 0.88;
  function nearLit(x, y, z, nl, far) {
    const X = x - ex, Y = y - ey, d2 = X * X + Y * Y;
    let v = 1;
    for (let n = 1; n >= 0; n -= 1) { const s = near[n], r = s.r * 0.95; if (d2 > r * r) continue; const u = (x * s.ux + y * s.uy + s.ou) * s.k - 0.5, w = (x * s.vx + y * s.vy + z * s.vz + s.ov) * s.k - 0.5, i = Math.floor(u), j = Math.floor(w); if (i < 0 || j < 0 || i >= SM - 1 || j >= SM - 1) continue; const d = x * sun[0] + y * sun[1] + z * sun[2] - s.base + (1.2 + 2.2 * (1 - nl)) / s.k, k = j * SM + i, fu = u - i, fv = w - j, m = s.map; const t = ((m[k] > d ? 0 : 1) * (1 - fu) + (m[k + 1] > d ? 0 : 1) * fu) * (1 - fv) + ((m[k + SM] > d ? 0 : 1) * (1 - fu) + (m[k + SM + 1] > d ? 0 : 1) * fu) * fv; const edge = smooth((r - Math.sqrt(d2)) / (r * 0.12)); v = lerp(v, t, edge); }
    return v * far;
  }
  /** Colour of an ink with so much of the sun on it (0 to 1.3), so much sky (0 to 1), its grain `s`. The light goes in clear steps. */
  function inked(ink, sunOn, open, s, steps = 5) {
    const l = clamp(sunOn, 0, 1.25), at = (l + s * 0.17) * steps, st = (Math.floor(at) + smooth((at - Math.floor(at) - 0.3) / 0.4)) / steps, sh = Math.round(s * 2.4) / 2.4, a = light.sky * open * (1 + 0.16 * sh), b = light.sun * Math.max(0, st) * (1 + 0.1 * sh);
    RGB[0] = ink[0] * (a * light.skyInk[0] + b * light.sunInk[0]); RGB[1] = ink[1] * (a * light.skyInk[1] + b * light.sunInk[1]); RGB[2] = ink[2] * (a * light.skyInk[2] + b * light.sunInk[2]);
  }
  const mixInk = [0, 0, 0], TOP = new Uint8Array(N); let onTop = 0; // (TOP: what each look met, for the checks.)
  function groundInk(x, y, z, nx, ny, cut, px) {
    const nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)), steep = Math.sqrt(nx * nx + ny * ny) / nz;
    land.matter(x, y, Q); const on = land.top(Q, x, y, cut, steep, px), c = land.channel(x, y), ink = INK[on];
    onTop = on;
    let s = grain(on, x, y, z, nx, ny, px), k = 1, damp = 0;
    if (c.reach >= 0) damp = smooth((c.ws + 0.16 + 0.07 * noise(x / 0.5, y / 0.5, seed + 530) - z) / 0.07);
    if (M.dug !== null) damp = Math.max(damp, M.dug.damp(x, y, z));
    if (on === ON.SOIL || on === ON.ROCK || on === ON.SCREE) damp = Math.max(damp, 0.5 * smooth((Q.wet - 0.6) / 0.3));
    if (UNDER[on] !== undefined) k = UNDER[on];
    k *= 1 - 0.42 * damp;
    mixInk[0] = ink[0] * k; mixInk[1] = ink[1] * k; mixInk[2] = ink[2] * k;
    if (on === ON.GRASS || on === ON.SEDGE) { const t = clamp((Q.wet - 0.3) * 1.6); mixInk[0] *= 1.12 - 0.2 * t; mixInk[2] *= 0.92 + 0.12 * t; }
    if (on === ON.SOIL && cut > 0.06 && cut < 0.3 + 0.1 * s) { mixInk[0] *= 0.66; mixInk[1] *= 0.66; mixInk[2] *= 0.68; } // (The topsoil, dark with roots.)
    const nl = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]);
    // (A wide mesh cuts a crest's corner off; the light asks for the crest itself.)
    const lit = nl > 0 ? nearLit(x, y, z + 0.01, nl, farLit(x, y, px > 0.35 ? Math.max(z, land.high(x, y)) : z)) : 0;
    inked(mixInk, nl * lit * 1.22, 0.55 + 0.45 * nz, s, on === ON.SAND || on === ON.SOIL ? 24 : 5); // (Sand is smooth and light: in few steps its shallow waves had edges as hard as a cut's.)
  }
  /** What a mirrored way sees: the land it meets, told roughly, or the sky. */
  function mirrored(x, y, z, vx, vy, vz) {
    let t = 0.8, was = 0;
    for (let n = 0; n < 34; n += 1) {
      const X = x + vx * t, Y = y + vy * t, Z = z + vz * t, h = land.high(X, Y);
      if (Z < h) { for (let m = 0; m < 4; m += 1) { const T2 = (was + t) / 2; if (z + vz * T2 < land.high(x + vx * T2, y + vy * T2)) t = T2; else was = T2; } const A = x + vx * t, B = y + vy * t, e = 1.5 + t * 0.01, C = land.high(A, B), gx = (land.high(A + e, B) - C) / e, gy = (land.high(A, B + e) - C) / e, q = 1 / Math.sqrt(1 + gx * gx + gy * gy); const kept = [near[0].r, near[1].r]; near[0].r = near[1].r = 0; groundInk(A, B, C, -gx * q, -gy * q, 0, 0.4 + t * 0.012); near[0].r = kept[0]; near[1].r = kept[1]; haze(t, vx, vy); return; }
      was = t; t = t * 1.24 + 0.25; if (Z > 900) break;
    }
    const c = sky.at(vx, vy, Math.max(0.01, vz), 0.5); RGB[0] = c & 255; RGB[1] = (c >>> 8) & 255; RGB[2] = (c >>> 16) & 255;
  }
  const HZ = new Float32Array(256 * 3);
  function haze(d, vx, vy) { const h = 1 - Math.exp(-d / light.far); if (h < 0.004) return; const l = Math.sqrt(vx * vx + vy * vy) || 1, a = vx / l, b = vy / l, t = b >= 0 ? (1 - a) / 4 : (3 + a) / 4, k = Math.min(255, (t * 256) | 0) * 3; RGB[0] += (HZ[k] - RGB[0]) * h; RGB[1] += (HZ[k + 1] - RGB[1]) * h; RGB[2] += (HZ[k + 2] - RGB[2]) * h; }

  /** One picture. `c`: x, y, z of the eye; `yaw` (a way: 0 east, a quarter turn north), `pitch` (up from level), `wide` (how many degrees across); `s`: the way to the sun; `t`: seconds, for what flows and sways. */
  function draw(c, s, t = 0, opt = {}) {
    if (M.dug !== null && M.dug.version !== dugWas) { forgetIn(M.dug.box); dugWas = M.dug.version; }
    turn += 1; const took = {}; let was = performance.now(); const tick = (n) => { const now = performance.now(); took[n] = Math.round(now - was); was = now; };
    cam = c; blow = opt.calm ? null : t; const sl = Math.sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); sun = s.map((v) => v / sl);
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), halfW = Math.tan(((c.wide ?? 74) * Math.PI) / 360);
    ex = c.x; ey = c.y; ez = c.z; rx = sy; ry = -cy; fx = cy * cp; fy = sy * cp; fz = sp; dxx = cy * sp; dyy = sy * sp; dzz = -cp; foc = SW / 2 / halfW;
    sky = makeSky(sun, { right: [rx, ry, 0], down: [dxx, dyy, dzz], ahead: [fx, fy, fz], half: SH / 2 / foc });
    const day = clamp(sun[2] / 0.35), skyInk = [0, 8, 16].map((b) => lerp((sky.top >>> b) & 255, (sky.low >>> b) & 255, 0.5) / 255), top = Math.max(...skyInk);
    light = { sun: 0.9 * sky.sunK, sky: lerp(0.44, 0.45, day), sunInk: sky.sunInk, skyInk: skyInk.map((v) => lerp(1, v / top, 0.55)), far: opt.far ?? lerp(6500, 9500, day) };
    for (let n = 0; n < 256; n += 1) { const q = n / 64, i = q | 0, f = q - i, a = [1 - f, -f, f - 1, f][i], b = [f, 1 - f, -f, f - 1][i]; void a; const cs = n < 128 ? 1 - (n / 128) * 2 : (n / 128) * 2 - 3, sn = (n < 128 ? 1 : -1) * Math.sqrt(Math.max(0, 1 - cs * cs)); void b; const px = sky.at(cs * 0.9995, sn * 0.9995, 0.03, 0.5); HZ[n * 3] = px & 255; HZ[n * 3 + 1] = (px >>> 8) & 255; HZ[n * 3 + 2] = (px >>> 16) & 255; }
    farShadow(sun); tick('far shadows');
    ZB.fill(0); KB.fill(0); WB.fill(0); WU.fill(0);
    // (The sun's squares stand on whole cells of their own, so they don't swim as the eye goes on.)
    const hl = Math.sqrt(sun[0] * sun[0] + sun[1] * sun[1]) || 1e-6; for (const q of near) { q.map.fill(-1e9); q.k = SM / (2 * q.r * 1.25); q.ux = -sun[1] / hl; q.uy = sun[0] / hl; q.vx = -sun[0] * sun[2] / hl; q.vy = -sun[1] * sun[2] / hl; q.vz = hl; const u = ex * q.ux + ey * q.uy, v = ex * q.vx + ey * q.vy + (ez - 1.7) * q.vz; q.ou = -Math.floor(u * q.k) / q.k + SM / 2 / q.k; q.ov = -Math.floor(v * q.k) / q.k + SM / 2 / q.k; q.base = Math.floor(ex * sun[0] + ey * sun[1] + ez * sun[2]); }
    // THE GROUND.
    const ground = land.ground(ex, ey, G).z, over = Math.max(0.5, ez - ground), CUT = 4.6, dist = (x, y) => Math.sqrt((x - ex) ** 2 + (y - ey) ** 2 + over * over), range = (l) => CUT * TL * FINEST * 2 ** l;
    // (What is out of the picture: by the four planes of the view.)
    const hx = halfW, hy = SH / 2 / foc, planes = [[fx * hx + rx, fy * hx + ry, fz * hx], [fx * hx - rx, fy * hx - ry, fz * hx], [fx * hy + dxx, fy * hy + dyy, fz * hy + dzz], [fx * hy - dxx, fy * hy - dyy, fz * hy - dzz]];
    const outside = (x0, y0, z0, x1, y1, z1) => { for (const p of planes) if ((p[0] > 0 ? x1 - ex : x0 - ex) * p[0] + (p[1] > 0 ? y1 - ey : y0 - ey) * p[1] + (p[2] > 0 ? z1 - ez : z0 - ez) * p[2] < 0) return true; return false; };
    const SX = new Float64Array(TN * TN * 6); let tris = 0;
    const drawTile = (l, i, j) => {
      const q = FINEST * 2 ** l, t2 = tile(l, i, j), x0 = i * TL * q, y0 = j * TL * q, size = TL * q, R = range(l);
      const seenHere = !outside(x0, y0, t2.lo - 1, x0 + size, y0 + size, t2.hi + 1), shades = near.filter((s2) => { const X = clamp(ex, x0, x0 + size) - ex, Y = clamp(ey, y0, y0 + size) - ey; return q * s2.k > 1 && X * X + Y * Y < s2.r * s2.r; });
      if (!seenHere && shades.length === 0) return;
      const v = t2.v;
      for (let b = 0, o = 0; b < TN; b += 1) for (let a = 0; a < TN; a += 1, o += 6) {
        const x = x0 + a * q, y = y0 + b * q, k = (b * TN + a) * 6; let m = clamp((dist(x, y) / R - 0.68) / 0.27);
        let z = v[k], nx = v[k + 1], ny = v[k + 2], cut = v[k + 3];
        if (m > 0) { const da = a & 1, db = b & 1, k1 = ((b - db) * TN + a - da) * 6, k2 = ((b + db) * TN + a + da) * 6; z += ((v[k1 + 4] + v[k2 + 4]) / 2 - z) * m; nx += ((v[k1 + 1] + v[k2 + 1]) / 2 - nx) * m; ny += ((v[k1 + 2] + v[k2 + 2]) / 2 - ny) * m; cut += ((v[k1 + 5] + v[k2 + 5]) / 2 - cut) * m; }
        const X = x - ex, Y = y - ey, Z = z - ez, deep = X * fx + Y * fy + Z * fz, w = deep < 0.08 ? 0 : 1 / deep;
        SX[o] = SW / 2 + (X * rx + Y * ry) * foc * w; SX[o + 1] = SH / 2 + (X * dxx + Y * dyy + Z * dzz) * foc * w; SX[o + 2] = w; SX[o + 3] = nx; SX[o + 4] = ny; SX[o + 5] = cut;
        ZT[b * TN + a] = z;
      }
      const three = (a, b, c2) => {
        if (seenHere && SX[a * 6 + 2] > 0 && SX[b * 6 + 2] > 0 && SX[c2 * 6 + 2] > 0) { for (let n = 0; n < 6; n += 1) { P[n] = SX[a * 6 + n]; P[n + 6] = SX[b * 6 + n]; P[n + 12] = SX[c2 * 6 + n]; } if ((P[6] - P[0]) * (P[13] - P[1]) - (P[12] - P[0]) * (P[7] - P[1]) < 0) fill(K.GROUND, 0, 0, ZB, A0, A1, A2, KB); }
        for (const s2 of shades) { shadeSet(s2, x0 + (a % TN) * q, y0 + ((a / TN) | 0) * q, ZT[a], 0); shadeSet(s2, x0 + (b % TN) * q, y0 + ((b / TN) | 0) * q, ZT[b], 3); shadeSet(s2, x0 + (c2 % TN) * q, y0 + ((c2 / TN) | 0) * q, ZT[c2], 6); shade3(s2); }
      };
      for (let b = 0; b < TL; b += 1) for (let a = 0; a < TL; a += 1) { const k = b * TN + a; if ((a + b) & 1) { three(k, k + 1, k + TN); three(k + 1, k + TN + 1, k + TN); } else { three(k, k + 1, k + TN + 1); three(k, k + TN + 1, k + TN); } }
      tris += TL * TL * 2;
    };
    const walk = (l, i, j) => { const size = TL * FINEST * 2 ** l, x0 = i * size, y0 = j * size; if (outside(x0, y0, L.lowest - 5, x0 + size, y0 + size, L.highest + 5) && Math.sqrt((clamp(ex, x0, x0 + size) - ex) ** 2 + (clamp(ey, y0, y0 + size) - ey) ** 2) > 76) return; const d = dist(clamp(ex, x0, x0 + size), clamp(ey, y0, y0 + size)); if (l > 0 && d < range(l - 1)) { for (let b = 0; b < 2; b += 1) for (let a = 0; a < 2; a += 1) walk(l - 1, i * 2 + a, j * 2 + b); } else drawTile(l, i, j); };
    { const l = 9, size = TL * FINEST * 2 ** l; for (let j = Math.floor(-L.oy / size); j <= Math.floor((WIDE * WD - L.oy) / size); j += 1) for (let i = Math.floor(-L.ox / size); i <= Math.floor((WIDE * WD - L.ox) / size); i += 1) walk(l, i, j); }
    tick('ground');
    // STONES: each size as far as it is some three quarters of a cell wide, growing in out of the ground's own tone.
    let stones = 0; const LEAST = 0.75 * ss;
    const deepOf = (x, y, z) => (x - ex) * fx + (y - ey) * fy + (z - ez) * fz, cone = (x, y, r) => !outside(x - r, y - r, L.lowest - 5, x + r, y + r, L.highest + 5);
    const each = (net, reach, get, back) => { const i0 = Math.floor((ex - reach) / net), i1 = Math.floor((ex + reach) / net), j0 = Math.floor((ey - reach) / net), j1 = Math.floor((ey + reach) / net); for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) { const x = (i + 0.5) * net, y = (j + 0.5) * net, d = Math.sqrt((x - ex) ** 2 + (y - ey) ** 2); if (d > reach + net) continue; if (!cone(x, y, net * 0.71 + 0.5) && d > back) continue; get(i, j); } };
    const laid = (a, reach) => { for (let q = 0; q < a.length; q += STR) { const X = a[q] - ex, Y = a[q + 1] - ey, Z = a[q + 2] - ez, d = Math.sqrt(X * X + Y * Y + Z * Z), px = (a[q + 3] * foc) / Math.max(0.3, d); if (px < LEAST || d < 0.25) continue; void reach; const full = a[q + 3]; a[q + 3] = full * smooth((px - LEAST) / (1.1 * ss)); if (a[q + 3] > 0) { stone(a, q, px); stones += 1; } a[q + 3] = full; } };
    for (let c2 = 0; c2 < SIZES.length; c2 += 1) { const reach = Math.min((SIZES[c2] * 1.37 * foc) / LEAST, 420); if (reach > over) each(SIZES[c2] * 1.55 * CH, reach, (i, j) => laid(stonesIn(c2, i, j)), Math.min(reach, 5 + SIZES[c2] * 10)); }
    each(32, Math.min(1400, (2.7 * foc) / LEAST), (i, j) => laid(rolledAt(i, j)), 40);
    L.reaches.forEach((r, n) => { if (r.step !== 1 || r.half < 2) return; for (let q = 0; q < r.P.length - 3; q += 2) { const p = r.P[q]; if (dist(p.x, p.y) > 45 || !cone(p.x, p.y, 7)) continue; for (const side of [0, 1]) laid(wallIn(n, q / 2, side)); } });
    tick('stones');
    // WHAT GROWS: all of it near by, fewer and fewer farther off (each has its own number: which go first is always the same), those that stay a little broader for those that went.
    let tufts = 0;
    if (over < 90) each(TNET * TCH, 95, (i, j) => { const a = tuftsIn(i, j); for (let q = 0; q < a.length; q += 8) { const X = a[q] - ex, Y = a[q + 1] - ey, Z = a[q + 2] - ez, d = Math.sqrt(X * X + Y * Y + Z * Z); if (d < 0.5 || d > 95) continue; const tall = a[q + 3] === ON.REED, u = Math.min(1, ((tall ? 2.6 : 1) * NEARBY * NEARBY) / (d * d)) * smooth((95 - d) / 30), size = smooth((u - a[q + 4]) / (0.35 * u + 1e-9)); if (size <= 0) continue; tuft(a, q, size, 1 + 1.3 * (1 - Math.sqrt(u)), foc / d); tufts += 1; } }, 4);
    tick('what grows');
    // THE WATER'S OWN FACE.
    let ribbons = 0;
    const strip = (r, n0) => { const st = r.step ?? 1; for (let q = 0; q < r.P.length - 1; q += 1) { const a = r.P[q], b = r.P[q + 1], d = dist(a.x, a.y); if (d > 7000 || !cone(a.x, a.y, r.half + 3 + st)) continue; ribbons += 1; const o = r.P[Math.max(0, q - 1)], e = r.P[Math.min(r.P.length - 1, q + 2)], n = (p, u) => { const dx = u.x - p.x, dy = u.y - p.y, l = Math.sqrt(dx * dx + dy * dy) || 1; return [-dy / l, dx / l]; }, na = n(o, b), nb = n(a, e), w = r.half + (r.half > 2 ? 1.6 : 0.5), cuts = d < 60 ? 6 : 2; for (let m = 0; m < cuts; m += 1) { const u0 = w * (-1 + (2 * m) / cuts), u1 = w * (-1 + (2 * (m + 1)) / cuts); const f = (p, nn, uu, s2, o2) => put(p.x + nn[0] * uu, p.y + nn[1] * uu, p.ws, o2, s2, uu, p.fall); if (f(a, na, u0, q * st, 0) && f(a, na, u1, q * st, 6) && f(b, nb, u0, (q + 1) * st, 12)) fill(n0 + 1, 0, 0, WB, W0, W1, W2, WU); if (f(b, nb, u1, (q + 1) * st, 0)) fill(n0 + 1, 0, 0, WB, W0, W1, W2, WU); } } };
    L.reaches.forEach((r, n) => strip(r, n));
    if (M.dug !== null) M.dug.face(put, () => fill(255, 0, 0, WB, W0, W1, W2, WU));
    tick('water');
    // THE LOOKS, each worked out where it lies, then every cell the middle of its own.
    const each2 = 1 / (ss * ss);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      let [r, g2, b] = [0, 0, 0], skies = 0;
      for (let sy2 = 0; sy2 < ss; sy2 += 1) for (let sx = 0; sx < ss; sx += 1) {
        const i = (y * ss + sy2) * SW + x * ss + sx, kind = KB[i], u = (x * ss + sx + 0.5 - SW / 2) / foc, v = (y * ss + sy2 + 0.5 - SH / 2) / foc, wx = fx + u * rx + v * dxx, wy = fy + u * ry + v * dyy, wz = fz + v * dzz, water = WB[i] > ZB[i];
        if (kind === 0 && !water) { skies += 1; continue; }
        const long = Math.sqrt(wx * wx + wy * wy + wz * wz), deep = kind === 0 ? 1e5 : 1 / ZB[i], X = ex + wx * deep, Y = ey + wy * deep, Z = ez + wz * deep, d = deep * long;
        // (From far off the mesh is wider than the river: then the river is asked itself.)
        let filled = 0; if (kind === K.GROUND && !water && d > 60) { filled = land.wetAt(X, Y); if (filled > 0.02) { const c0 = land.C; W0[i] = c0.s; W1[i] = c0.n; W2[i] = c0.fall; WB[i] = ZB[i]; } else filled = 0; }
        if (kind === K.GROUND) { groundInk(X, Y, Z, A0[i], A1[i], A2[i], (d / foc) * 1.3); TOP[i] = water || filled > 0 ? 30 : onTop; }
        else if (kind === K.STONE) {
          const nl0 = 1 / (Math.sqrt(A0[i] ** 2 + A1[i] ** 2 + A2[i] ** 2) || 1), nx = A0[i] * nl0, ny = A1[i] * nl0, nz = A2[i] * nl0, nl = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]), o = VB[i], ink = INK[IB[i] ? ON.GRAVEL : ON.SCREE], c3 = land.channel(X, Y), damp = c3.reach >= 0 ? smooth((c3.ws + 0.06 - Z) / 0.04) : 0, k = (0.74 + 0.5 * o) * (1 - 0.38 * damp);
          mixInk[0] = ink[0] * k * (o > 0.8 ? 1.08 : 1); mixInk[1] = ink[1] * k; mixInk[2] = ink[2] * k * (o < 0.25 ? 1.08 : 1);
          inked(mixInk, nl * (nl > 0 ? nearLit(X + nx * 0.012, Y + ny * 0.012, Z + nz * 0.012, nl, farLit(X, Y, Z)) : 0) * 1.15, 0.45 + 0.55 * clamp(0.5 + nz * 0.5), 0);
        } else if (kind === K.LEAF) {
          const h = A2[i], o = VB[i], ink = INK[IB[i]], k = 0.6 + 0.44 * h + (o - 0.5) * 0.34, lit = nearLit(X, Y, Z + 0.02, 0.6, farLit(X, Y, Z)), warm = o > 0.78 ? 1.16 : 1;
          mixInk[0] = ink[0] * k * warm; mixInk[1] = ink[1] * k; mixInk[2] = ink[2] * k * 0.94;
          inked(mixInk, lit * (0.42 + 0.5 * sun[2] + 0.22 * h), 0.45 + 0.55 * h, 0);
        } else { RGB[0] = RGB[1] = RGB[2] = 0; }
        if (water || filled > 0) {
          const wd = 1 / WB[i], px = ex + wx * wd, py = ey + wy * wd, pz = ez + wz * wd, D2 = wd * long, look = (D2 / foc) * 1.3;
          const under = kind === 0 ? 3 : filled > 0 ? filled : Math.max(0, pz - Z), way = kind === 0 ? 9 : filled > 0 ? Math.min(under * 2.6, (under * long) / Math.max(0.05, -wz)) : Math.min((deep - wd) * long, under * 2.6 + 0.02), s2 = W0[i], n2 = W1[i], fall = W2[i];
          // (What lies under it goes blue-green with the way through it, and is lost some two metres down.)
          const kr = Math.exp(-way * 0.95), kg = Math.exp(-way * 0.42), kb = Math.exp(-way * 0.36), li = light.sky + light.sun * 0.5 * clamp(sun[2] * 1.4);
          let [cr, cg, cb] = [RGB[0] * kr * 0.93 + DEEP[0] * li * (1 - kr), RGB[1] * kg * 0.95 + DEEP[1] * li * (1 - kg), RGB[2] * kb * 0.96 + DEEP[2] * li * (1 - kb)];
          // (Its face: small waves going down with the stream, steeper where it falls.)
          const run = 0.35 + 5 * Math.sqrt(fall), ro = 0.05 + 0.6 * fall, a1 = seen(0.7, look), a2 = seen(0.24, look), q1 = a1 > 0 ? a1 * noise((s2 - t * run) / 0.8, n2 / 0.3, seed + 601) : 0, q2 = a2 > 0 ? a2 * noise((s2 - t * run * 1.25) / 0.27, n2 / 0.1, seed + 602) : 0;
          let mx = ro * (q1 + q2), my = ro * (q2 - q1); const vx = wx / long, vy = wy / long, vz = wz / long, dot = vx * mx + vy * my + vz, bounce = Math.max(0.02, vz - 2 * dot), away = 1 + vz, f0 = 0.02 + 0.98 * away * away * away * away * away * (1 - 1.5 * Math.min(0.5, fall * 3));
          const F0 = Math.min(0.9, Math.max(0, f0));
          if (F0 > 0.03) { const bx = vx - 2 * dot * mx, by = vy - 2 * dot * my, bl = 1 / Math.sqrt(bx * bx + by * by + bounce * bounce); mirrored(px, py, pz, bx * bl, by * bl, bounce * bl); cr += (RGB[0] - cr) * F0; cg += (RGB[1] - cg) * F0; cb += (RGB[2] - cb) * F0; }
          // (Broken water: where it falls fast and lies thin over the stones.)
          const break1 = fall > 0.012 ? smooth((fall - 0.012) / 0.05) * smooth((0.55 - under) / 0.4) : 0;
          if (break1 > 0) { const w1 = noise((s2 - t * run * 1.1) / 0.55, n2 / 0.2, seed + 603) + 0.6 * noise(s2 / 0.8, n2 / 0.35, seed + 604), k = smooth((w1 - 0.72 + 0.45 * break1 + 0.4 * noise(s2 / 4.5, n2 / 2.2, seed + 605)) / 0.12) * lerp(0.35, 0.85, a2) * break1; const lf = light.sky + light.sun * 0.8 * farLit(px, py, pz); cr += (FOAM[0] * lf - cr) * k; cg += (FOAM[1] * lf - cg) * k; cb += (FOAM[2] * lf - cb) * k; }
          RGB[0] = cr; RGB[1] = cg; RGB[2] = cb; haze(D2, wx, wy);
        } else haze(d, wx, wy);
        r += Math.min(255, RGB[0]); g2 += Math.min(255, RGB[1]); b += Math.min(255, RGB[2]);
      }
      if (skies > 0) { const u = ((x + 0.5) * ss - SW / 2) / foc, v = ((y + 0.5) * ss - SH / 2) / foc, wx = fx + u * rx + v * dxx, wy = fy + u * ry + v * dyy, wz = fz + v * dzz, l = 1 / Math.sqrt(wx * wx + wy * wy + wz * wz), px = sky.at(wx * l, wy * l, Math.max(0, wz * l), sky.screenBayer(x, y), (x + 0.5 - W / 2) / (H / 2), (y + 0.5 - H / 2) / (H / 2)); r += (px & 255) * skies; g2 += ((px >>> 8) & 255) * skies; b += ((px >>> 16) & 255) * skies; }
      out[y * W + x] = (0xff000000 | (Math.round(b * each2) << 16) | (Math.round(g2 * each2) << 8) | Math.round(r * each2)) >>> 0;
    }
    tick('the looks'); forget();
    return { px: out, took, tris, stones, tufts, ribbons, TOP, ZB, KB, WB, SW, view: { ex, ey, ez, rx, ry, dxx, dyy, dzz, fx, fy, fz, foc, SH } };
  }
  const ZT = new Float64Array(TN * TN);
  if (L.lowest === undefined) { let [lo, hi] = [1e9, -1e9]; for (const z of L.wide.Z) { if (z < lo) lo = z; if (z > hi) hi = z; } for (let k = 0; k < L.Z.length; k += 17) { if (L.Z[k] < lo) lo = L.Z[k]; if (L.Z[k] > hi) hi = L.Z[k]; } L.lowest = lo - 4; L.highest = hi + 4; }
  return { draw, tiles, lists, forgetAll: () => { tiles.clear(); lists.clear(); }, groundInk, RGB };
};
