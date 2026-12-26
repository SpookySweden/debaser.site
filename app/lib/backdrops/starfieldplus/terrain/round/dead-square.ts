/**
 * LAND WITHOUT WATER (docs/lanes/land-without-water/BRIEF.md): one square of a world on which nothing flows. Nothing has to be grown there: `sample` (planet.ts) gives the height of any place at any fineness by itself, its
 * past and all (past.ts). So a square needs no parent and no order, and whoever makes it makes the same one.
 *
 * This file is the plain way: every sample asked for by itself. What the page uses must come to the same (`dead-fast.ts`).
 */
import { BIOME, type Biome } from '../biome';
import { hash32, snoise } from '../noise';
import { DROWNED, PAST, lineAt, type Past } from '../past';
import { OUT, RELIEF, sample, type World } from '../planet';
import { pock, swell, type Bare } from './dead-pock';
import { LAND } from './finer';
import { stonesOf } from './dead-stones';
import { DEAD, deadKind, type DeadKind } from './paper-dead';
import { LIFTED, deadPaper } from './paper-dead-card';
import { CORE, EDGE, RADIUS, SIDE, facePoint, type Square, type Three } from './squares';

const N = SIDE * SIDE;
/** Levels up to this one are drawn as a map: their inks go with them. */
export const MAPPED = 3;
/** The finest level made here: under it a square is made out of its parent (`finer.ts`). */
export const FINEST = 8;
/** A height of 1 in metres. */
export const METRES = RELIEF * RADIUS;

/** What a square is made of: its heights (planet.ts's, not lifted yet) and what lies there (paper-dead.ts). */
export type DeadLie = { h: Float64Array; kinds: Uint8Array };

/** Which of the land's own kinds each of them is, from 700 m a sample down: bare ground all of them, and each with an ink of its own in the table (`dead-land.ts` deadLook). */
export const AS: Readonly<Record<DeadKind, number>> = { [DEAD.DUST]: LAND.SOIL, [DEAD.HIGH]: LAND.GRAVEL, [DEAD.FLOOD]: LAND.SCREE, [DEAD.RAY]: LAND.SAND, [DEAD.FROST]: LAND.ICE, [DEAD.ROCK]: LAND.ROCK, [DEAD.GORGE]: LAND.HEATH, /* (no dead world has these two: dry-square.ts) */ [DEAD.SEA]: LAND.SEA, [DEAD.LIFE]: LAND.MOSS };
/** A world with air, or with a little sea: made by `dry-square.ts`. */
export const isDryGround = (w: Pick<World, 'thick' | 'hasSea'>): boolean => w.hasSea || w.thick >= 0.1;
/** How far its land lies lifted (heights): one with a sea not at all, for its level is the line's own nought. */
export const liftOf = (w: Pick<World, 'hasSea'>): number => (w.hasSea ? 0 : LIFTED);

/** WHAT LIES THERE IS DECIDED ONCE, at the map's finest level: a wall is bare rock where the ground at large is steep, seen with that level's samples. (Told by each level's own samples nearly all ground near by would be rock: the finer one looks the steeper it is.) */
export const AT_LARGE = 2 / 4 ** MAPPED / CORE;
/** ...and besides whatever is as steep as loose ground can't lie: a rise of so much to one along (23 degrees). */
export const TOO_STEEP = 0.42;
/** A BORDER BETWEEN TWO KINDS IS TORN at every height: not what lies there is changed but the place that is asked, aside by waves of these lengths (metres), each so much of its length; seen from eight samples to a wave on. */
const TEARS = [40000, 25000, 16000, 10000, 6300, 4000, 2500, 1600, 1000, 630, 400, 250, 160, 100, 64] as const, TORN = 0.13;
/** ...and the edge of lava and of young dust so many times as far, half a wave: they lie on level ground, where nothing holds them; bare rock stays by its wall. (The widest less, or lava ran out over the walls of holes that hold it.) */
const FARTHER = 4, WIDEST = [0.35, 0.5, 0.75] as const;
/** The farthest any of it goes (radians). */
export const ASIDE = (TEARS.reduce((s, v) => s + v, 0) * TORN * FARTHER * 1.8) / RADIUS;
/** (The noise seldom comes near 1 by itself: so much of it, and no more than 1, so that a tear is as wide as it says.) */
const STRETCH = 1.6;
/** The finest level that is torn by the card alone (paper.ts `torn`): from the next on the land does it. */
export const UNTORN = MAPPED - 1;
/** How far aside each sample of a square is asked for, `FIELDS` numbers a sample, by the waves that are wide against its samples; what is finer is torn afterwards, sample by sample (`tornKinds`). Three for what lies on level ground (radians); one that frays whatever is told
 * by a height (some -2 to 2); three for bare rock, which stays by its wall: only the waves up to `BY_WALLS` metres, and less of them. */
