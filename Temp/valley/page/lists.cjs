// THE VALLEY'S PAGE: what the card is given to draw. Everything here is worked out from the land (land.cjs) on the processor, in helpers, a square at a time; the card is handed plain rows of numbers and decides no place.
//   tile(l, i, j)     a square of the ground's mesh, 32 x 32 steps of FINEST * 2^l metres, with what the next coarser one says at its corners
//   stones(c, i, j)   the stones of one size in a square; `rolled` the great ones; `wall` those that look out of a cut bank
//   tufts(r, i, j)    what grows, by rank: each tuft has its own number, and the lower it is the farther off it is still drawn. Rank r holds the numbers from 4^-(r+1) to 4^-r, on squares that double, so no tuft is in two lists.
const { rnd, hash, clamp, smooth, noise } = require('../num.cjs');
const { ON } = require('../land.cjs'), { grow, T } = require('../trees.cjs');

const TL = 32, TN = TL + 1, FINEST = 1 / 16, TOPL = 10, TILE = 28; // (bytes a corner)
const SIZES = [0.035, 0.065, 0.12, 0.23, 0.45, 0.85], SCH = 64, SNET = SIZES.map((s) => s * 1.55), STONE = 8, GROUPS = 4; // (numbers a stone)
const TNET = 0.2, TSQ = 4, RANKS = 5, TUFT = 8;
/** The most of each size that lies on ground wholly grown over. */
const GREEN = [0, 0.04, 0.06, 0.06, 0.05, 0.012];
const LIES = { [ON.GRAVEL]: [0.75, 0.75, 0.6, 0.28, 0.05, 0.004], [ON.SCREE]: [0.8, 0.85, 0.8, 0.62, 0.34, 0.1], [ON.ROCK]: [0.12, 0.15, 0.12, 0.08, 0.03, 0.01], [ON.SAND]: [0.05, 0.04, 0.015, 0.004, 0, 0], [ON.SOIL]: [0.12, 0.09, 0.05, 0.02, 0.004, 0], [ON.HEATH]: [0, 0.02, 0.03, 0.03, 0.025, 0.006], [ON.DRY]: [0, 0, 0.008, 0.008, 0.007, 0.002], [ON.GRASS]: [0, 0, 0.001, 0.001, 0.0015, 0.0006], [ON.SEDGE]: [0, 0, 0, 0.001, 0.002, 0], [ON.REED]: [0, 0, 0, 0, 0, 0], [ON.SNOW]: [0, 0, 0, 0.004, 0.01, 0.01], [ON.MOSS]: [0, 0, 0, 0, 0, 0], [ON.ICE]: [0.004, 0.006, 0.008, 0.006, 0.004, 0.002], [ON.LAVA]: [0.3, 0.42, 0.45, 0.4, 0.26, 0.1], [ON.GLOW]: [0.1, 0.16, 0.2, 0.2, 0.14, 0.05], [ON.DUST]: [0.16, 0.1, 0.05, 0.022, 0.009, 0.003], [ON.MAT]: [0, 0.01, 0.02, 0.02, 0.02, 0.008] };
/** What grows: how tall, how many of its places are taken. (Its blades, their width and how they lean: the card's, shaders.cjs, by the same number.) */
const GROW = { [ON.GRASS]: { tall: 0.3, all: 1 }, [ON.DRY]: { tall: 0.38, all: 0.62 }, [ON.HEATH]: { tall: 0.34, all: 0.55 }, [ON.SEDGE]: { tall: 0.62, all: 0.75 }, [ON.REED]: { tall: 1.55, all: 0.7 } };

/** The meadow's own wildness: how rank it stands, how many herbs are in it, which (shaders.cjs says it again, for what is seen from far off). */
const wild = (x, y, wet, seed) => { const w = noise(x / 19, y / 19, seed + 451) + 0.55 * noise(x / 6.3, y / 6.3, seed + 452); return { rank: smooth(0.5 + 0.85 * w + (wet - 0.55) * 1.1), herbs: smooth((noise(x / 11, y / 11, seed + 453) + 0.45 * noise(x / 3.1, y / 3.1, seed + 454) - 0.02) / 0.42), which: 0.5 + 1.1 * noise(x / 37, y / 37, seed + 455) }; };
const rankly = (rank) => 0.5 + 1.0 * rank;

