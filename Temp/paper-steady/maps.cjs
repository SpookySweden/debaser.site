// PAPER STEADY's own drawing, for the bench: every column of the picture walks over the land once, from near to far, and asks the LAND what is there. No net of samples on the screen.
// THE LAND HAS ONE MAP AT EACH SCALE, whole and settled: its sheets, its shores, its kinds, its light, its shade. Nothing in a map asks where the camera is. The picture shows one map, or one fading into the
// next by how far off the land is; an edge stands or fades where it lies, and never walks.
const G = 'globe.ts', P = 'paper.ts';
/** Into the engine, in memory: the camera rides as ever, the engine draws its sky down to the sea's horizon (lift 0), then this file draws the land over it. */
const plants = [
  [G, 'rayLift = (read && PAPER.on ? paperRise(h0) * PAPER_TALL : rs) * RELIEF * RELIEF_NEAR;', 'rayLift = PAPER_TALL * RELIEF * RELIEF_NEAR;'],
  [G, '      CE[2] *= k;\n    }\n  }\n', '      CE[2] *= k;\n    }\n  }\n  rayLift = 0;\n'],
  [G, '  if (warmed < WARMS * WARM_EVERY && !warming', '  if (!warming && paper !== null && (globalThis as any).STEADY) (globalThis as any).STEADY(paper, { CE, M, camK, cx, cy, r, D, lift: PAPER_TALL * RELIEF * RELIEF_NEAR, starIn, nightPal, starPal, STARS, veil, hazeAt, air, airBin, farHaze, skyline, hazeK: eight ? 1.3 * hazeK * HAZE_EIGHT : 1.3 * hazeK, hazeFrom: eight ? HAZE_FROM_EIGHT : HAZE_FROM, thick, duskK, dusk, DUSK_HALF, NIGHT_TO, NIGHT_SPAN, blend, AIR_LOW, AIR_BINS, READ_APART, finest });\n  if (warmed < WARMS * WARM_EVERY && !warming'],
  [P, "import { changesAt, hueOf } from './hue';", "import { changesAt, hueOf, shareAt } from './hue';"],
  [P, 'let xBottom = new Int32Array(0);', 'let xBottom = new Int32Array(0);\nexport const OPEN = { inkOf, INK, FAMILY, LIKE, WATER, TINTS, PARTS, BEDS_FROM, bedAt, cool, tintOf, HUE, hueOf, shareAt, fallOf, shadeBy, castAt, sheetOf, reliefOf, risesOf, deepOf: (h: number) => deepOf(h), LAKE, LAKE_TINT: 5, FACES_OF: (f: number) => f };'],
];
const T = 17, STEPS = 16, N = 65, SIDE = 64, LIFT = 8, BIOMES_OF = (O) => O.BEDS_FROM / O.TINTS / O.PARTS / 2;
const FACES = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0]];
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** What a tile's smooth ground says besides: each place's kind of land and of water (its nearest's where it has none), how high its water lies, how far it is from another kind (places). Once a sheet. */
const EXTRA = new WeakMap();
function extraOf(O, s) {
  let e = EXTRA.get(s);
  if (e) return e;
  const land = new Uint8Array(N * N).fill(255), water = new Uint8Array(N * N).fill(255), high = new Float32Array(N * N), clear = new Float32Array(N * N).fill(24);
  for (let k = 0; k < N * N; k += 1) if (O.WATER[s.kind[k]] === 1) { water[k] = s.kind[k]; high[k] = s.height[k]; } else land[k] = s.kind[k];
  // (A lake's margin takes the level of the lake's middle: its smooth ground climbs to the shore there.)
  const depth = new Float32Array(N * N).fill(-1);
  for (let k = 0; k < N * N; k += 1) if (water[k] !== 255) depth[k] = s.pool[k];
  for (let way = 0; way < 2; way += 1) {
    for (let q = 0; q < N * N; q += 1) {
      const k = way === 0 ? q : N * N - 1 - q;
      const x = k % N, y = (k / N) | 0, d = way === 0 ? -1 : 1;
      const near = [x + d >= 0 && x + d < N ? k + d : -1, y + d >= 0 && y + d < N ? k + d * N : -1];
      for (const o of near) {
        if (o < 0) continue;
        if (land[k] === 255) land[k] = land[o];
        if (water[k] === 255 && water[o] !== 255) { water[k] = water[o]; high[k] = high[o]; depth[k] = depth[o]; }
        else if (water[o] !== 255 && depth[o] > depth[k] + 8 && depth[k] < 250) { high[k] = high[o]; depth[k] = depth[o] - 8; }
        clear[k] = Math.min(clear[k], (s.kind[o] !== s.kind[k] ? 0.5 : clear[o] + 1));
      }
    }
  }
  e = { land, water, high, clear };
  EXTRA.set(s, e);
  return e;
}

let V = null, C = null, O = null;
const map = () => ({ level: -1, h: 0, wet: 0, ga: 0, gb: 0, gl: 0, gr: 0, land: 255, water: 255, high: 0, cast: -1, step: 0, broad: 0, aspect: 0, lean: 0, pool: 0 });
let CUR = [];
function tileAt(face, a, b, level) {
  let t = CUR[level];
  if (t !== undefined && t.face === face && a >= t.a0 && a <= t.a0 + t.side && b >= t.b0 && b <= t.b0 + t.side) return t;
  t = C.finest(V.wt, face, a, b, level, V.frame);
  CUR[level] = t;
  return t;
}
function ask(r, t, a, b, lit) {
  const s = O.sheetOf(V.wt, t, O.FAMILY, V.frame, V.clock), e = extraOf(O, s);
  const u = clamp(((a - t.a0) / t.side) * SIDE, 0, SIDE), w = clamp(((b - t.b0) / t.side) * SIDE, 0, SIDE);
  const i = u >= SIDE ? SIDE - 1 : u | 0, j = w >= SIDE ? SIDE - 1 : w | 0, x = u - i, y = w - j, k = j * N + i;
  const H = s.height, F = s.pool;
  const w00 = (1 - x) * (1 - y), w10 = x * (1 - y), w01 = (1 - x) * y, w11 = x * y;
  const h00 = H[k], h10 = H[k + 1], h01 = H[k + N], h11 = H[k + N + 1];
  r.h = h00 * w00 + h10 * w10 + h01 * w01 + h11 * w11;
  r.wet = (F[k] * w00 + F[k + 1] * w10 + F[k + N] * w01 + F[k + N + 1] * w11) / 255;
  const per = SIDE / t.side;
  r.steepWet = (Math.hypot((F[k + 1] - F[k]) * (1 - y) + (F[k + N + 1] - F[k + N]) * y, (F[k + N] - F[k]) * (1 - x) + (F[k + N + 1] - F[k + 1]) * x) / 255) * per;
  r.ga = ((h10 - h00) * (1 - y) + (h11 - h01) * y) * per;
  r.gb = ((h01 - h00) * (1 - x) + (h11 - h10) * x) * per;
  // (Its kinds: that with most of the four places round it.)
  const vote = (K) => { const p = K[k], q = K[k + 1], m = K[k + N], n = K[k + N + 1]; if (p === q && p === m && p === n) return p; const sp = w00 + (q === p ? w10 : 0) + (m === p ? w01 : 0) + (n === p ? w11 : 0), sq = w10 + (p === q ? w00 : 0) + (m === q ? w01 : 0) + (n === q ? w11 : 0), sm = w01 + (p === m ? w00 : 0) + (q === m ? w10 : 0) + (n === m ? w11 : 0); return sp >= sq && sp >= sm && sp >= w11 ? p : sq >= sm && sq >= w11 ? q : sm >= w11 ? m : n; };
  r.land = vote(e.land);
  r.water = vote(e.water);
  r.high = e.high[k] * w00 + e.high[k + 1] * w10 + e.high[k + N] * w01 + e.high[k + N + 1] * w11;
  r.cast = lit ? O.castAt(t, a, b, 1, V.clock) : -1;
}
/** The broad way the land slopes (heights a radian, x y z) and how steep, off a tile's own samples. */
const SL = new Float64Array(4);
function slopeIn(t, a, b, part) {
  const u = clamp(((a - t.a0) / t.side) * STEPS, 0, STEPS), w = clamp(((b - t.b0) / t.side) * STEPS, 0, STEPS);
  const i = u >= STEPS ? STEPS - 1 : u | 0, j = w >= STEPS ? STEPS - 1 : w | 0, x = u - i, y = w - j, k = j * T + i;
  const S = t.slope, Q = t.rise ?? O.risesOf(t);
  const w00 = (1 - x) * (1 - y) * part, w10 = x * (1 - y) * part, w01 = (1 - x) * y * part, w11 = x * y * part;
  for (let n = 0; n < 3; n += 1) SL[n] += S[k * 3 + n] * w00 + S[k * 3 + 3 + n] * w10 + S[(k + T) * 3 + n] * w01 + S[(k + T) * 3 + 3 + n] * w11;
  SL[3] += Q[k] * w00 + Q[k + 1] * w10 + Q[k + T] * w01 + Q[k + T + 1] * w11;
}
const up = (t, n) => { let q = t; for (let c = 0; c < n && q.parent !== null; c += 1) q = q.parent; return q; };

/** The dials, to try others by name: `SET=flat:0.4,cap:1`. (rows: a sheet's; flat, cap: how much broader land is read where it is seen flat; faint: a line weaker than this is none; ink: in how many even steps a line's strength goes.) */
const SET = { rows: 10, flat: 0.4, cap: 1.2, fadeFrom: 0.1, fade: 0.8, fine: -1.3, glide: 2, faint: 0.3, ink: 2, crowd: 4 };
for (const p of (process.env.SET ?? '').split(',').filter(Boolean)) { const [k, x] = p.split(':'); SET[k] = Number(x); }
/** A line's strength in even steps: few inks, and none too faint to be a line. */
const strong = (x) => (x < SET.faint ? 0 : Math.min(1, Math.ceil(x * SET.ink) / SET.ink));
/** One place of the walk: where it is, how it is seen, and the maps asked there so far (of at most two scales). */
const spot = () => ({ tau: 0, x: 0, y: 0, z: 0, wide: 1, long: 1, mu: 1, tall: 0, part: 0, face: 0, a: 0, b: 0, la: 0, lb: 0, ra: 0, rb: 0, n: 0, m: 0, free: 0, own: [map(), map()] });
let A = spot(), B = spot();
let relief = 1;
const FLOOR = 0.04;
const DROP = 0.02;
function lookAt(p, x, y, z, Cx, Cy, Cz, nx, ny, nz) {
  const v = V, c = C;
  p.x = x; p.y = y; p.z = z;
  const ex = x - Cx, ey = y - Cy, ez = z - Cz;
  const dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
  const facing = -(ex * x + ey * y + ez * z) / dist;
  const wide = dist / v.focal, long = wide / Math.max(0.04, facing);
  p.wide = wide; p.long = long;
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  const face = (p.face = ax >= ay && ax >= az ? (x >= 0 ? 0 : 1) : ay >= az ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5);
  const f = FACES[face];
  const qn = x * f[0] + y * f[1] + z * f[2];
  const a = (p.a = (x * f[3] + y * f[4] + z * f[5]) / qn), b = (p.b = (x * f[6] + y * f[7] + z * f[8]) / qn);
  // WHICH MAP: by how far off and how flat the land is seen, and nothing else. Whole for the most of a doubling, then fading into the next.
  const fine = Math.log2((2 / STEPS) / (Math.sqrt(1 + a * a + b * b) * c.READ_APART * (wide / Math.sqrt(Math.max(0.12, facing))))) + SET.fine - clamp(SET.flat * (Math.log2(long / wide) - 1.2), 0, SET.cap);
  const l = clamp(fine, 0, 13);
  p.n = Math.floor(l);
  p.m = smooth((l - p.n - SET.fadeFrom) / SET.fade);
  // (The finer map asked for before it is wanted; one just come is let in over half a second, whoever is late.)
  if (l - p.n > SET.fadeFrom - 0.25 && p.n < 13) { const t = tileAt(face, a, b, p.n + 1); p.m = t.level < p.n + 1 ? 0 : t.born > -1e9 ? Math.min(p.m, Math.max(0, (v.clock - t.born) / 0.5)) : p.m; }
  p.mu = x * v.Px + y * v.Py + z * v.Pz;
  p.tall = (c.lift / wide) * Math.sqrt(Math.max(0, 1 - Math.min(1, facing * facing)));
  const en = nx * f[0] + ny * f[1] + nz * f[2];
  p.la = (nx * f[3] + ny * f[4] + nz * f[5] - a * en) / qn; p.lb = (nx * f[6] + ny * f[7] + nz * f[8] - b * en) / qn;
  let rx = y * nz - z * ny, ry = z * nx - x * nz, rz = x * ny - y * nx;
  const rl = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz);
  rx *= rl; ry *= rl; rz *= rl;
  const rn = rx * f[0] + ry * f[1] + rz * f[2];
  p.ra = (rx * f[3] + ry * f[4] + rz * f[5] - a * rn) / qn; p.rb = (rx * f[6] + ry * f[7] + rz * f[8] - b * rn) / qn;
  p.own[0].level = p.own[1].level = -1;
  // (The haze: of the air, not of the land; cell by cell.)
  let part = 0;
  if (c.thick > 0) {
    const kb = clamp(((p.mu - c.AIR_LOW) / (1 - c.AIR_LOW)) * (c.AIR_BINS - 1), 0, c.AIR_BINS - 1.001), ki = kb | 0;
    const light = c.air.light[ki] + (c.air.light[ki + 1] - c.air.light[ki]) * (kb - ki);
    const zz = c.hazeK / (Math.max(0, facing) + 0.06);
    part = Math.min(0.6, (zz / (1 + zz)) * light);
    if (c.farHaze > 0) { const way = (dist / c.skyline - c.hazeFrom) / (1 - c.hazeFrom); part = Math.max(part, way <= 0 ? 0 : way >= 1 ? c.farHaze : way * c.farHaze); }
  }
  p.part = part;
}
/** The map of scale n at a place. */
function mapAt(p, n) {
  let r = p.own[0];
  if (r.level === n) return r;
  if (r.level >= 0) { r = p.own[1]; if (r.level === n) return r; }
  const v = V, { a, b, x, y, z, mu } = p;
  const t = tileAt(p.face, a, b, n);
  ask(r, t, a, b, mu > 0);
  r.level = n;
  if (r.land === 255) r.land = 3;
  if (r.water === 255) r.water = 1;
  r.gl = r.ga * p.la + r.gb * p.lb;
  r.gr = r.ga * p.ra + r.gb * p.rb;
  SL.fill(0);
  slopeIn(up(t, 2), a, b, 1);
  r.broad = SL[3];
  const out = 1 / Math.sqrt(Math.max(4e-4, 1 - mu * mu));
  const to = (SL[0] * (v.Px - mu * x) + SL[1] * (v.Py - mu * y) + SL[2] * (v.Pz - mu * z)) * out;
  r.lean = to / O.fallOf(mu);
  r.aspect = -to / Math.max(1e-6, Math.sqrt(SL[0] * SL[0] + SL[1] * SL[1] + SL[2] * SL[2]));
  // ITS STEP: what a sheet and its wall need at the scale this map is made for, seen aslant (its own cell, not the camera's).
  const cell = (2 / 2 ** n / STEPS) / Math.sqrt(1 + a * a + b * b) / (2 ** (0.15 - SET.fine) * C.READ_APART), s = SET.rows / (1 / Math.max(1e-9, r.broad * cell * 1.6) + (C.lift / cell) * 0.8), fl = FLOOR * relief;
  r.cell = cell;
  r.step = Math.min(-2.01, 0.5 * Math.log2(fl * fl + s * s));
  r.pool = 0;
  if (r.wet > 0.4 && r.h > 0.005) { const w2 = up(t, 2), s2 = O.sheetOf(v.wt, w2, O.FAMILY, v.frame, v.clock); const u = clamp(((a - w2.a0) / w2.side) * SIDE, 0, SIDE - 0.001), w = clamp(((b - w2.b0) / w2.side) * SIDE, 0, SIDE - 0.001), kk = (w | 0) * N + (u | 0), fx = u % 1, fy = w % 1; r.pool = ((s2.pool[kk] * (1 - fx) + s2.pool[kk + 1] * fx) * (1 - fy) + (s2.pool[kk + N] * (1 - fx) + s2.pool[kk + N + 1] * fx) * fy) / 255; }
  return r;
}
/** Where on a map's ladder of sheets a place stands, going from one spot to the next. */
const side1 = () => ({ a: null, b: null, thin: 1, r: 0, id: 0, wet: false, by: 0 });
const ON = [side1(), side1()];
const TWIN = [map(), map(), map(), map()];
/**
 * TWO MAPS OF ONE PLACE. Where their edges lie within a couple of cells of each other they are one edge, and it glides that little way as the one gives way to the other; where they lie farther apart
 * they are two, each stays where it is, and the one fades out as the other fades in. (By the maps' own cell and slope: nothing of the camera.)
 */