export const FIELDS = 7;
const BY_WALLS = 5200;
export function aside(w: World, l: number, f: number, i: number, j: number): Float64Array {
  const side = 2 / 4 ** l, step = side / CORE, P: Three = [0, 0, 0], noise = w.past?.lobes ?? w.hillNoise, out = new Float64Array(N * FIELDS);
  // (Each wave at every fourth to every 32nd sample, as wide as it is, and evenly between: the widest nodes first, laid on the next finer ones.)
  let had: Float64Array | null = null, o = 0;
  for (let G = 32; G >= 4; G /= 2) {
    const M = Math.ceil((SIDE - 1) / G) + 1, at = new Float64Array(M * M * FIELDS);
    if (had !== null) { const W = Math.ceil((SIDE - 1) / (G * 2)) + 1; for (let r = 0, k = 0; r < M; r += 1) for (let c = 0; c < M; c += 1) { const R = Math.min(W - 2, r >> 1), C = Math.min(W - 2, c >> 1), v = r / 2 - R, u = c / 2 - C, a = (R * W + C) * FIELDS, d = a + W * FIELDS; for (let n = 0; n < FIELDS; n += 1, k += 1) at[k] = (had[a + n] * (1 - u) + had[a + FIELDS + n] * u) * (1 - v) + (had[d + n] * (1 - u) + had[d + FIELDS + n] * u) * v; } }
    const first = o; while (o < TEARS.length && TEARS[o] / RADIUS >= step * (G === 4 ? 8 : G * 12)) o += 1;
    if (o > first) for (let r = 0, k = 0; r < M; r += 1) for (let c = 0; c < M; c += 1, k += FIELDS) {
      facePoint(f, -1 + i * side + (c * G - EDGE) * step, -1 + j * side + (r * G - EDGE) * step, P);
      for (let q_ = first; q_ < o; q_ += 1) {
        const wide = TEARS[q_] / RADIUS, q = 0.6 / wide, a = wide * TORN, b = a * FARTHER * (WIDEST[q_] ?? 1);
        for (let n = 0; n < 4; n += 1) { const s = snoise(noise, P[0] * q + 17 * n + q_, P[1] * q - 9 * n, P[2] * q + 5 * q_), v = STRETCH * s; at[k + n] += (n < 3 ? b : 0.45) * (v > 1 ? 1 : v < -1 ? -1 : v); if (n < 3 && TEARS[q_] <= BY_WALLS) at[k + 4 + n] += a * s; }
      }
    }
    had = at;
  }
  const at = had as Float64Array, M = Math.ceil((SIDE - 1) / 4) + 1;
  for (let y = 0, k = 0; y < SIDE; y += 1) { const r = Math.min(M - 2, y >> 2), v = y / 4 - r; for (let x = 0; x < SIDE; x += 1) { const c = Math.min(M - 2, x >> 2), u = x / 4 - c, a = (r * M + c) * FIELDS, d = a + M * FIELDS; for (let n = 0; n < FIELDS; n += 1, k += 1) out[k] = (at[a + n] * (1 - u) + at[a + FIELDS + n] * u) * (1 - v) + (at[d + n] * (1 - u) + at[d + FIELDS + n] * u) * v; } }
  return out;
}
/** From this level on, a piece of rock of so many samples or fewer goes into what lies round it. */
const NEARBY = 7, SCRAP = 220;
/** ...the finest tearing: each sample's kind is one at most four samples off, by patches of eleven and of four samples that lie fast on the face; then what stands alone, or nearly, goes into what lies round it. */
export function tornKinds(kinds: Uint8Array, l: number, i: number, j: number): Uint8Array {
  const was = kinds.slice(), gx = i * CORE - EDGE, gy = j * CORE - EDGE, even = (X: number, Y: number, s: number): number => (hash32(X, Y, s * 31 + l) & 0xffff) / 32768 - 1;
  const soft = (X: number, Y: number, wide: number, s: number): number => { const a = Math.floor(X / wide), b = Math.floor(Y / wide), u = X / wide - a, v = Y / wide - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (even(a, b, s) * (1 - p) + even(a + 1, b, s) * p) * (1 - q) + (even(a, b + 1, s) * (1 - p) + even(a + 1, b + 1, s) * p) * q; };
  // (Only where another kind is near is there anything to tear.)
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) {
    const one = was[k], a = Math.max(0, x - 4), b = Math.min(SIDE - 1, x + 4), c = Math.max(0, y - 4) * SIDE, d = Math.min(SIDE - 1, y + 4) * SIDE; if (was[c + a] === one && was[c + b] === one && was[d + a] === one && was[d + b] === one && was[c + x] === one && was[d + x] === one && was[y * SIDE + a] === one && was[y * SIDE + b] === one) continue;
    const X = gx + x, Y = gy + y, ox = Math.round(2.9 * soft(X, Y, 11, 1) + 1.1 * soft(X, Y, 4, 2)), oy = Math.round(2.9 * soft(X, Y, 11, 3) + 1.1 * soft(X, Y, 4, 4)); kinds[k] = was[Math.min(SIDE - 1, Math.max(0, y + oy)) * SIDE + Math.min(SIDE - 1, Math.max(0, x + ox))];
  }
  was.set(kinds);
  for (let y = 1; y < SIDE - 1; y += 1) for (let x = 1; x < SIDE - 1; x += 1) { const k = y * SIDE + x, one = was[k]; let same = 0; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (was[k + b * SIDE + a] === one) same += 1; if (same < 4) { const n = was[k - SIDE], s = was[k + SIDE], e = was[k + 1], q = was[k - 1]; kinds[k] = n === s || n === e || n === q ? n : s === e || s === q ? s : e; } }
  // (NO SCRAPS OF ROCK close by: where a small hole's side is only just steep enough, a few samples of it lay about on the dust like torn paper. What runs out of the square isn't seen whole, and stays.)
  if (l >= NEARBY) { const seen = new Uint8Array(N), mine: number[] = []; for (let s = 0; s < N; s += 1) {
    if (seen[s] === 1 || kinds[s] !== DEAD.ROCK) continue; mine.length = 0; mine.push(s); seen[s] = 1; let rim = false, to = -1;
    for (let q = 0; q < mine.length; q += 1) { const c = mine[q], x = c % SIDE, y = (c - x) / SIDE; if (x === 0 || y === 0 || x === SIDE - 1 || y === SIDE - 1) { rim = true; continue; } for (const o of [c - 1, c + 1, c - SIDE, c + SIDE]) if (kinds[o] !== DEAD.ROCK) to = kinds[o]; else if (seen[o] === 0) { seen[o] = 1; mine.push(o); } }
    if (!rim && to >= 0 && mine.length <= SCRAP) for (const c of mine) kinds[c] = to;
  } }
  return kinds;
}