function lists(land) {
  const { L, M } = land, seed = land.seed, G = { z: 0, cut: 0, soil: 0, sand: 0, gravel: 0, wet: 0, sun: 0, snow: 0, worn: 0 }, G2 = { ...G };
  const steepAt = (x, y, z) => { const a = land.ground(x + 0.15, y, G2).z - z, b = land.ground(x, y + 0.15, G2).z - z; return { gx: a / 0.15, gy: b / 0.15 }; };
  /** How high what grows stands over the ground there, over some metres: the meadow as a body. */
  const bodyAt = (x, y, cut, steep, q) => { if (cut > 0.3) return 0; land.matter(x, y, G2); const on = land.top(G2, x, y, cut, steep, Math.max(0.3, q)), k = GROW[on]; return k === undefined ? 0 : k.tall * rankly(wild(x, y, G2.wet, seed).rank) * (0.55 + 0.45 * k.all) * (0.85 + 0.3 * noise(x / 3.1, y / 3.1, seed + 407)); };
  function tile(l, i, j) {
    const q = FINEST * 2 ** l, m = TN + 2, z = new Float32Array(m * m), c = new Float32Array(m * m), buf = new ArrayBuffer(TN * TN * TILE), f = new Float32Array(buf), s = new Int16Array(buf), u = new Uint16Array(buf), zc = new Float32Array(TN * TN), cc = new Float32Array(TN * TN);
    let [lo, hi] = [1e9, -1e9];
    for (let b = 0; b < m; b += 1) for (let a = 0; a < m; a += 1) { land.ground((i * TL + a - 1) * q, (j * TL + b - 1) * q, G, q); z[b * m + a] = G.z; c[b * m + a] = G.cut; }
    for (let b = 0; b < TN; b += 2) for (let a = 0; a < TN; a += 2) { land.ground((i * TL + a) * q, (j * TL + b) * q, G, 2 * q); zc[b * TN + a] = G.z; cc[b * TN + a] = G.cut; }
    const nx = (a, b) => (z[(b + 1) * m + a] - z[(b + 1) * m + a + 2]) / (2 * q), ny = (a, b) => (z[b * m + a + 1] - z[(b + 2) * m + a + 1]) / (2 * q);
    for (let b = 0; b < TN; b += 1) for (let a = 0; a < TN; a += 1) {
      const k = b * TN + a, o = k * (TILE / 4), o2 = o * 2, zz = z[(b + 1) * m + a + 1], cut = c[(b + 1) * m + a + 1], gx = nx(a, b), gy = ny(a, b), n = 1 / Math.sqrt(1 + gx * gx + gy * gy), da = a & 1, db = b & 1, k1 = (b - db) * TN + a - da, k2 = (b + db) * TN + a + da;
      if (zz < lo) lo = zz; if (zz > hi) hi = zz;
      const hx = (nx(a - da, b - db) + nx(a + da, b + db)) / 2, hy = (ny(a - da, b - db) + ny(a + da, b + db)) / 2, h = 1 / Math.sqrt(1 + hx * hx + hy * hy), x = (i * TL + a) * q, y = (j * TL + b) * q, ch = land.channel(x, y);
      f[o] = zz; f[o + 1] = (zc[k1] + zc[k2]) / 2;
      s[o2 + 4] = gx * n * 32767; s[o2 + 5] = gy * n * 32767; s[o2 + 6] = hx * h * 32767; s[o2 + 7] = hy * h * 32767;
      u[o2 + 8] = clamp(cut / 8) * 65535; u[o2 + 9] = clamp((cc[k1] + cc[k2]) / 16) * 65535;
      u[o2 + 10] = (ch.reach < 0 ? 1 : clamp((zz - ch.ws + 2) / 4)) * 65535; // (Over the running water beside it, from 2 m under it to 2 m over.)
      u[o2 + 11] = q < 0.2 || q > 40 ? 0 : clamp(bodyAt(x, y, cut, Math.sqrt(gx * gx + gy * gy), q) / 2) * 65535;
      u[o2 + 12] = M.dug === null ? 0 : clamp(M.dug.damp(x, y, zz)) * 65535; u[o2 + 13] = M.dug === null || !M.dug.has(x, y) ? 0 : clamp(M.dug.matter(x, y, G2).loose * 4) * 65535;
    }
    return { buf, lo, hi };
  }

  /** Whether a square can hold no small stone at all (deep soil everywhere, no water near): asked at a few places, before thousands are. */
  function grownOver(x0, y0, size) { if (land.W.life < 2 || land.W.sand) return false; for (let b = 0; b <= 4; b += 1) for (let a = 0; a <= 4; a += 1) { const x = x0 + (a * size) / 4, y = y0 + (b * size) / 4; if (land.channel(x, y).reach >= 0) return false; land.matter(x, y, G); if (G.soil < 0.3 || (M.dug !== null && M.dug.has(x, y))) return false; } return true; }
  const out = (a) => ({ buf: Float32Array.from(a).buffer });
  const ints = new Float32Array(1), bits = new Uint32Array(ints.buffer), asFloat = (h) => h; void bits; void asFloat;
  /** A stone: x, y from its square's corner, z, how wide, its own number (24 bits, a whole number a float holds), the way of the ground. A round one's width is told with a minus. */
  const lay = (a, x0, y0, x, y, z, size, round, h, nx, ny) => { let lo = z; if (a.lo > lo) a.lo = lo; if (a.hi < z + size) a.hi = z + size; a.push(x - x0, y - y0, z, round ? -size : size, h & 0xffffff, nx, ny, overOf(x, y, z)); };
  const overOf = (x, y, z) => { const c = land.channel(x, y); return c.reach < 0 ? 9 : z - c.ws; }; // (how high it lies over the water beside it: what of it is wet)
  const list = () => Object.assign([], { lo: 1e9, hi: -1e9 }), done = (a) => ({ ...out(a), lo: a.lo, hi: a.hi });
  function stones(c, i, j) {
    const size = SIZES[c], net = SNET[c], a = list(), sq = net * SCH, x0 = i * sq, y0 = j * sq;
    if (c < 2 && sq < 12 && grownOver(x0, y0, sq)) return done(a);
    // (In sixteen lots of 16 x 16 places, so that only the near ones need be drawn as full shapes.)
    const per = SCH / GROUPS, lots = [0]; for (let lot = 0; lot < GROUPS * GROUPS; lot += 1, lots.push(a.length / STONE)) { const most = grownOver(x0 + (lot % GROUPS) * per * net, y0 + ((lot / GROUPS) | 0) * per * net, per * net) ? GREEN[c] : 0.86; for (let b = ((lot / GROUPS) | 0) * per, b1 = b + per; b < b1; b += 1) for (let d = (lot % GROUPS) * per, d1 = d + per; d < d1; d += 1) {
      const I = i * SCH + d, J = j * SCH + b, r = rnd(I, J, seed + 300 + c); if (r > most) continue;
      const x = (I + 0.15 + 0.7 * rnd(I, J, seed + 310 + c)) * net, y = (J + 0.15 + 0.7 * rnd(I, J, seed + 320 + c)) * net;
      const lumps = clamp(1 + 0.9 * noise(x / (size * 14), y / (size * 14), seed + 330 + c)); if (r > 0.85 * lumps) continue;
      land.ground(x, y, G); const z = G.z, cut = G.cut; land.matter(x, y, G); const { gx, gy } = steepAt(x, y, z), steep = Math.sqrt(gx * gx + gy * gy);
      if (steep > 1.3) continue;
      const on = land.top(G, x, y, cut, steep, 0.05, overOf(x, y, z));
      if (r > LIES[on][c] * lumps) continue;
      if (land.W.sand && on === ON.SAND && G.sand > 0.35) continue; // (No stone lies on sand that the wind brought.)
      if (land.W.lava && on === ON.GLOW && G.snow > 0.8) continue;
      const fresh = land.W.struck ? 0.35 + 2.2 * G.wet : 1; if (r > LIES[on][c] * lumps * fresh) continue;
      const n = 1 / Math.sqrt(1 + gx * gx + gy * gy), round = on === ON.GRAVEL || (cut > 0.05 && G.worn > 0) ? 1 : 0;
      lay(a, x0, y0, x, y, z, size * (0.62 + 0.75 * rnd(I, J, seed + 340 + c)), round, hash(I, J, seed + 350 + c), -gx * n, -gy * n);
    } }
    return { ...done(a), lots };
  }
  const BK = [0, 0, 0, 0, 0], WALL = 0.1;
  /** Those that look out of a cut bank, and those that have fallen out of it: 16 m of a river's bank, told from its first place. */
  function wall(reach, i) {
    const a = list(), p0 = L.reaches[reach].P[i * 16];
    for (let I2 = i * 8; I2 < i * 8 + 8; I2 += 1) for (let side = 0; side < 2; side += 1) {
      for (let d = 0; d < 20; d += 1) for (let b = 0; b < 30; b += 1) {
        const I = I2 * 20 + d, J = b + side * 40, r = rnd(I, J, seed + 360 + reach); if (r > 0.5) continue;
        if (!land.bank(reach, (I + rnd(I, J, seed + 361)) * WALL, -0.25 + (b + rnd(I, J, seed + 362)) * WALL, side ? 1 : -1, BK)) continue;
        land.ground(BK[0] + BK[3] * -0.03, BK[1] + BK[4] * -0.03, G); const cut = G.cut; if (cut < 0.1) continue; land.matter(BK[0], BK[1], G);
        const under = cut - G.soil - G.sand, many = under > 0 ? 0.5 : cut < G.soil ? 0.02 : 0; if (r > many) continue;
        if (M.dug !== null && M.dug.has(BK[0] - BK[3] * 0.4, BK[1] - BK[4] * 0.4)) continue;
        const b2 = rnd(I, J, seed + 363), size = 0.04 + 0.26 * b2 * b2 * b2, sunk = size * (0.05 + 0.3 * rnd(I, J, seed + 365)), clump = noise(I * WALL / 1.3, (J - side * 40) * WALL / 0.35, seed + 366);
        if (clump < -0.12) continue;
        lay(a, p0.x, p0.y, BK[0] - BK[3] * sunk, BK[1] - BK[4] * sunk, BK[2] - size * 0.2, size, 1, hash(I, J, seed + 364), BK[3] * 0.35, BK[4] * 0.35);
      }
      for (let d = 0; d < 26; d += 1) {
        const I = I2 * 26 + d; if (rnd(I, side, seed + 367) > 0.62 || !land.bank(reach, I2 * 2 + 2 * rnd(I, side, seed + 368), 0.15, side ? 1 : -1, BK)) continue;
        const b2 = rnd(I, side, seed + 369), size = 0.06 + 0.3 * b2 * b2, far = 0.05 + 0.75 * rnd(I, side, seed + 370) * rnd(I, side, seed + 371) + size * 0.4, x = BK[0] + BK[3] * far, y = BK[1] + BK[4] * far;
        land.ground(x, y, G); const z = G.z; if (z > BK[2] + 0.3) continue; lay(a, p0.x, p0.y, x, y, z, size, 1, hash(I, side, seed + 372), 0, 0);
      }
    }
    return done(a);
  }
  const rolledIn = new Map(); for (let q = 0; q < L.rolled.length; q += 4) { const k = `${Math.floor(L.rolled[q] / 128)},${Math.floor(L.rolled[q + 1] / 128)}`; if (!rolledIn.has(k)) rolledIn.set(k, []); rolledIn.get(k).push(q); }
  function rolled(i, j) {
    // (In sixteen lots, as the small ones: so only those near by need their full shape.)
    const a = list(), lots = [0], mine = rolledIn.get(`${i},${j}`) ?? [], lotOf = (q) => Math.min(3, Math.floor((L.rolled[q] - i * 128) / 32)) + 4 * Math.min(3, Math.floor((L.rolled[q + 1] - j * 128) / 32));
    for (let lot = 0; lot < 16; lot += 1, lots.push(a.length / STONE)) for (const q of mine) if (lotOf(q) === lot) { const [x, y, size, no] = L.rolled.subarray(q, q + 4); land.ground(x, y, G); const z = G.z, { gx, gy } = steepAt(x, y, z), n = 1 / Math.sqrt(1 + gx * gx + gy * gy); lay(a, i * 128, j * 128, x, y, z, size, 0, hash(no, 7, seed), -gx * n * 0.6, -gy * n * 0.6); }
    return { ...done(a), lots };
  }

  /** A tuft: x, y from its square's corner, z, what it is, its rank (0 to 1), how tall, its own number. */
  function tufts(r, i, j) {
    if (land.W.life < 2) return done(list());
    const sq = TSQ * 2 ** r, n = Math.round(sq / TNET), hi = 4 ** -r, low = r === RANKS - 1 ? 0 : hi / 4, a = list(), x0 = i * sq, y0 = j * sq;
    for (let b = 0; b < n; b += 1) for (let d = 0; d < n; d += 1) {
      const I = i * n + d, J = j * n + b, rank = rnd(I, J, seed + 405); if (rank >= hi || rank < low) continue;
      const x = (I + rnd(I, J, seed + 401)) * TNET, y = (J + rnd(I, J, seed + 402)) * TNET, taken = rnd(I, J, seed + 403);
      land.ground(x, y, G); const z = G.z, cut = G.cut, beside = land.channel(x, y), over = beside.reach === 0 ? z - beside.ws : 9;
      // (WHERE THE LAST FLOOD STOOD it left what floated on it: sticks and stalks, lying in a line along its edge, thickest in the bays.)
      if (land.W.life > 2 && over > 0.62 && over < 1.5 && taken < 0.62 * smooth(1 - Math.abs(over - 1.02 - 0.1 * noise(x / 7, y / 7, seed + 411)) / 0.17) * clamp(0.35 + 1.3 * noise(x / 5, y / 5, seed + 412)) && !(M.dug !== null && M.dug.has(x, y))) { if (z < a.lo) a.lo = z; if (z + 0.4 > a.hi) a.hi = z + 0.4; a.push(x - x0, y - y0, z + 0.03, 12, rank, 0.10 + 0.16 * rnd(I, J, seed + 406), hash(I, J, seed + 408) & 0xffffff, -1); continue; }
      const down = M.dug === null ? 0 : M.dug.turf(x, y); if (cut > 0.3 && down < 0.4) continue; land.matter(x, y, G); if (down >= 0.4) { G.loose = 0; }
      const { gx, gy } = steepAt(x, y, z), steep = Math.sqrt(gx * gx + gy * gy), on = down >= 0.4 ? (taken < 0.5 && steep < 1.1 ? ON.GRASS : -1) : land.top(G, x, y, cut, steep, 0.05), kind = GROW[on]; // (What came down with its bank goes on growing where it lies, bent over.)
      if (kind === undefined || taken > kind.all * clamp(1.05 + 0.5 * noise(x / 1.1, y / 1.1, seed + 404))) continue;
      const c = land.channel(x, y); if (c.reach >= 0 && c.ws > z + (on === ON.REED ? 0.5 : 0.03)) continue;
      const wi = wild(x, y, G.wet, seed), own = rnd(I, J, seed + 409), bloom = on !== ON.REED && on !== ON.HEATH && own < 0.42 * wi.herbs * (on === ON.DRY ? 0.5 : 1) ? clamp(Math.floor((wi.which + 0.35 * (rnd(I, J, seed + 410) - 0.5)) * 4), 0, 3) : -1;
      const tall = kind.tall * rankly(wi.rank) * (0.7 + 0.6 * rnd(I, J, seed + 406) + 0.25 * noise(x / 3.1, y / 3.1, seed + 407)) * (down >= 0.4 ? 0.6 : 1);
      if (z < a.lo) a.lo = z; if (z + tall > a.hi) a.hi = z + tall;
      a.push(x - x0, y - y0, z, on, rank, tall, hash(I, J, seed + 408) & 0xffffff, bloom);
    }
    return done(a);
  }

  /** THE TREES of a square of 32 m (`thin` 0) or 128 m (1: the thicker wood, and of the leaves one in sixteen, for far off). Its wood the thickest first, its leaves by their own number, the lowest first: so the first so many of
   *  either are what is left of them from farther away, and no more need be looked at. */
  const TREES = 32, grid = new Map(); let known = null;
  function standing() { if (known === land.trees) return; known = land.trees; grid.clear(); for (let k = 0; k < known.length; k += T) { const key = `${Math.floor(known[k] / TREES)},${Math.floor(known[k + 1] / TREES)}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(k); } }
  const grown = new Map(); const treeAt = (k) => { let g = grown.get(k); if (g) return g; const t = { x: known[k], y: known[k + 1], z: known[k + 2], years: known[k + 3], high: known[k + 4], wide: known[k + 5], no: known[k + 6], dead: known[k + 7], wet: known[k + 8], kind: known[k + 9] }, near = [], I = Math.floor(t.x / TREES), J = Math.floor(t.y / TREES); for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) for (const q of grid.get(`${I + a},${J + b}`) ?? []) { const dx = known[q] - t.x, dy = known[q + 1] - t.y, r = known[q + 5] + t.wide + 0.8; if (q !== k && dx * dx + dy * dy < r * r && !known[q + 7]) near.push([dx, dy, known[q + 4], known[q + 5]]); } g = { t, ...grow(t, near) }; if (grown.size > 400) grown.clear(); grown.set(k, g); return g; };
  /** One that has fallen lies as the ground does, away from the wind or down the slope; its twigs are long gone, and it has sunk in a little. */
  function fallen(t, w, wood, ox, oy, thin) { const a = land.high(t.x + 2, t.y) - land.high(t.x - 2, t.y), b = land.high(t.x, t.y + 2) - land.high(t.x, t.y - 2); let [dx, dy] = [0.8 - a * 1.5 + (rnd(t.no, 1, 761) - 0.5), 0.6 - b * 1.5 + (rnd(t.no, 2, 761) - 0.5)]; const l = Math.sqrt(dx * dx + dy * dy) || 1; dx /= l; dy /= l; const far = t.high, zf = land.high(t.x + dx * far, t.y + dy * far), z0 = land.high(t.x, t.y), up = (zf - z0) / far, put = (x, y, z) => { const e = x * dx + y * dy, s = -x * dy + y * dx; return [ox + dx * z - dy * s, oy + dy * z + dx * s, z0 + up * z + 0.06 + Math.max(-0.05, e * 0.55 + 0.12)]; };
    for (let q = 0; q < w.length; q += 8) { if (w[q + 3] < (thin ? 0.05 : 0.016)) continue; const A = put(w[q], w[q + 1], Math.max(0, w[q + 2])), B = put(w[q + 4], w[q + 5], w[q + 6]); wood.push([...A, -w[q + 3], ...B, w[q + 7] + 10 * t.kind]); } }
  function trees(thin, i, j) {
    standing(); const many = thin ? 4 : 1, wood = [], leaves = [], x0 = i * TREES * many, y0 = j * TREES * many; let [lo, hi] = [1e9, -1e9];
    for (let b = 0; b < many; b += 1) for (let a = 0; a < many; a += 1) for (const k of grid.get(`${i * many + a},${j * many + b}`) ?? []) {
      const { t, wood: w, leaves: l } = treeAt(k), ox = t.x - x0, oy = t.y - y0; if (t.dead === 2) { fallen(t, w, wood, ox, oy, thin); lo = Math.min(lo, t.z - 3); hi = Math.max(hi, t.z + 3); continue; } lo = Math.min(lo, t.z - 0.5); hi = Math.max(hi, t.z + t.high * 1.2 + 0.5);
      for (let q = 0; q < w.length; q += 8) if (!thin || w[q + 3] > 0.045) wood.push([w[q] + ox, w[q + 1] + oy, w[q + 2] + t.z, w[q + 3] * (t.dead ? -1 : 1), w[q + 4] + ox, w[q + 5] + oy, w[q + 6] + t.z, w[q + 7] + 10 * t.kind]);
      for (let q = 0; q < l.length; q += 8) { const h = l[q + 7], rank = rnd(h, t.no, 741); if (thin && rank > 1 / 16) continue; leaves.push([l[q] + ox, l[q + 1] + oy, l[q + 2] + t.z, rank, l[q + 3], l[q + 4], l[q + 6] * (l[q + 5] < 0 ? -1 : 1), (h & 0x1fffff) + t.kind * 0x200000]); }
    }
    wood.sort((p, q) => Math.abs(q[3]) - Math.abs(p[3])); leaves.sort((p, q) => p[3] - q[3]); const thick = [0.12, 0.06, 0.03, 0.015, 0.0075].map((r) => { let n = 0; while (n < wood.length && Math.abs(wood[n][3]) > r) n += 1; return n; });
    return { wood: Float32Array.from(wood.flat()).buffer, leaves: Float32Array.from(leaves.flat()).buffer, thick, lo, hi };
  }

  /** The running water's own face, every reach: 7 corners across at each step; x, y, z, how far along, how far across, its fall, how deep it is there, its mud, and how far from here its true edge lies (two). In stretches of 32 steps, each with its middle, so what is out of sight is left out. */
  function water() {
    const v = [], parts = [];
    L.reaches.forEach((r) => {
      const st = r.step ?? 1, P = r.P;
      for (let q0 = 0; q0 < P.length - 1; q0 += 32) {
        const first = v.length / 10, q1 = Math.min(P.length - 1, q0 + 32); let [lx, ly, lz, hx, hy, hz] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (let q = q0; q <= q1; q += 1) {
          const p = P[q], a = P[Math.max(0, q - 1)], b = P[Math.min(P.length - 1, q + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l, w = r.half + (r.half > 2 ? 1.6 : 0.5);
          // (Where the water truly ends on each side: from far off that is where its face ends too.)
          const edge = (side) => { let e = w; for (let u = w; u > 0; u -= w / 24) { if (land.wetAt(p.x + nx * u * side, p.y + ny * u * side) > 0.02) { e = u; break; } } return e; }, eL = st === 1 ? edge(-1) : r.half, eR = st === 1 ? edge(1) : r.half;
          for (let m = 0; m < 7; m += 1) { const t = m / 3 - 1, u = t * w, far = t < 0 ? t * eL : t * eR, X = p.x + nx * u, Y = p.y + ny * u, deep = st === 1 ? Math.max(0.02, land.wetAt(p.x + nx * far, p.y + ny * far)) : 0.7 * (1 - t * t); v.push(X, Y, p.ws, q * st, u, p.fall, deep, 0, nx * (far - u), ny * (far - u)); }
          lx = Math.min(lx, p.x - w); hx = Math.max(hx, p.x + w); ly = Math.min(ly, p.y - w); hy = Math.max(hy, p.y + w); lz = Math.min(lz, p.ws); hz = Math.max(hz, p.ws);
        }
        parts.push([first, q1 - q0, lx, ly, lz, hx, hy, hz]);
      }
    });
    return { buf: Float32Array.from(v).buffer, parts };
  }
  return { tile, stones, wall, rolled, tufts, trees, water };
}
module.exports = { lists, TL, TN, FINEST, TOPL, TILE, SIZES, SCH, SNET, STONE, GROUPS, TNET, TSQ, RANKS, TUFT, GROW };
