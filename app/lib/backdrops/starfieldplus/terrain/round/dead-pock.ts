/**
 * LAND WITHOUT WATER: SMALL CRATERS, from where past.ts leaves off (some 40 m of radius) down to a hand's breadth, and the blocks the young ones threw out. They lie in the square itself, heights and all, so its shade knows them.
 *
 * The same law of sizes goes on: a lattice in space, each layer 1.9 times finer, so 3.6 times as many. Within a layer they fall by the law too, from 0.33 of a cell to a 1.9th of it. Each crater is found once for a square and laid
 * on the samples it covers. A layer comes in with the level whose samples can show it, by a share told by its size and the level alone; a finer square lies on its parent's heights (`finer.ts`), so it adds only what the parent hadn't.
 * So nothing hangs on who made a square, or when. Only `+ - * /`, `floor` and `sqrt`.
 */
import { hash32, makeNoise, snoise, type Noise } from '../noise';
import { stonesIn, type Stones } from './dead-stones';
import { CORE, EDGE, FACES, RADIUS, SIDE, facePoint, type Three } from './squares';

/** What of a dead world goes along with its squares: its craters' seed, and how many of the lattice's places are taken (past.ts `small`). */
export type Bare = { seed: number; small: number; /** How many blocks lie where (`dead-stones.ts`); none told: as on open dust. */ stones?: Stones };

const STEP = 1.9;
/** The coarsest layer here: past.ts's lattice begins at 6.6 and has 14 layers; this is the fifteenth (radius 40 to 21 m). */
const FIRST = 14, LAST = 26;
const PER = Float64Array.from({ length: LAST + 1 }, (_, n) => { let s = 6.6; for (let k = 0; k < n; k += 1) s *= STEP; return s; });
/** How rough dust is between two samples, against living soil. */
export const CALM = 0.07;
/** CLUMPS AND GAPS, AND HALF OF IT CALM: true chance is uneven, and what fell in one place threw more about there. Fields of these widths (metres) say how much of the small things lies where: from nearly nothing to half as much again. */
const FIELDS = [900, 130] as const;
/** Of soft hollows there are so many times more places taken than past.ts takes: ground so old is full of them, one in the other. */
const SOFTER = 1.7;
/** How much of a crater of this radius samples so wide can show: nothing under 1.6 of them, all of it from 3.2 on. */
const shows = (r: number, step: number): number => { const t = r / step / 1.6 - 1; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };

/** ...and of a block, whose faces want more of them: from 2.2 to 4. */
const bears = (r: number, step: number): number => { const t = (r / step - 2.2) / 1.8; return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); };

/** Blocks that lie about: the widest cell of their own lattice (metres; a block is a tenth to a fifth of it), and how many sizes. */
const HOUSE = 26, STREWN = 9;
/**
 * How many of its places each size takes: as many as are over D fall by D^-3.4 (counted round a young crater of the Moon, Linne, for blocks over 4.4 m: -3.42 near its rim, -3.81 farther out: Pajola et al. 2018, arXiv 1812.00590); fewer of
 * the small ones than that on old ground, where they have been ground to dust. A lattice alone gives D^-2, so each finer size takes 2.5 times the share, up to a half. As large as a house: one to some 0.15 square km
 * on open dust, and up to a hundred times as many where something threw or rolled them (`dead-stones.ts`), never more than `FULL` of the places.
 */
const LIE = [0.0045, 0.0113, 0.028, 0.07, 0.176, 0.36, 0.5, 0.5, 0.5], FULL = 0.6;
/** No face of a block rises more than so much to one along. */
const STEEP = 2.2;
/** Eight ways round, evenly. */
const EIGHT = [[1, 0], [0.70710678, 0.70710678], [0, 1], [-0.70710678, 0.70710678], [-1, 0], [-0.70710678, -0.70710678], [0, -1], [0.70710678, -0.70710678]] as const;