/** The slope at large over a square finer than the map's (heights a radian), a number a sample: asked for at every eighth sample of the face (fourth on the first level), evenly between. */
export function atLarge(w: World, l: number, f: number, i: number, j: number, off: Float64Array | null = null): Float64Array {
  const side = 2 / 4 ** l, step = side / CORE, G = l === MAPPED + 1 ? 4 : 8, M = Math.ceil((CORE + 2 * EDGE) / G) + 2, from = Math.ceil(EDGE / G) * G, P: Three = [0, 0, 0], at = new Float64Array(M * M), out = new Float64Array(N);
  for (let r = 0; r < M; r += 1) for (let c = 0; c < M; c += 1) { facePoint(f, -1 + i * side + (c * G - from) * step, -1 + j * side + (r * G - from) * step, P); if (off !== null) { const k = (Math.min(SIDE - 1, Math.max(0, r * G - from + EDGE)) * SIDE + Math.min(SIDE - 1, Math.max(0, c * G - from + EDGE))) * FIELDS + 4; P[0] += off[k]; P[1] += off[k + 1]; P[2] += off[k + 2]; const len = Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]); P[0] /= len; P[1] /= len; P[2] /= len; } sample(w, P[0], P[1], P[2], AT_LARGE, true); at[r * M + c] = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); }
  for (let y = 0, k = 0; y < SIDE; y += 1) { const v = (y - EDGE + from) / G, r = Math.floor(v), q = v - r; for (let x = 0; x < SIDE; x += 1, k += 1) { const u = (x - EDGE + from) / G, c = Math.floor(u), p = u - c, o = r * M + c; out[k] = (at[o] * (1 - p) + at[o + 1] * p) * (1 - q) + (at[o + M] * (1 - p) + at[o + M + 1] * p) * q; } }
  return out;
}

