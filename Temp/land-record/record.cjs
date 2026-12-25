// THE LAND'S RECORD on ROUND GROUND's bench: what lies on the squares of levels 2 to 7. Level 2 is the first to say (climate, the law of life.ts, the measured sums); every level under it is dealt its parent's shares (grown/shares.ts) by its own causes (grown/leads.ts).
// Kept beside a square's `.bin` as `.sh`: SIDE x SIDE x MANY sixteenths. RECORD_ASK=5: that level asks for itself again (a planted fault).
const fs = require('node:fs'), path = require('node:path'); const R = 6.371e6;
module.exports = ({ L: ladder, W, raw, wideIs, T, TOLD, code, WAVES_KM, HERE }) => {
  let S = null, C = null; const start = () => { if (S) return; const L = ladder(), of = (n) => L.get(path.join(T, 'grown', `${n}.ts`)); C = code(); S = { ...of('shares'), ...of('leads'), life: of('life'), noise: L.get(path.join(T, 'noise.ts')).snoise, G: L.DEEP.GROUND }; };
  const shareOf = (name) => path.join(TOLD, `${name.replaceAll('/', '-')}.sh`), had = new Map(), ASK = Number(process.env.RECORD_ASK ?? 0), M = 21;
  const told = { blocks: 0, bound: 0, water: 0 };
  /** The shares of a square of levels 2 to 7, its parents' first. */
  function shares(name) { const h = had.get(name); if (h) return h; let u; if (fs.existsSync(shareOf(name))) u = new Uint8Array(fs.readFileSync(shareOf(name))); else { u = tell(name); const f = `${shareOf(name)}.${process.pid}`; fs.writeFileSync(f, u); fs.renameSync(f, shareOf(name)); } if (had.size > 60) had.delete(had.keys().next().value); had.set(name, u); return u; }
  /** Everything a level knows of its own land, on the shares' raster. */
  function causes(name) {
    start(); const { WIDE, REACH, HALO, RAST, K, smooth } = S, [l, f, i, j] = name.split('/').map(Number), w = W(), side = 2 / 4 ** l, a0 = -1 + i * side, b0 = -1 + j * side, step = (side * R) / 128, big = wideIs(name), P = [0, 0, 0], Q = [0, 0, 0], n2 = WIDE * WIDE;
    const soft = (A, x, y) => { const u = (x + 16) / 8, v = (y + 16) / 8, c = Math.min(M - 2, Math.max(0, Math.floor(u))), r = Math.min(M - 2, Math.max(0, Math.floor(v))), s = u - c, t = v - r, k = r * M + c; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + M] * (1 - s) + A[k + M + 1] * s) * t; };
    const o = { l, step, h: big.h, up: big.up, heat: new Float32Array(n2), flat: new Float32Array(n2).fill(9), soil: new Float32Array(n2), pole: [0, 1], soft: 0 }, water = new Uint8Array(n2), rain = new Float32Array(n2), sl = new Float32Array(n2), n = new Float32Array(n2);
    // The flat a river has worn beside itself, told by the lines: the great ones' from VALE, the lesser from PARISH.
    for (const [from, least, most] of [[4, 6e8, 1e13], [5, 4e7, 6e8]]) { const a = Math.min(l, from); if (a < 3 || (from === 5 && l < 5)) continue; const t = 4 ** (l - a), I = Math.floor(i / t), J = Math.floor(j / t), LL = a === l ? big.lines : wideIs(C.nameOf(a, f, I, J)).lines, ox = (i - I * t) * 128, oy = (j - J * t) * 128;
      for (let c = 0; c < LL.length; c += 5) { const q = LL[c + 4]; if (q < least || q >= most) continue; const half = (0.0165 * Math.sqrt(q)) / step, r = half * 1.5 + 1, x0 = LL[c] * t - ox, y0 = LL[c + 1] * t - oy, dx = LL[c + 2] * t - ox - x0, dy = LL[c + 3] * t - oy - y0, m = Math.max(1e-6, dx * dx + dy * dy), xa = Math.max(0, Math.ceil(Math.min(x0, x0 + dx) - r) + REACH), xb = Math.min(WIDE - 1, Math.floor(Math.max(x0, x0 + dx) + r) + REACH), ya = Math.max(0, Math.ceil(Math.min(y0, y0 + dy) - r) + REACH), yb = Math.min(WIDE - 1, Math.floor(Math.max(y0, y0 + dy) + r) + REACH);
        for (let y = ya; y <= yb; y += 1) for (let x = xa; x <= xb; x += 1) { const u = x - REACH - x0, v = y - REACH - y0, e = Math.min(1, Math.max(0, (u * dx + v * dy) / m)), d = Math.hypot(u - e * dx, v - e * dy) / half, k = y * WIDE + x; if (d < o.flat[k]) o.flat[k] = d; } } }
    // PATCHES OF SOIL and old burns, every size told once: by the first level that can hold it.
    const holds = (km, s) => smooth(3, 7, (km * 1000) / s), WAVES = WAVES_KM.map((km, q) => ({ f: R / (km * 1000), amp: 0.3 * 0.8 ** q, there: holds(km, step), fresh: holds(km, step) - (l > 2 ? holds(km, step * 4) : 0), o: q })); o.soft = 0.035 + 0.55 * Math.sqrt(WAVES.reduce((a, v) => a + (v.amp * (1 - v.there)) ** 2, 0));
    for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) { const k = y * WIDE + x, X = x - REACH, Y = y - REACH, c = (Y + HALO) * RAST + X + HALO, h = big.h[c], g = big.ground[c]; C.facePoint(f, a0 + (X / 128) * side, b0 + (Y / 128) * side, P);
      if (g === S.G.LAKE) water[k] = K.FRESH; else if (h <= 0 && (l < 3 || g === S.G.SEA)) water[k] = K.SEA;
      o.heat[k] = soft(big.ch, X, Y) - (6.5 * Math.max(0, h)) / 1000; rain[k] = soft(big.cw, X, Y); sl[k] = soft(big.cs, X, Y);
      for (const v of WAVES) { if (v.there <= 0) continue; const z = v.amp * S.noise(w.w.hillNoise, P[0] * v.f + 3.7 * v.o, P[1] * v.f - 1.9 * v.o, P[2] * v.f + 0.6 * v.o); n[k] += v.there * z; o.soil[k] += v.fresh * z; } }
    { const way = (x, y) => { const at = (u, v) => C.facePoint(f, a0 + (u / 128) * side, b0 + (v / 128) * side, Q)[1], u = at(x + 1, y) - at(x - 1, y), v = at(x, y + 1) - at(x, y - 1), m = Math.hypot(u, v) || 1, s = at(x, y) >= 0 ? 1 : -1; return [(s * u) / m, (s * v) / m]; }, a = way(0, 0), b = way(128, 0), c = way(0, 128); o.pole = [a[0], a[1], (b[0] - a[0]) / 128, (b[1] - a[1]) / 128, (c[0] - a[0]) / 128, (c[1] - a[1]) / 128]; }
    return { o, water, rain, sl, n, lines: big.lines, f, a0, b0, side, l, step };
  }
  /** The coarsest level says how much there is of each kind: who lives there by the climate, how much of it is wood, and what it can't see itself by the measured sums. */
  function firstParts({ o, rain, sl, n, lines, f, a0, b0, side, l, step }) {
    const { WIDE, REACH, HALO, RAST, K, LAND_KINDS: Q, smooth } = S, w = W(), out = new Float32Array(WIDE * WIDE * Q), P = [0, 0, 0], FOR = { MOSS: K.MOSS, STRAW: K.STRAW, MARSH: K.MARSH, CRUST: K.CRUST, SAND: K.SAND }, plain = new Float32Array(WIDE * WIDE);
    // (How much of a sample is a great river's flat: its length there, times how wide its flat is.)
    if (l < 4) { const LL = lines; for (let c = 0; c < LL.length; c += 5) { const len = Math.hypot(LL[c + 2] - LL[c], LL[c + 3] - LL[c + 1]), much = (len * 2 * 0.0165 * Math.sqrt(LL[c + 4])) / step, x = Math.round((LL[c] + LL[c + 2]) / 2) + REACH, y = Math.round((LL[c + 1] + LL[c + 3]) / 2) + REACH; if (x >= 0 && y >= 0 && x < WIDE && y < WIDE) plain[y * WIDE + x] += much; } }
    for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) { const k = y * WIDE + x, q = k * Q, c = (y - REACH + HALO) * RAST + x - REACH + HALO, h = o.h, g = Math.hypot(h[c + 1] - h[c - 1], h[c + RAST] - h[c - RAST]) / (2 * step), heat = o.heat[k]; C.facePoint(f, a0 + ((x - REACH) / 128) * side, b0 + ((y - REACH) / 128) * side, P);
      const low = { stream: 1, lake: 0, sea: 0, up: (o.up[c] / 6100) * 8, run: () => 1, fp: Math.max(side / 128, 2.4e-4) }, who = HERE[S.life.lives(w.w, ...P, heat, rain[k], ((sl[k] * 0.2454) / 0.19583) * (w.w.eight ? 3 : 1), low)] ?? 'GRASS', hollow = 1 - smooth(1, 26, o.up[c]);
      const white = S.whiteWithin(-9 + 5 * n[k] - heat, g, step), rock = S.steepWithin(l, g) * (1 - 0.7 * white); let left = 1; out[q + K.SNOW] = white * (1 - 0.3 * rock); left -= out[q + K.SNOW]; out[q + K.ROCK] = left * rock; left -= out[q + K.ROCK];
      if (who in FOR) { out[q + FOR[who]] += left; continue; } const river = Math.min(0.9, plain[k]), flats = Math.max(river, o.flat[k] < 1 ? 1 - smooth(0.55, 1.05, o.flat[k]) : 0), marsh = left * 0.03 * river; out[q + K.MARSH] += marsh; left -= marsh;
      const s = (who === 'GRASS' ? -0.17 : 0.11) + 0.5 * smooth(0.05, 0.4, g) + 0.12 * hollow * (1 - smooth(0.02, 0.1, g)) + n[k], wood = left * smooth(-o.soft, o.soft, s) * (1 - flats), needle = who === 'NEEDLE' ? 1 : who === 'BROAD' ? 0 : 1 - smooth(6, 8, heat); out[q + K.NEEDLE] += wood * needle; out[q + K.BROAD] += wood * (1 - needle); out[q + K.MEADOW] += left - wood; }
    return out;
  }
  function tell(name) { start(); const l = +name[0], c = causes(name), w = keep(name, c); void w; if (l === 2 || l === ASK) return S.first(firstParts(c), c.water); const [, f, i, j] = name.split('/').map(Number), up = shares(C.nameOf(l - 1, f, i >> 2, j >> 2)); return S.deal(up, (i & 3) * 32, (j & 3) * 32, S.leadsOf(c.o), c.water, told); }
  let last = [null, null]; const keep = (name, c) => (last = [name, c]);
  /** A square for the drawer: its leading kind, its wood, how wet it is. */
  function make(name) {
    start(); const u = shares(name), { SIDE, EDGE, MANY, K, WHOLE, REACH, WIDE, HALO, RAST, smooth, leader } = S, r = raw(name), c = last[0] === name ? last[1] : causes(name), LAND = C.LAND, N = SIDE * SIDE, kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N), [l, f, i, j] = name.split('/').map(Number);
    const INK = { ROCK: 'ROCK', SCREE: 'SCREE', SAND: 'SAND', SOIL: 'SOIL', STRAW: 'STRAW', MEADOW: 'GRASS', MARSH: 'MARSH', MOSS: 'MOSS', CRUST: 'CRUST', SNOW: 'SNOW', ICE: 'ICE', FRESH: 'FRESH', SEA: 'SEA' }, as = S.KINDS.map((k) => LAND[INK[k] ?? 'GRASS']);
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) { const k = y * SIDE + x, o = k * MANY, q = leader(u, o); kind[k] = as[q]; if (q >= K.FRESH) continue; const wood = u[o + K.BROAD] + u[o + K.NEEDLE]; if ((q === K.BROAD || q === K.NEEDLE) && u[o + K.STRAW] > u[o + K.MEADOW]) kind[k] = as[K.STRAW]; cover[k] = Math.round((127 * wood) / WHOLE) + (wood > 0 && u[o + K.NEEDLE] >= u[o + K.BROAD] ? 128 : 0);
      const a = (y - EDGE + HALO) * RAST + x - EDGE + HALO, h = c.o.h, g = Math.min(1, Math.hypot(h[a + 1] - h[a - 1], h[a + RAST] - h[a - RAST]) / (2 * c.step)), b = (y - EDGE + REACH) * WIDE + x - EDGE + REACH; wet[k] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - 0.5 * g + 0.2 * (1 - smooth(1, 26, c.o.up[a])) * (1 - g) + 0.25 * c.n[b]))); }
    return { l, f, i, j, h: r.h, kind, wet, cover, lines: r.lines };
  }
  return { make, shares, shareOf, told, causes, get S() { start(); return S; } };
};