/** DUST THAT SWELLS AND SINKS: waves of these lengths (metres), each so much of its length high; seen from so many samples to a wave on, and wholly there at so many. */
const SWELLS = [1500, 660, 290, 128, 56] as const, HIGH = 0.0105, WAVE = [3, 6] as const;
let known: { seed: number; noise: Noise } | null = null;
/** A cubic through four, at quarters. */
const W4 = [0, 0.25, 0.5, 0.75].map((q) => [((-q + 2) * q - 1) * q * 0.5, ((3 * q - 5) * q * q + 2) * 0.5, ((-3 * q + 4) * q + 1) * q * 0.5, (q - 1) * q * q * 0.5]);
/** ...laid on a square's heights (metres) from 100 m a sample down to the last level that is no child of another. What is wide against a sample is asked for at every fourth and laid between; the places are the face's own, so two neighbours come to the same. */
export function swell(h: Float32Array, bare: Bare, l: number, f: number, i: number, j: number): void {
  const side = 2 / 4 ** l, wide = side / CORE, metres = wide * RADIUS, a0 = -1 + i * side - EDGE * wide, b0 = -1 + j * side - EDGE * wide, P: Three = [0, 0, 0]; if (SWELLS[0] / metres <= WAVE[0]) return;
  if (known === null || known.seed !== bare.seed) known = { seed: bare.seed, noise: makeNoise(hash32(bare.seed, 0x5e11)) };
  const { noise } = known, M = SIDE / 4 + 3, node = new Float64Array(M * M), row = new Float64Array(M * SIDE), ask = (x: number, y: number, o: number): number => { facePoint(f, a0 + x * wide, b0 + y * wide, P); const k = RADIUS / SWELLS[o] / 0.6; return snoise(noise, P[0] * k + o * 9.1, P[1] * k - o * 4.7, P[2] * k + o * 2.3); };
  const parts = SWELLS.map((s) => { const q = Math.min(1, Math.max(0, (s / metres - WAVE[0]) / (WAVE[1] - WAVE[0]))); return s * HIGH * q * q * (3 - 2 * q); });
  // (Wide ones together on one lattice.)
  node.fill(0); let any = false; SWELLS.forEach((s, o) => { if (parts[o] <= 0 || s / metres < 12) return; any = true; for (let r = 0, k = 0; r < M; r += 1) for (let c = 0; c < M; c += 1, k += 1) node[k] += parts[o] * ask((c - 1) * 4, (r - 1) * 4, o); });
  if (any) {
    for (let r = 0; r < M; r += 1) for (let c = 0; c < SIDE; c += 1) { const q = c >> 2, w = W4[c & 3], k = r * M + q; row[r * SIDE + c] = w[0] * node[k] + w[1] * node[k + 1] + w[2] * node[k + 2] + w[3] * node[k + 3]; }
    for (let r = 0, k = 0; r < SIDE; r += 1) { const o = (r >> 2) * SIDE, w = W4[r & 3]; for (let c = 0; c < SIDE; c += 1, k += 1) h[k] += w[0] * row[o + c] + w[1] * row[o + SIDE + c] + w[2] * row[o + 2 * SIDE + c] + w[3] * row[o + 3 * SIDE + c]; }
  }
  SWELLS.forEach((s, o) => { if (parts[o] <= 0 || s / metres >= 12) return; for (let r = 0, k = 0; r < SIDE; r += 1) for (let c = 0; c < SIDE; c += 1, k += 1) h[k] += parts[o] * ask(c, r, o); });
}

/** A crater at `q` of its radius, in radii: how deep `d`, how high its rim `m`; `soft`: 0 a sharp bowl with a sharp rim, 1 a hollow and nothing else. */
function shape(q: number, d: number, m: number, soft: number): number {
  if (q < 1) { const bowl = (m + d) * q * q - d; if (soft <= 0) return bowl; const v = 1 - q * q; return bowl * (1 - soft) + soft * (m - (m + d) * v * v * (1 + 0.5 * q * q)); }
  const t = (q - 1) / 0.9; if (t >= 1) return 0; const v = 1 - t; return m * v * v * v;
}