/** ...and as today's ground calls it, for whoever asks what lies there (`land-at.ts`). */
export const biomeOf = (kind: number): Biome => (kind === LAND.GRAVEL ? BIOME.UPLAND : kind === LAND.SCREE ? BIOME.MARE : kind === LAND.SAND ? BIOME.RAY : kind === LAND.ICE ? BIOME.FROST : kind === LAND.ROCK || kind === LAND.HEATH ? BIOME.ROCK : kind === LAND.SEA ? BIOME.SEA : kind === LAND.MOSS ? BIOME.GRASS : BIOME.REGOLITH);

/** YOUNG DUST ENDS IN STREAKS AWAY FROM ITS HOLE: round a young hit the place is moved toward it or from it, by so much of how wide its bright blanket is (past.ts `rayAt`), the same all along one line out of the hole; lines side by side by waves of
 * these many to a turn, as far as samples so wide show them. `STREAKS`: the farthest that goes (radians). */
const LINES = [2.6, 6.5, 16, 40, 100, 250, 620] as const, BLANKET = 0.05; export const STREAKS = BLANKET * 1.6;
const MOVED: Three = [0, 0, 0];
function streaked(p: Past, x: number, y: number, z: number, step: number): Three {
  MOVED[0] = x; MOVED[1] = y; MOVED[2] = z; let r: { x: number; y: number; z: number; size: number } | null = null, near = 9;
  for (const e of p.rays) { const d = Math.sqrt((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y) + (z - e.z) * (z - e.z)); if (d > e.size * 0.95 && d < e.size + STREAKS && d - e.size < near) { near = d - e.size; r = e; } }
  if (r === null) return MOVED; const d = near + r.size, wide = Math.min(BLANKET, 0.02 + 0.5 * r.size), t = Math.min(1, (d - 0.95 * r.size) / (0.3 * wide)), a = (x - r.x) / d, b = (y - r.y) / d, c = (z - r.z) / d; let sum = 0, much = 1;
  for (const f of LINES) { const seen = (0.6 * d) / f / step; if (seen < 3) break; sum += much * Math.min(1, (seen - 3) / 3) * STRETCH * snoise(p.lobes, a * f + 7, b * f, c * f - 5); much *= 0.72; }
  // (Not into the hole, nor so far that it would come back out on the other side.)
  const by = Math.max(-0.6 * near, wide * 0.75 * sum * t); MOVED[0] += a * by; MOVED[1] += b * by; MOVED[2] += c * by; return MOVED;
}

/** What lies at a place whose height, slope (heights a radian) and lava are known. A world without a past (a kept one) has its low plains for floods. `cell`: a sample of the map's (a gorge's floor and a long scarp's wall are told by it, and stay what they were there on the way down); `step`: how wide a sample is, for the streaks of young dust. */
export function kindAt(p: Past | undefined, x: number, y: number, z: number, h: number, slope: number, lava: boolean, tear: number, cell = 0, step = 0): DeadKind {
  const steep = slope * RELIEF;
  if (p !== undefined) { if (step > 0 && p.rays.length > 0) [x, y, z] = streaked(p, x, y, z, step); return deadKind(p, x, y, z, h, steep, lava, tear, cell); }
  return steep > 0.03 ? DEAD.ROCK : h < 0 ? DEAD.FLOOD : h > 0.2 ? DEAD.HIGH : DEAD.DUST;
}