function twins(p, n, m, at) {
  const lo = Object.assign(TWIN[at], mapAt(p, n)), hi = Object.assign(TWIN[at + 1], mapAt(p, n + 1));
  const slope = Math.max(Math.hypot(lo.gl, lo.gr), Math.hypot(hi.gl, hi.gr)) * hi.cell + 1e-9, dh = hi.h - lo.h;
  const one = 1 - smooth((Math.abs(dh) / slope - SET.glide) / SET.glide);
  lo.h += dh * m * one; hi.h -= dh * (1 - m) * one;
  const dw = hi.wet - lo.wet, wetOne = 1 - smooth((Math.abs(dw) / (Math.max(lo.steepWet, hi.steepWet) * hi.cell + 1e-6) - SET.glide) / SET.glide);
  lo.wet += dw * m * wetOne; hi.wet -= dw * (1 - m) * wetOne;
}

/** A sheet by its number (of the thinner step): how high it lies; `r`: how far the sheets between have risen. */
const zOf = (n, thin, r) => ((n & 1) === 0 ? n * thin : (n - 1 + r) * thin) - LIFT;
const riseOf = (step, whole) => smooth((0.9 - (step - whole)) / 0.8);

let IMG = null, PP = null, W = 0, H = 0, X = 0, GIX = 0, GIF = 0;
/** The light on a wall or a line, by how squarely it faces the sun: five even tones, from its dark ink over the sheet's own to its lit one. */
function lightOn(sheet, lit, dark, aspect, by) {
  const q = Math.round(clamp(aspect * 1.7, -1, 1) * 2) / 2;
  return q >= 0 ? C.blend(sheet, lit, q * by) : C.blend(sheet, dark, -q * by);
}
const ink = (at) => { const c = O.INK[at]; return (c !== 0 ? c : O.inkOf(V, at)) >>> 0; };
const kindOf = (kind, h, mu) => { const O1 = O; const b = BIOMES_OF(O1); const own = O1.WATER[kind] === 0 && kind < b && (O1.HUE.by ? h + LIFT < O1.HUE.at === O1.HUE.below : O1.shareAt(O1.hueOf(V.world), h, mu) > 0.5); return O1.LIKE[own ? kind + b : kind]; };
/** The cell's last colours: shade, night, dusk, haze. */
function put(row, c, shaded, tone, kind, mu, part, q, z) {
  if (row < 0 || row >= H) return;
  const cc = C;
  if (shaded > 0) c = O.cool(c, shaded * O.shadeBy(mu));
  if (mu < V.lowFrom) {
    if (mu < cc.NIGHT_TO + cc.NIGHT_SPAN) {
      const star = tone + 0.45;
      // (The night's own ink comes in with the starlight, not all at once.)
      const night = cc.starIn > 0 ? cc.blend(cc.nightPal[kind], cc.starPal[kind * cc.STARS + (star >= cc.STARS - 1 ? cc.STARS - 1 : star | 0)], cc.starIn) : cc.nightPal[kind];
      c = cc.blend(night, c, (mu - cc.NIGHT_TO) / cc.NIGHT_SPAN);
    }
    if (cc.thick > 0 && mu > -cc.DUSK_HALF) c = cc.blend(c, cc.dusk, 0.32 * (1 - Math.abs(mu) / cc.DUSK_HALF) * cc.duskK);
  }
  if (part > 0.004) c = cc.veil(c, cc.blend(cc.hazeAt(GIX, mu, Math.max(0.04, part)), cc.hazeAt(GIX + 1, mu, Math.max(0.04, part)), GIF), part);
  const i = row * W + X;
  IMG[i] = c;
  const o = i * 3, k = 1 + z * cc.lift;
  PP[o] = q.x * k; PP[o + 1] = q.y * k; PP[o + 2] = q.z * k;
}