/** How high blocks stand at each sample of the square in hand. */
const PILED = new Float32Array(SIDE * SIDE);
/** Lays them on a square's heights (metres): `was` is how wide the samples of the square were that these heights come from (0: they come from no square and have none yet). `rock`: called for each sample a block lies on. */
export function pock(h: Float32Array, bare: Bare, l: number, f: number, i: number, j: number, was: number, rock: ((k: number) => void) | null = null): void {
  const side = 2 / 4 ** l, wide = side / CORE, a0 = -1 + i * side - EDGE * wide, b0 = -1 + j * side - EDGE * wide, F = FACES[f], P: Three = [0, 0, 0];
  // (The face's three ways are the lattice's own, one each: which, and which way round.)
  const out = F[0] !== 0 ? 0 : F[1] !== 0 ? 1 : 2, u = F[3] !== 0 ? 0 : F[4] !== 0 ? 1 : 2, v = 3 - out - u, su = F[3 + u], sv = F[6 + v], sm = F[out];
  // How wide a sample is on the ground here (metres), along each way; the finer of them decides nothing: the level does.
  const metres = wide * RADIUS, C = [0, 0, 0];
  if (known === null || known.seed !== bare.seed) known = { seed: bare.seed, noise: makeNoise(hash32(bare.seed, 0x5e11)) }; const { noise } = known;
  /** How rough it is at a cell of the lattice (0 to 1.5). */
  const rough = (cu: number, cv: number, cm: number, s: number): number => { const x = (cu + 0.5) / s, y = (cv + 0.5) / s, z = (cm + 0.5) / s, a = RADIUS / FIELDS[0], b = RADIUS / FIELDS[1], n = 0.75 * snoise(noise, x * a + 3, y * a, z * a) + 0.55 * snoise(noise, x * b, y * b + 7, z * b), q = Math.min(1, Math.max(0, (n + 0.12) / 0.62)); return 0.03 + 1.47 * q * q * (3 - 2 * q); };
  const ends = (a: number, b: number): Three => { facePoint(f, a, b, P); return [P[0], P[1], P[2]]; };
  const A = a0 + (SIDE - 1) * wide, B = b0 + (SIDE - 1) * wide, corners = [ends(a0, b0), ends(A, b0), ends(a0, B), ends(A, B), ends((a0 + A) / 2, (b0 + B) / 2)];
  if (rock !== null) PILED.fill(0);
  for (let layer = FIRST; layer <= LAST; layer += 1) {
    const s = PER[layer], most = (0.33 / s) * RADIUS; if (shows(most, metres) <= 0) break;
    if (was > 0 && shows(most / STEP, was) >= 1) continue; // (The parent has them all.)
    const lo = [0, 0, 0], hi = [0, 0, 0]; for (const k of [u, v, out]) { lo[k] = Math.floor(Math.min(...corners.map((c) => c[k])) * s) - 1; hi[k] = Math.floor(Math.max(...corners.map((c) => c[k])) * s) + 1; }
    for (let cu = lo[u]; cu <= hi[u]; cu += 1) for (let cv = lo[v]; cv <= hi[v]; cv += 1) {
      // Where the ball runs through this column of cells (the middle's own place, and its slope there for how many cells aside).
      const x = (cu + 0.5) / s, y = (cv + 0.5) / s, left = 1 - x * x - y * y; if (left <= 0) continue;
      const z = Math.sqrt(left), lean = (Math.abs(x) + Math.abs(y)) / z, top = z * s * sm, from = Math.max(lo[out], Math.floor(top - 0.6 - lean * 0.6)), to = Math.min(hi[out], Math.floor(top + 0.6 + lean * 0.6));
      for (let cm = from; cm <= to; cm += 1) {
        C[u] = cu; C[v] = cv; C[out] = cm;
        const h1 = hash32(C[0] ^ bare.seed, C[1], C[2]); const taken = (h1 & 0xffff) / 65536 / Math.max(0.02, layer < 17 ? 0.5 + 0.5 * rough(cu, cv, cm, s) : rough(cu, cv, cm, s)); if (taken > Math.min(0.8, bare.small * SOFTER)) continue;
        const h2 = hash32(h1, 17, layer); let mx = C[0] + 0.25 + (h2 & 0xffff) / 131072, my = C[1] + 0.25 + (h2 >>> 16) / 131072, mz = C[2] + 0.25 + (h1 >>> 16) / 131072;
        const len = Math.sqrt(mx * mx + my * my + mz * mz) / s; if (len < 1 - 0.29 / s || len > 1 + 0.29 / s) continue;
        mx /= len * s; my /= len * s; mz /= len * s;
        const h3 = hash32(h2, 3, layer), r = most / (1 + 0.9 * ((h3 & 0xffff) / 65536)), much = shows(r, metres) - (was > 0 ? shows(r, was) : 0); if (much <= 0) continue;
        // OLD ONES ARE SOFT: dust falling and small hits wear a bowl down to a hollow, bit by bit: one in five is sharp, the younger half has a brow that still throws a hard shade, and only the oldest are hollows and nothing else.
        const young = ((h3 >>> 16) / 65536) * (taken > bare.small ? 0.8 : 1), sharp = young > 0.8, age = sharp ? 0 : 1 - young / 0.8, soft = sharp ? 0 : Math.min(1, 0.1 + 1.3 * age), deep = r * (sharp ? 0.42 : 0.34 * (1 - age) + 0.05), rim = r * (sharp ? 0.085 : 0.06 * (1 - age));
        // Its middle in this square's own samples.
        const M = [mx, my, mz], on = M[out] * sm; if (on <= 0) continue;
        const ax = ((M[u] * su) / on - a0) / wide, by = ((M[v] * sv) / on - b0) / wide;
        lay(ax, by, (r * 1.9) / metres, mx, my, mz, (k, d) => { h[k] += much * shape(d / r, deep, rim, soft); });
        if (sharp && rock !== null && layer <= LAST - 5) blocks(h3, r, mx, my, mz);
      }
    }
  }
  // (Where two blocks lie in one place the higher counts and not their sum, which stood up in peaks: so it's no matter either which comes first.)
  // BLOCKS THAT LIE ABOUT, from a house down to a fist: thrown from somewhere, by the same law of sizes, few of the great ones.
  if (rock !== null) for (let layer = 0; layer < STREWN; layer += 1) {
    const cell = HOUSE / PER[layer] * PER[0], s = RADIUS / cell; if (bears(cell * 0.2, metres) <= 0) break; if (was > 0 && bears(cell * 0.09, was) >= 1) continue;
    const lo = [0, 0, 0], hi = [0, 0, 0]; for (const k of [u, v, out]) { lo[k] = Math.floor(Math.min(...corners.map((c) => c[k])) * s) - 1; hi[k] = Math.floor(Math.max(...corners.map((c) => c[k])) * s) + 1; }
    for (let cu = lo[u]; cu <= hi[u]; cu += 1) for (let cv = lo[v]; cv <= hi[v]; cv += 1) {
      const x = (cu + 0.5) / s, y = (cv + 0.5) / s, left = 1 - x * x - y * y; if (left <= 0) continue; const z = Math.sqrt(left) * s * sm, lean = (Math.abs(x) + Math.abs(y)) / Math.sqrt(left);
      for (let cm = Math.max(lo[out], Math.floor(z - 0.6 - lean * 0.6)); cm <= Math.min(hi[out], Math.floor(z + 0.6 + lean * 0.6)); cm += 1) {
        C[u] = cu; C[v] = cv; C[out] = cm; const h1 = hash32(C[0] ^ bare.seed, C[1], C[2] ^ 0x51ab), chance = (h1 & 0xffff) / 65536; if (chance > FULL) continue;
        const h2 = hash32(h1, 23, layer); let mx = C[0] + 0.25 + (h2 & 0xffff) / 131072, my = C[1] + 0.25 + (h2 >>> 16) / 131072, mz = C[2] + 0.25 + (h1 >>> 16) / 131072; const len = Math.sqrt(mx * mx + my * my + mz * mz) / s; if (len < 1 - 0.29 / s || len > 1 + 0.29 / s) continue; mx /= len * s; my /= len * s; mz /= len * s;
        const many = stonesIn(bare.stones, mx, my, mz); if (chance > LIE[layer] * many * (many > 4 ? Math.max(0.5, rough(cu, cv, cm, s)) : rough(cu, cv, cm, s))) continue;
        const g = hash32(h2, 7, layer), size = cell * (0.09 + (0.11 * (g & 255)) / 255), much = bears(size, metres) - (was > 0 ? bears(size, was) : 0); if (much > 0) stone(g, size, much, mx, my, mz);
      }
    }
  }
  /** Every sample within `reach` samples of a place, with its way from there in metres. (On a face's edge a sample is nearly twice as narrow on the ground as it is on the cube: so twice as many are looked at.) */
  function lay(ax: number, by: number, reach: number, mx: number, my: number, mz: number, put: (k: number, d: number) => void): void {
    const wideU = reach * 2.05, x0 = Math.max(0, Math.ceil(ax - wideU)), x1 = Math.min(SIDE - 1, Math.floor(ax + wideU)), y0 = Math.max(0, Math.ceil(by - wideU)), y1 = Math.min(SIDE - 1, Math.floor(by + wideU)), far = (reach * metres) / RADIUS, far2 = far * far;
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) { facePoint(f, a0 + x * wide, b0 + y * wide, P); const ex = P[0] - mx, ey = P[1] - my, ez = P[2] - mz, d2 = ex * ex + ey * ey + ez * ez; if (d2 < far2) put(y * SIDE + x, Math.sqrt(d2) * RADIUS); }
  }
  /** BLOCKS lie where a young one threw them: most close by its rim, the greatest a seventh of its radius, twice as many of each half as large. Each is a lump with its top cut flat. */
  function blocks(seed: number, r: number, mx: number, my: number, mz: number): void {
    const e = Math.abs(mx) < 0.8 ? [0, mz, -my] : [-mz, 0, mx], el = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]), a = e.map((c) => c / el), b = [my * a[2] - mz * a[1], mz * a[0] - mx * a[2], mx * a[1] - my * a[0]];
    for (let n = 0; n < 40; n += 1) {
      const g = hash32(seed, 41, n), g2 = hash32(g, 5, n), size = (r / 7) / (1 + n * 0.28) * (0.7 + 0.6 * ((g & 255) / 255)), much = bears(size, metres) - (was > 0 ? bears(size, was) : 0); if (much <= 0) continue;
      let p = ((g >>> 8) & 0xfff) / 2048 - 1, q = ((g >>> 20) & 0xfff) / 2048 - 1; const w = p * p + q * q; if (w > 1 || w < 0.01) continue;
      const root = Math.sqrt(w), off = (r * (0.9 + 1.9 * w * w)) / RADIUS; p *= off / root; q *= off / root;
      let x = mx + a[0] * p + b[0] * q, y = my + a[1] * p + b[1] * q, z = mz + a[2] * p + b[2] * q; const len = Math.sqrt(x * x + y * y + z * z); x /= len; y /= len; z /= len;
      stone(g2, size, much, x, y, z);
    }
  }
  /**
   * ONE BLOCK, LYING AS IT FELL: three to seven faces, each as steep as it broke, but none steeper than `STEEP`, which is what the samples bear without furrows; its top tilted, so that many are wedges with one long face to the light, few come to a
   * point; sunk by a tenth to six tenths of itself; broader than high, two of three less than a third as high as wide; one in three with a second leaning on it, and round the great ones a skirt of small.
   */
  function stone(seed: number, size: number, much: number, x: number, y: number, z: number, own = true): void {
    const M = [x, y, z], on = M[out] * sm; if (on <= 0) return;
    const e = Math.abs(x) < 0.8 ? [0, z, -y] : [-z, 0, x], el = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]), a = e.map((c) => c / el), b = [y * a[2] - z * a[1], z * a[0] - x * a[2], x * a[1] - y * a[0]];
    const g = hash32(seed, 61, 1), g2 = hash32(g, 62, 2), g3 = hash32(g2, 63, 3), part = (n: number, k: number): number => ((n >>> k) & 255) / 255, flat = part(g3, 0) < 0.67, tall = size * (flat ? 0.3 + 0.28 * part(g, 0) : 0.6 + 0.3 * part(g, 0)), sunk = 0.1 + 0.5 * part(g3, 8) * part(g3, 8);
    // (Toward one side it falls away the more; the other way hardly.)
    let p = part(g2, 0) - 0.5, q = part(g2, 8) - 0.5; const w = Math.sqrt(p * p + q * q) || 1; p /= w; q /= w; const long = 0.5 + 0.5 * part(g2, 16), tilt = Math.min(0.9 * part(g, 8), (0.7 * size) / tall), cross = (part(g, 16) - 0.5) * 0.8, faces = 3 + Math.floor(part(g3, 16) * 4.99), F_: number[] = [];
    for (let n = 0; n < faces; n += 1) { const h_ = hash32(g3, 71, n), turn = (n + 0.55 * (part(h_, 0) - 0.5)) / faces, c8 = turn * 8, k8 = Math.floor(c8) & 7, u8 = c8 - Math.floor(c8), A = EIGHT[k8], B_ = EIGHT[(k8 + 1) & 7], dx = A[0] * (1 - u8) + B_[0] * u8, dy = A[1] * (1 - u8) + B_[1] * u8, dl = Math.sqrt(dx * dx + dy * dy); F_.push(dx / dl, dy / dl, 0.65 + 0.35 * part(h_, 8), Math.min(2.2 + 3.4 * part(h_, 16), (STEEP * size) / tall)); }
    // (EACH SAMPLE IS THE MEAN OF FOUR PLACES IN IT: a steep edge that runs aslant over the samples came out as a comb. So far apart they are, a quarter of a sample to each side, in the block's own two ways.)
    const near = (F: readonly number[], o: number, w_: readonly number[]): number => { const n = F[o] * x + F[o + 1] * y + F[o + 2] * z; return ((((F[o] - n * x) * w_[0] + (F[o + 1] - n * y) * w_[1] + (F[o + 2] - n * z) * w_[2]) * on * metres) / size) * 0.27; }, du = near(F, 3, a), dv = near(F, 3, b), dU = near(F, 6, a), dV = near(F, 6, b);
    lay(((M[u] * su) / on - a0) / wide, ((M[v] * sv) / on - b0) / wide, (size * 1.1) / metres + 0.4, x, y, z, (k) => {
      const ex = (P[0] - x) * RADIUS, ey = (P[1] - y) * RADIUS, ez = (P[2] - z) * RADIUS, U0 = (ex * a[0] + ey * a[1] + ez * a[2]) / size, V0 = (ex * b[0] + ey * b[1] + ez * b[2]) / size; let up = 0;
      for (let t = 0; t < 4; t += 1) {
        const u0 = U0 + (t & 1 ? du : -du) + (t & 2 ? dU : -dU), v0 = V0 + (t & 1 ? dv : -dv) + (t & 2 ? dV : -dV), ga = u0 * p + v0 * q, gb = (v0 * p - u0 * q) / long;
        let one = 1 - tilt * (ga + 0.35) + cross * gb; for (let n = 0; n < faces; n += 1) { const side_ = (F_[n * 4 + 2] - (ga * F_[n * 4] + gb * F_[n * 4 + 1])) * F_[n * 4 + 3]; if (side_ < one) one = side_; }
        if (one > sunk) { const q = one - sunk; up += (q < 0.2 ? (q * q) / 0.4 : q - 0.1) / 4; } // (Its foot runs out into the dust.)
      }
      if (up <= 0) return; const v_ = much * tall * up, had = PILED[k]; if (v_ > had) { h[k] += v_ - had; PILED[k] = v_; } if (much > 0.3) rock?.(k);
    });
    if (!own) return;
    const beside = (n: number, off: number, small: number): void => { const h_ = hash32(g3, 83, n), A = EIGHT[h_ & 7], s_ = ((off * size) / RADIUS) * (0.8 + 0.5 * part(h_, 8)), size_ = size * small * (0.6 + 0.8 * part(h_, 16)), more = bears(size_, metres) - (was > 0 ? bears(size_, was) : 0); if (more <= 0) return; let X = x + (a[0] * A[0] + b[0] * A[1]) * s_, Y = y + (a[1] * A[0] + b[1] * A[1]) * s_, Z = z + (a[2] * A[0] + b[2] * A[1]) * s_; const len = Math.sqrt(X * X + Y * Y + Z * Z); X /= len; Y /= len; Z /= len; stone(h_, size_, more, X, Y, Z, false); };
    if (part(g3, 24) < 0.34) beside(0, 0.75, 0.62);
    if (size > 0.35) for (let n = 1; n < 9; n += 1) beside(n, 1.25, 0.13);
  }
}