/** Bare rock ends where the ground gets gentler: so much more or less steep it counts there, by the same noise, or on a wide even slope it ended in a ruled line. */
const FRAYED = 0.32;
/** ...of sample `k` of a square that is torn (`off`). (A gorge's floor and a long scarp are told as a line on ball and map alone, `cell`, and stay where they are: below that they are ground like all other.) */
export function tornAt(p: Past | undefined, x: number, y: number, z: number, h: number, slope: number, lava: boolean, tear: number, cell: number, step: number, off: Float64Array | null, k: number): DeadKind {
  if (off === null) return kindAt(p, x, y, z, h, slope, lava, tear, cell, step);
  if (cell > 0 && p !== undefined) { const line = lineAt(p, x, y, z, 0.75 * cell); if (line > 0) return line === 1 ? DEAD.GORGE : DEAD.ROCK; }
  const o = k * FIELDS; return kindAt(p, x + off[o], y + off[o + 1], z + off[o + 2], h, slope * Math.max(0.3, 1 - FRAYED * off[o + 3]), lava, tear + off[o + 3], 0, step);
}

/** Its small craters: as many as its past has; a world whose past isn't told has old ground's. */
export const bareOf = (w: World, l = -1, f = 0, i = 0, j = 0): Bare => ({ seed: w.past?.seed ?? w.seed, small: isDryGround(w) ? 0 : (w.past?.small ?? 0.3), ...(l === FINEST ? { stones: stonesOf(w, l, f, i, j) } : {}) });

/** WHERE A FLOOD ENDS (heights): how far a place lies over the lava's level, less than nought where lava lies; what was drowned counts as deep as it lay before. `MOST_OVER`: so far off it is certain. */
const MOST_OVER = 0.045;
function overLava(p: Past, x: number, y: number, z: number, h: number, lava: boolean): number {
  let level = -9; for (const e of p.list) if (e.what === 'flood') { const v = e.deep + e.px * x + e.py * y + e.pz * z - p.sea; if (v > level) level = v; }
  const over = lava ? (h > level ? -0.002 : (h - level) / DROWNED - 0.002) : h > level ? h - level + 0.002 : MOST_OVER; // (Lower than the lava and yet none: a later hit has dug it away.)
  return over < -MOST_OVER ? -MOST_OVER : over > MOST_OVER ? MOST_OVER : over;
}
/** THE BORDER OF LAVA, for a square finer than the map's: 1 where it lies. At large it is asked for at the place moved aside (`FARTHER`); what the ground itself has of low and high there is added, so lava runs up into the low places and round the old rims, as a
 * flood does. Asked for at every fourth sample, and only in the eights where the border can be. `own`: whether the land has lava at each sample. */
export function lavaOf(w: World, l: number, f: number, i: number, j: number, off: Float64Array, h: Float64Array, own: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(N), p = w.past; for (let k = 0; k < N; k += 1) out[k] = own[k] > 0 ? 1 : 0; if (p === undefined || !p.list.some((e) => e.what === 'flood')) return out;
  const side = 2 / 4 ** l, step = side / CORE, M = CORE / 4 + 5, P: Three = [0, 0, 0], had = [0, 1].map(() => new Float64Array(M * M).fill(9));
  /** The lie at large at a node (every fourth sample, eight before the first of the core), moved aside or not. */
  const at = (moved: number, r: number, c: number): number => {
    const o = r * M + c, was = had[moved][o]; if (was !== 9) return was; const x = c * 4 - 8, y = r * 4 - 8, X = x + EDGE, Y = y + EDGE;
    // (On the map's finest level a sample is as wide as what is asked at large: the square has it already.)
    const has = moved === 0 && l === MAPPED && X >= 0 && Y >= 0 && X < SIDE && Y < SIDE ? Y * SIDE + X : -1; facePoint(f, -1 + i * side + x * step, -1 + j * side + y * step, P);
    if (moved === 1) { const k = (Math.min(SIDE - 1, Math.max(0, y + EDGE)) * SIDE + Math.min(SIDE - 1, Math.max(0, x + EDGE))) * FIELDS; for (let n = 0; n < 3; n += 1) P[n] += off[k + n]; const len = Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]); for (let n = 0; n < 3; n += 1) P[n] /= len; }
    if (has >= 0) return (had[0][o] = overLava(p, P[0], P[1], P[2], h[has], own[has] > 0));
    const z = sample(w, P[0], P[1], P[2], AT_LARGE, false); return (had[moved][o] = overLava(p, P[0], P[1], P[2], z, PAST[4] > 0));
  };
  for (let R = 0; R + 2 < M; R += 2) for (let C = 0; C + 2 < M; C += 2) {
    const a = at(1, R, C), b = at(1, R, C + 2), c = at(1, R + 2, C), d = at(1, R + 2, C + 2), dry = a >= MOST_OVER && b >= MOST_OVER && c >= MOST_OVER && d >= MOST_OVER; if (dry || (a <= -MOST_OVER && b <= -MOST_OVER && c <= -MOST_OVER && d <= -MOST_OVER)) continue;
    for (let y = Math.max(0, R * 4 - 8 + EDGE); y < Math.min(SIDE, R * 4 + EDGE); y += 1) for (let x = Math.max(0, C * 4 - 8 + EDGE); x < Math.min(SIDE, C * 4 + EDGE); x += 1) {
      const u = (x - EDGE + 8) / 4, v = (y - EDGE + 8) / 4, r = Math.min(R + 1, Math.floor(v)), c_ = Math.min(C + 1, Math.floor(u)), p_ = u - c_, q = v - r, even = (m: number): number => (at(m, r, c_) * (1 - p_) + at(m, r, c_ + 1) * p_) * (1 - q) + (at(m, r + 1, c_) * (1 - p_) + at(m, r + 1, c_ + 1) * p_) * q, k = y * SIDE + x;
      facePoint(f, -1 + i * side + (x - EDGE) * step, -1 + j * side + (y - EDGE) * step, P); const its = overLava(p, P[0], P[1], P[2], h[k], own[k] > 0), U = (u - C) / 2, V = (v - R) / 2;
      // (Where nothing is moved the lie at large is so even on finer levels that every eighth sample tells it.)
      const large = l > MAPPED + 1 ? (at(0, R, C) * (1 - U) + at(0, R, C + 2) * U) * (1 - V) + (at(0, R + 2, C) * (1 - U) + at(0, R + 2, C + 2) * U) * V : even(0); out[k] = even(1) + its - large < 0 ? 1 : 0;
    }
  }
  return out;
}