const EV = [];
const M3 = { x: 0, y: 0, z: 0 };
function column(x) {
  const c = C, v = V, M = c.M, CE = c.CE;
  X = x;
  const turn = (o) => [M[0] * CE[o] + M[1] * CE[o + 1] + M[2] * CE[o + 2], M[3] * CE[o] + M[4] * CE[o + 1] + M[5] * CE[o + 2], M[6] * CE[o] + M[7] * CE[o + 1] + M[8] * CE[o + 2]];
  const [Cx, Cy, Cz] = turn(0), Ri = turn(3), D = turn(6), F = turn(9);
  const u = (x + 0.5 - c.cx) / c.r, k = c.camK;
  const g = (x - v.x0) / v.SN; GIX = Math.min(v.GW - 2, g | 0); GIF = g - GIX;
  const ax = F[0] + u * k * Ri[0], ay = F[1] + u * k * Ri[1], az = F[2] + u * k * Ri[2];
  const alen = Math.sqrt(ax * ax + ay * ay + az * az);
  const e = [ax / alen, ay / alen, az / alen];
  const nx = e[1] * D[2] - e[2] * D[1], ny = e[2] * D[0] - e[0] * D[2], nz = e[0] * D[1] - e[1] * D[0];
  const s = nx * Cx + ny * Cy + nz * Cz;
  if (s * s >= 1 - 1e-9) return;
  const rho = Math.sqrt(1 - s * s), m = Math.sqrt(Cx * Cx + Cy * Cy + Cz * Cz - s * s);
  const I = [(Cx - s * nx) / m, (Cy - s * ny) / m, (Cz - s * nz) / m];
  const J = [ny * I[2] - nz * I[1], nz * I[0] - nx * I[2], nx * I[1] - ny * I[0]];
  const ka = (alen / k) * c.r, y0 = c.cy - 0.5;
  /** The row a place of the circle is seen in, z (heights) over the sea. */
  const at = (tau, z, sg) => { const cc = Math.cos(tau) * rho, ss = Math.sin(tau) * rho * sg, up1 = 1 + z * c.lift; const px = up1 * (s * nx + cc * I[0] + ss * J[0]) - Cx, py = up1 * (s * ny + cc * I[1] + ss * J[1]) - Cy, pz = up1 * (s * nz + cc * I[2] + ss * J[2]) - Cz; const a = px * e[0] + py * e[1] + pz * e[2], b = px * D[0] + py * D[1] + pz * D[2]; return a > 1e-9 ? (b / a) * ka + y0 : b > 0 ? 1e9 : -1e9; };
  const thT = Math.acos(Math.min(1, rho / m));
  const most = 1.35 * c.lift, end = Math.min(Math.PI, thT + Math.acos(rho / Math.sqrt((1 + most) ** 2 - s * s)));
  const place = (p, tau, sg) => { const cc = Math.cos(tau) * rho, ss = Math.sin(tau) * rho * sg; p.tau = tau; lookAt(p, s * nx + cc * I[0] + ss * J[0], s * ny + cc * I[1] + ss * J[1], s * nz + cc * I[2] + ss * J[2], Cx, Cy, Cz, nx, ny, nz); };
  const nadir = at(0, 0, 1);
  for (let side = 0; side < 2; side += 1) {
    const sg = side === 0 ? 1 : -1;
    // Which way on the screen is far: up (-1) or down (1).
    const far = at(1e-4 * (m - rho), 0, sg) < nadir ? -1 : 1;
    if (nadir > 1e8 && far > 0) continue;
    if (far < 0 ? nadir < -30 : nadir > H + 30) continue;
    let tau = 0;
    const edge = far < 0 ? H + 2 : -3;
    if (far < 0 ? nadir > edge : nadir < edge) {
      // (From the screen's edge on, where the tallest land would come into it.)
      let lo = 0, hi = thT;
      for (let n = 0; n < 22; n += 1) { const mid = (lo + hi) / 2; const yy = at(mid, 1.35, sg); if (far < 0 ? yy > edge : yy < edge) lo = mid; else hi = mid; }
      tau = lo;
      if (at(thT, 1.35, sg) > edge && far < 0) continue;
    }
    place(A, tau, sg);
    let row = far < 0 ? Math.min(H - 1, Math.floor(at(tau, -0.1, sg))) : Math.max(0, Math.ceil(at(tau, -0.1, sg)));
    if (nadir > -1 && nadir < H + 1 && tau === 0) row = far < 0 ? Math.floor(nadir) : Math.floor(nadir) + 1;
    let yb = far < 0 ? 1e9 : -1e9;
    /** Fill the rows up to y with what `give` says of each; how far each lies between the last height and y. */
    const reach = (y, give) => {
      const from = yb;
      if (far < 0) {
        if (y >= yb) return;
        while (row >= 0 && row >= y) { if (row < H) give(row, clamp((from > 1e8 ? 1 : (from - row) / Math.max(1e-6, from - y)), 0, 1)); row -= 1; }
      } else {
        if (y <= yb) return;
        while (row < H && row <= y) { if (row >= 0) give(row, clamp((from < -1e8 ? 1 : (row - from) / Math.max(1e-6, y - from)), 0, 1)); row += 1; }
      }
      yb = y;
    };
    for (let guard = 0; guard < 3000; guard += 1) {
      if (tau >= end || (far < 0 ? row < 0 : row >= H)) break;
      const spacing = (2 / STEPS / 2 ** (A.n + 1)) * 0.3;
      let next = tau + Math.max(1e-7, Math.min(A.long * 0.9, spacing)) / rho;
      if (tau < thT && next > thT) next = thT;
      if (next > end) next = end;
      place(B, next, sg);
      const m = B.m, many = m > 0 && m < 1 ? 2 : 1;
      EV.length = 0;
      if (many === 2) { twins(A, B.n, m, 0); twins(B, B.n, m, 2); }
      for (let w = 0; w < many; w += 1) {
        const o = ON[w], level = many === 2 ? B.n + w : m >= 1 ? B.n + 1 : B.n;
        o.a = many === 2 ? TWIN[w] : mapAt(A, level); o.b = many === 2 ? TWIN[2 + w] : mapAt(B, level);
        o.by = many === 1 ? 1 : w === 1 ? m : 1 - m;
        const whole = Math.floor(o.b.step);
        o.thin = 2 ** whole; o.r = riseOf(o.b.step, whole);
        const ha = o.a.h + LIFT, hb = o.b.h + LIFT, n0 = Math.floor(ha / o.thin), n1 = Math.floor(hb / o.thin);
        if (n1 > n0) for (let q = n0 + 1; q <= n1 && EV.length < 40; q += 1) EV.push([(q * o.thin - ha) / (hb - ha), 0, q, w]);
        else if (n1 < n0) for (let q = n0; q > n1 && EV.length < 40; q -= 1) EV.push([(q * o.thin - ha) / (hb - ha), 0, q - 1, w]);
        o.id = n0;
        o.wet = o.a.wet >= 0.5;
        const wb = o.b.wet >= 0.5;
        if (wb !== o.wet) EV.push([clamp((0.5 - o.a.wet) / (o.b.wet - o.a.wet || 1), 0, 1), 1, wb, w]);
      }
      if (EV.length > 1) EV.sort((p, q) => p[0] - q[0]);
      EV.push([1, 2, 0, 0]);
      let from = 0;
      const zOn = (o, t) => (o.wet ? (o.a.h + (o.b.h - o.a.h) * t < 0.005 ? 0 : Math.max(0, o.a.high + (o.b.high - o.a.high) * t)) - DROP : Math.max(0, zOf(o.id, o.thin, o.r)));
      const zAt = (t) => (many === 1 ? zOn(ON[0], t) : zOn(ON[0], t) * ON[0].by + zOn(ON[1], t) * ON[1].by);
      /** A cell of a sheet, by one map: its ink, its shade. */
      const tread = (o, f, mu, wide, long, tall) => {
        const L = (key) => o.a[key] + (o.b[key] - o.a[key]) * f, h = L('h');
        let c1, kind, shaded = 0, tone = 1;
        if (o.wet) {
          kind = f < 0.5 ? o.a.water : o.b.water;
          const pool = L('pool');
          const base = (O.LIKE[kind] * O.TINTS + (h < 0.005 ? O.deepOf(h + LIFT) : pool < 0.72 ? 0 : pool < 0.95 ? O.LAKE_TINT : O.LAKE_TINT + 1)) * O.PARTS;
          c1 = ink(base);
          // (The coast's line, where no bank stands to show it: two cells, by the shore's own place.)
          const line = strong(1 - smooth((DROP * 2 * tall - 0.8) / 1.5));
          const dw = Math.abs(o.b.wet - o.a.wet) / Math.max(1e-12, next - tau), edge1 = Math.max(1e-9, Math.sqrt((dw * long) ** 2 + (0.35 * dw * wide) ** 2));
          if (line > 0 && L('wet') - 0.5 < 2 * edge1) c1 = c.blend(c1, ink(base + 2), line);
          const over = L('cast') - Math.max(0, h);
          shaded = over > 0 ? (over < 0.004 ? 0.5 : 1) : 0;
        } else {
          kind = kindOf(f < 0.5 ? o.a.land : o.b.land, h, mu);
          const { thin, r, id } = o, even = (id & 1) === 0, low = (id >> 1) * 2 * thin;
          const g = Math.sqrt((L('gl') * wide) ** 2 + (L('gr') * long) ** 2) + 1e-12;
          const base = (kind * O.TINTS + O.tintOf(low)) * O.PARTS, sheet = ink(base);
          c1 = sheet;
          const foot = even ? low : low + thin * r, roof = even ? low + 2 * thin - thin * r : low + 2 * thin, hh = h + LIFT;
          const stands = (even ? 2 - r : r) * thin * tall;
          const line = strong((1 - smooth((stands - 1) / 1.5)) * (even ? 1 : r) * smooth((2 * thin / (1 + r) / g - SET.crowd) / 3));
          if (line > 0 && hh - id * thin < 2 * g) { const w = L('aspect'); c1 = lightOn(sheet, ink(base + 1), ink(base + 2), w, line); tone = w > 0 ? 2 : 0; }
          const lean = L('lean'), over = L('cast') + LIFT - roof;
          if (roof - hh < Math.min(1.01, Math.max(0, lean) * 1.12) * (roof - foot)) shaded = 1;
          if (over > 0) shaded = Math.max(shaded, over < 0.1 * thin ? 0.5 : 1);
        }
        return [c1, shaded, tone, kind];
      };
      for (const [t1, what, to, which] of EV) {
        const z = zAt(t1), t0 = from;
        reach(at(tau + (next - tau) * t1, z, sg), (rw, f0) => {
          const f = t0 + (t1 - t0) * f0, G1 = (key) => A[key] + (B[key] - A[key]) * f;
          const mu = G1('mu'), wide = G1('wide'), long = G1('long'), tall = G1('tall');
          M3.x = G1('x'); M3.y = G1('y'); M3.z = G1('z');
          let [c1, shaded, tone, kind] = tread(ON[0], f, mu, wide, long, tall);
          if (many === 2) {
            const [c2, s2, tone2, kind2] = tread(ON[1], f, mu, wide, long, tall);
            const dark = O.shadeBy(mu);
            c1 = c.blend(shaded > 0 ? O.cool(c1, shaded * dark) : c1, s2 > 0 ? O.cool(c2, s2 * dark) : c2, m);
            shaded = 0;
            if (m > 0.5) { tone = tone2; kind = kind2; }
          }
          put(rw, c1, shaded, tone, kind, mu, G1('part'), M3, z);
        });
        from = t1;
        if (what === 2) break;
        // THE WALL there, if the land goes up: this map's share of it.
        const o = ON[which], z0 = zAt(t1);
        if (what === 0) o.id = to; else o.wet = to;
        const z1 = zAt(t1);
        if (z1 > z0 + 1e-6) {
          const L = (key) => o.a[key] + (o.b[key] - o.a[key]) * t1, G1 = (key) => A[key] + (B[key] - A[key]) * t1;
          M3.x = G1('x'); M3.y = G1('y'); M3.z = G1('z');
          const mu = G1('mu'), tall = G1('tall'), rows = (z1 - z0) * tall, w = L('aspect'), cast = L('cast'), broad = L('broad');
          const kind = kindOf(t1 < 0.5 ? o.a.land : o.b.land, L('h'), mu);
          const base = (kind * O.TINTS + O.tintOf((o.id >> 1) * 2 * o.thin)) * O.PARTS;
          const sheet = ink(base), plain = lightOn(sheet, ink(base + 1), ink(base + 2), w === 0 ? -0.01 : w, 1);
          const shown = smooth((rows - 1) / 1.5);
          const cut = smooth((broad - 7) / 6), told = smooth(((1 / 16) * tall - 1.2) / 1.5);
          const yTop = at(tau + (next - tau) * t1, z1, sg), y00 = at(tau + (next - tau) * t1, z0, sg);
          reach(yTop, (rw) => {
            const zz = clamp(z0 + (z1 - z0) * ((y00 - rw) / Math.max(1e-6, y00 - yTop)), Math.min(z0, z1), z1);
            let c1 = plain;
            if (cut > 0) {
              // ITS BEDS lie at their own heights in the land, whichever sheet's wall they are seen in.
              const b0 = O.bedAt(Math.floor(zz * 16) / 16 + LIFT) * O.TINTS * O.PARTS;
              let bed = lightOn(ink(b0), ink(b0 + 1), ink(b0 + 2), w, 1);
              if (told < 1) { let R1 = 0, G2 = 0, B1 = 0; for (let n = 0; n < 7; n += 1) { const bn = O.bedAt(LIFT + n / 16) * O.TINTS * O.PARTS; const q = lightOn(ink(bn), ink(bn + 1), ink(bn + 2), w, 1); R1 += q & 255; G2 += (q >>> 8) & 255; B1 += (q >>> 16) & 255; } bed = c.blend((0xff000000 | (((B1 / 7) | 0) << 16) | (((G2 / 7) | 0) << 8) | ((R1 / 7) | 0)) >>> 0, bed, told); }
              c1 = c.blend(plain, bed, cut);
            }
            c1 = c.blend(sheet, c1, shown);
            put(rw, c1, cast > zz ? 1 : 0, w > 0 ? 2 : 0, kind, mu, G1('part'), M3, zz);
          });
        }
      }
      tau = next;
      const swap = A; A = B; B = swap;
    }
  }
}
const FRAME = { P: null, ms: 0 };
function draw(v, c) {
  V = v; C = c;
  O = draw.PAPERS.OPEN;
  W = v.width; H = v.height; IMG = v.pixels;
  FRAME.P = PP = new Float32Array(W * H * 3).fill(NaN);
  CUR = [];
  relief = O.reliefOf(v.world);
  O.LAKE.by = 1;
  const from = performance.now();
  for (let x = v.x0; x <= v.x1; x += 1) column(x);
  FRAME.ms = performance.now() - from;
}
module.exports = { plants, draw, FRAME };