/** A square, a sample at a time. */
export function lieOf(w: World, l: number, f: number, i: number, j: number): DeadLie {
  const side = 2 / 4 ** l, step = side / CORE, off = l > UNTORN ? aside(w, l, f, i, j) : null, broad = l > MAPPED ? atLarge(w, l, f, i, j, off) : null, P: Three = [0, 0, 0], h = new Float64Array(N), kinds = new Uint8Array(N), slope = new Float64Array(N); let lava: Uint8Array = new Uint8Array(N);
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) {
    facePoint(f, -1 + i * side + (x - EDGE) * step, -1 + j * side + (y - EDGE) * step, P); h[k] = sample(w, P[0], P[1], P[2], step, true);
    const own = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); slope[k] = broad === null || own * RELIEF > TOO_STEEP ? own : broad[k]; lava[k] = w.past !== undefined && PAST[4] > 0 ? 1 : 0;
  }
  if (off !== null) lava = lavaOf(w, l, f, i, j, off, h, lava);
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) {
    facePoint(f, -1 + i * side + (x - EDGE) * step, -1 + j * side + (y - EDGE) * step, P);
    kinds[k] = tornAt(w.past, P[0], P[1], P[2], h[k], slope[k], lava[k] === 1, w.past === undefined ? 0 : snoise(w.past.lobes, P[0] * 60, P[1] * 60, P[2] * 60), l > MAPPED ? 0 : step, step, off, k);
  }
  return { h, kinds: off === null ? kinds : tornKinds(kinds, l, i, j) };
}

/** ...as the drawer takes one. */
export function squareOf(l: number, f: number, i: number, j: number, { h, kinds }: DeadLie, bare: Bare | null = null, lift: number = LIFTED): Square {
  const high = new Float32Array(N), kind = new Uint8Array(N);
  for (let k = 0; k < N; k += 1) { high[k] = (h[k] + lift) * METRES; kind[k] = AS[kinds[k] as DeadKind]; }
  const S: Square = { l, f, i, j, h: high, kind, wet: new Uint8Array(N), cover: new Uint8Array(N), lines: new Float32Array(0) };
  if (l <= MAPPED) S.paper = deadPaper(kinds);
  if (bare !== null && l > MAPPED) swell(high, bare, l, f, i, j);
  if (bare !== null && l === FINEST) { pock(high, bare, l, f, i, j, 0); S.bare = bare; }
  return S;
}
