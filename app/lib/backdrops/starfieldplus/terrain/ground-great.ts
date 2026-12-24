/**
 * THE NEW GROUND, piece C (docs/lanes/new-ground/NEAR.md): THE GREAT STEPS. One to every GREAT of height, its wall in the middle, and only where the land truly falls.
 *
 * All that is said of a step is said ONCE, off one map of the land (tiles of level GREAT_LEVEL: samples 0.002 radii apart, the same map the light near the ground is read off), and read by every finer tile at its own
 * places: which side of a wall a place lies on, how far a step stands there, how hard the ground is. So a wall is in one place from every height it can be seen from (ONE LAND, BRIEF.md).
 *
 * - A STEP STANDS WHOLE OR NOT AT ALL where it LIFTS the land: the dry land is shrunk by ROOM and grown back by the same, and what comes back carries steps right to its shore. What doesn't (a strip between two bends, a
 *   spit, a small island) carries none. Land a step lets DOWN comes up gently toward the water, or it would lie under the lake.
 * - Snow is never cut: it lies on things. Sand only where it is steep enough to be rock. High and steep land keeps its own shape, and so does a lone low top.
 * - The limits go by the land's own middle slope, and never lie under the numbers given.
 */
import { BIOME, BIOMES } from './biome';
import { FA, TILE, faceOf, facePoint, finest, type Tile, type WorldTiles } from './tiles';
import type { World } from './planet';
import { kindsOf, middleOf } from './ground-kinds';
import { FAMILIES, WATER, bakingOf, roundIn } from './paper-sheet';

/** A step's height (heights). */
export const GREAT = 0.36;
/** Half a wall's breadth, in heights the land climbs across it: about 0.0003 of ground on a slope of 3, and the sheerer the steeper the land. */
export const HALF_WALL = 0.0008;
export const GREAT_LEVEL = 6;
/** How far past its tile's edges the map is worked out (samples), and what it says at each: the land's height; how far a step stands that lifts, and one that lets down; how hard the ground is; how steep it lies; whether water is there. */
const REACH = 12;
export const WIDE = TILE + 2 * REACH;
export const SAYS = 6;
/** Which of them says how much water there is about. */
export const WATERY = 5;
export type Great = {
  of: Float32Array;
  any: boolean;
  /** Which baking of the world's ground and which families of kinds it was read from; some of the ground past its edges was not there in full: read again, so many times so far, last at this clock. */
  baking: number;
  said: Uint8Array;
  family: number;
  rough: boolean;
  tries: number;
  at: number;
};

const smooth = (from: number, to: number, x: number): number => {
  const t = (x - from) / (to - from);
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
const LOOSE: ReadonlySet<number> = new Set([BIOME.DUNES, BIOME.SAND, BIOME.SALT, BIOME.HOT_DESERT]);
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SEA_ICE]);
/** The dry land's room: a net twice as fine as the samples, `ROOM` of its steps shrunk and grown back (0.004 radii). */
const ROOM = 4;
const MARGIN = REACH * 2 + ROOM * 2;
const NET = (TILE - 1) * 2 + 1 + 2 * MARGIN;
const LAND = new Uint8Array(NET * NET);
const LESS = new Uint8Array(NET * NET);
const DISC: number[] = [];
for (let j = -ROOM; j <= ROOM; j += 1) for (let i = -ROOM; i <= ROOM; i += 1) if (i * i + j * j <= ROOM * ROOM + 1) DISC.push(j * NET + i);
const HALF = MARGIN / 2;
const SIDE = TILE + 2 * HALF;
const WET_AT = new Uint8Array(SIDE * SIDE);
const KIND_AT = new Uint8Array(WIDE * WIDE);
const SPREAD = new Float32Array(WIDE * WIDE);
const TOPS = new Float32Array(WIDE * WIDE);
const ALL = new Float32Array(WIDE * WIDE);
/** How much of what lies about each is anything but snow. */
const BESIDE_SNOW = new Float32Array(WIDE * WIDE);
const ROWS = new Float32Array(WIDE * WIDE);
const COUNTS = new Float32Array(WIDE * WIDE);
const BOX = [1, 1, 1];
const TENT = [3, 2, 1];
const NEAR_BY = Float32Array.from({ length: 25 }, (_, n) => 1 - Math.hypot((n % 5) - 2, ((n / 5) | 0) - 2) / 3);
/** `A` evened out over five samples each way (by how much each has a say: `say`; `by` the weights from the middle out), along the rows and then down: the middle of what has a say, or nought. */
function evened(A: Float32Array, say: Float32Array, by: number[], out: Float32Array): void {
  const [a, b, c] = by, W = WIDE;
  for (let j = 0; j < W; j += 1) for (let i = 0, k = j * W; i < W; i += 1, k += 1) {
    let s = A[k] * say[k] * a, n = say[k] * a;
    if (i > 0) { s += A[k - 1] * say[k - 1] * b; n += say[k - 1] * b; }
    if (i > 1) { s += A[k - 2] * say[k - 2] * c; n += say[k - 2] * c; }
    if (i < W - 1) { s += A[k + 1] * say[k + 1] * b; n += say[k + 1] * b; }
    if (i < W - 2) { s += A[k + 2] * say[k + 2] * c; n += say[k + 2] * c; }
    ROWS[k] = s;
    COUNTS[k] = n;
  }
  for (let j = 0, k = 0; j < W; j += 1) for (let i = 0; i < W; i += 1, k += 1) {
    let s = ROWS[k] * a, n = COUNTS[k] * a;
    if (j > 0) { s += ROWS[k - W] * b; n += COUNTS[k - W] * b; }
    if (j > 1) { s += ROWS[k - 2 * W] * c; n += COUNTS[k - 2 * W] * c; }
    if (j < W - 1) { s += ROWS[k + W] * b; n += COUNTS[k + W] * b; }
    if (j < W - 2) { s += ROWS[k + 2 * W] * c; n += COUNTS[k + 2 * W] * c; }
    out[k] = n > 0 ? s / n : 0;
  }
}
const P = new Float64Array(3);

const NOWHERE = new Float32Array(0);
/** For the checks: every map worked out whole, the gentle ones too. */
export const GREATS = { whole: false };
/** Whether the land of the tile in hand and the eight round it is nowhere as steep as steps begin. */
function gentle(from: number): boolean {
  const most = from * from;
  for (const q of BESIDE) {
    if (q === null) return false;
    const S = q.slope;
    for (let k = 0; k < S.length; k += 3) if (S[k] * S[k] + S[k + 1] * S[k + 1] + S[k + 2] * S[k + 2] > most) return false;
  }
  return true;
}
/** What one map says of tile `t` (of level GREAT_LEVEL); kept with it. */
export function greatOf(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number): Great {
  const was = t.great, baking = bakingOf(wt);
  if (was !== undefined && was.said === kindsOf(wt, t, frame, clock) && was.baking === baking && was.family === FAMILIES.id) {
    if (!was.rough || was.tries >= 4 || clock - was.at <= 0.4) return was;
    was.at = clock;
    if (!roundIn(wt, t, frame, null, clock)) return was;
  }
  const w = wt.world, steps = TILE - 1, at = new Float32Array(WIDE * WIDE * SAYS);
  let any = false;
  const middle = middleOf(w), cold = w.kind === 'ice';
  const limit = (least: number, times: number): number => Math.max(least, times * middle);
  const [ice0, ice1, sand0, sand1, hard0, hard1] = [limit(2.4, 0.9), limit(4, 1.5), limit(3.4, 1.9), limit(6.5, 3.7), limit(3.8, 1.1), limit(6.2, 1.7)];
  const [from0, from1, peak0, peak1] = cold ? [limit(2.1, 0.8), limit(3.6, 1.3), limit(3.5, 1.3), limit(7, 2.6)] : [limit(2.1, 0.6), limit(3.6, 1), limit(3.5, 1), limit(7, 2)];
  about(wt, t, frame);
  // (Gentle ground all over it and round it: no step stands, and nothing more is asked. Most maps are so.)
  if (!GREATS.whole && gentle(from0)) {
    const none = { of: NOWHERE, any: false, baking, said: kindsOf(wt, t, frame, clock), family: FAMILIES.id, rough: ROUGH.is, tries: (was?.tries ?? 0) + 1, at: clock };
    t.great = none;
    return none;
  }
  let lastRead: Tile | null = null, lastKinds: Uint8Array = NO_KINDS;
  // The land itself, and how steep: its own samples, and past its edges the next tiles'.
  for (let j = 0, o = 0, k = 0; j < WIDE; j += 1) for (let i = 0; i < WIDE; i += 1, o += SAYS, k += 1) {
    const x = i - REACH, y = j - REACH;
    let q = t, u = x, v = y;
    const by = besideAt(x, y);
    if (by !== null) { q = by; u = x - ((x < 0 ? -1 : x > steps ? 1 : 0) * steps); v = y - ((y < 0 ? -1 : y > steps ? 1 : 0) * steps); }
    else if (x < 0 || y < 0 || x >= TILE || y >= TILE) {
      facePoint(t.face, t.a0 + (x / steps) * t.side, t.b0 + (y / steps) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      u = Math.min(steps, Math.max(0, ((FA[1] - q.a0) / q.side) * steps));
      v = Math.min(steps, Math.max(0, ((FA[2] - q.b0) / q.side) * steps));
    }
    const a = u >= steps ? steps - 1 : u | 0, b = v >= steps ? steps - 1 : v | 0, fx = u - a, fy = v - b, n = b * TILE + a;
    const H = q.height, S = q.slope;
    const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy, d = n + TILE;
    at[o] = H[n] * w0 + H[n + 1] * w1 + H[d] * w2 + H[d + 1] * w3;
    const sx = S[n * 3] * w0 + S[n * 3 + 3] * w1 + S[d * 3] * w2 + S[d * 3 + 3] * w3, sy = S[n * 3 + 1] * w0 + S[n * 3 + 4] * w1 + S[d * 3 + 1] * w2 + S[d * 3 + 4] * w3, sz = S[n * 3 + 2] * w0 + S[n * 3 + 5] * w1 + S[d * 3 + 2] * w2 + S[d * 3 + 5] * w3;
    TOPS[k] = at[o + 4] = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (q !== lastRead) { lastRead = q; lastKinds = kindsOf(wt, q, frame, clock); }
    KIND_AT[k] = family[lastKinds[n + (fx > 0.5 ? 1 : 0) + (fy > 0.5 ? TILE : 0)]];
    if (WATER[KIND_AT[k]] === 1 && KIND_AT[k] % BIOMES !== BIOME.SEA_ICE) at[o + WATERY] = 1;
  }
  // HOW STEEP the land lies about each: the middle of the five by five samples round it (0.004 radii to every side). Sample by sample a wall was cut in short bits, one to every little rise.
  ALL.fill(1);
  evened(TOPS, ALL, BOX, SPREAD);
  for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = KIND_AT[k] % BIOMES === BIOME.SNOW ? 0 : 1;
  evened(TOPS, ALL, BOX, BESIDE_SNOW);
  for (let k = 0, o = 0; k < WIDE * WIDE; k += 1, o += SAYS) {
    at[o + 3] = -1;
    const kind = KIND_AT[k] % BIOMES, slope = SPREAD[k], h = at[o];
    if (h <= 0 || WATER[kind] === 1) continue;
    // (SNOW lies on things: high up it is never cut; lower down it lies on the cliff the land makes, where that is as steep as rock.)
    const snow = kind === BIOME.SNOW;
    if (snow && (h >= GREAT || slope <= hard0)) continue;
    const loose = LOOSE.has(kind), ice = COLD.has(kind);
    const hard = ice ? smooth(ice0, ice1, slope) : loose || w.kind === 'desert' ? smooth(sand0, sand1, slope) : smooth(hard0, hard1, slope);
    let falls = snow ? hard * smooth(0.02, 0.25, BESIDE_SNOW[k]) : smooth(from0, from1, slope); // (Only beside other ground: alone on a white mountain a bit of cliff was a brown scrap.)
    if (loose) falls *= hard;
    // (High AND steep land goes back to its own shape, or every summit is a drum standing on a drum.)
    falls *= 1 - 0.9 * smooth(0.34, 0.56, h) * smooth(peak0, peak1, slope);
    at[o + 1] = at[o + 2] = falls;
    at[o + 3] = hard;
    if (falls > 0.01) any = true;
  }
  // A LONE LOW TOP, or a pit, narrower than a step or two: it keeps its own shape (cut, it stood alone in a meadow as a tower).
  if (any) for (let j = 0, o = 0; j < WIDE; j += 1) for (let i = 0; i < WIDE; i += 1, o += SAYS) {
    if (at[o + 1] <= 0) continue;
    let sum = 0;
    for (let n = 0; n < ROUND.length; n += 1) { const x = i + ROUND[n][0], y = j + ROUND[n][1]; sum += at[((y < 0 ? 0 : y >= WIDE ? WIDE - 1 : y) * WIDE + (x < 0 ? 0 : x >= WIDE ? WIDE - 1 : x)) * SAYS]; }
    const alone = 1 - smooth(0.1, 0.2, Math.abs(at[o] - sum / ROUND.length));
    TOPS[j * WIDE + i] = alone;
  }
  if (any) for (let k = 0; k < WIDE * WIDE; k += 1) if (at[k * SAYS + 1] > 0) { at[k * SAYS + 1] *= TOPS[k]; at[k * SAYS + 2] *= TOPS[k]; }
  // WHERE A WALL RUNS goes by the land read more broadly still (five samples across): by the samples themselves its line went in and out with every small rise, and along a lake it was a row of posts.
  if (any) {
    for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = at[k * SAYS] > 0 ? at[k * SAYS] : 0;
    evened(TOPS, ALL, TENT, SPREAD);
    for (let k = 0; k < WIDE * WIDE; k += 1) at[k * SAYS] = SPREAD[k];
  }
  if (any) longOnly(at);
  if (any && readWater(wt, t, family, frame, clock)) {
    // THE ROOM: water at the samples, HALF of them past the tile's edges; between them on the finer net; the dry land shrunk, and grown back.
    for (let j = 0; j < NET; j += 1) for (let i = 0; i < NET; i += 1) {
      const a = Math.min(SIDE - 2, i >> 1), b = Math.min(SIDE - 2, j >> 1), k = b * SIDE + a, fx = i / 2 - a, fy = j / 2 - b;
      LAND[j * NET + i] = (WET_AT[k] * (1 - fx) + WET_AT[k + 1] * fx) * (1 - fy) + (WET_AT[k + SIDE] * (1 - fx) + WET_AT[k + SIDE + 1] * fx) * fy >= 0.5 ? 0 : 1;
    }
    LESS.fill(0);
    for (let j = ROOM; j < NET - ROOM; j += 1) for (let i = ROOM; i < NET - ROOM; i += 1) {
      const k = j * NET + i;
      if (LAND[k] === 0) continue;
      let whole = 1;
      for (const d of DISC) if (LAND[k + d] === 0) { whole = 0; break; }
      LESS[k] = whole;
    }
    for (let j = 0, o = 0; j < WIDE; j += 1) for (let i = 0; i < WIDE; i += 1, o += SAYS) {
      if (at[o + 1] <= 0) continue;
      const k = (j * 2 + 2 * ROOM) * NET + i * 2 + 2 * ROOM;
      // (Off the shore itself a step reaches a sample out, so that its own strength doesn't fall away before the water: the water cuts it.)
      let back = 0;
      for (const d of DISC) if (LESS[k + d] === 1) { back = 1; break; }
      at[o + 1] *= back;
      // (Let down, it comes up gently toward the water.)
      let near = 0;
      for (let y = -2; y <= 2; y += 1) for (let x = -2; x <= 2; x += 1) if (WET_AT[(j - REACH + HALF + y) * SIDE + i - REACH + HALF + x] === 1) near = Math.max(near, NEAR_BY[(y + 2) * 5 + x + 2]);
      at[o + 2] *= back * (1 - smooth(0.05, 0.6, near));
    }
    // (...and over the water beside it, as on its bank: the spline would lower it there.)
    SPREAD.fill(0);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let j = 1; j < WIDE - 1; j += 1) for (let i = 1; i < WIDE - 1; i += 1) {
        const k = j * WIDE + i, wet = WET_AT[(j - REACH + HALF) * SIDE + i - REACH + HALF] === 1;
        SPREAD[k] = !wet ? 0 : Math.max(at[(k - 1) * SAYS + 1], at[(k + 1) * SAYS + 1], at[(k - WIDE) * SAYS + 1], at[(k + WIDE) * SAYS + 1]);
      }
      for (let k = 0; k < WIDE * WIDE; k += 1) if (SPREAD[k] > at[k * SAYS + 1]) at[k * SAYS + 1] = SPREAD[k];
    }
  }
  // WHAT A WALL IS MADE OF is said once for a long stretch of it: how hard the ground is, evened out over some 0.006 radii. (Sample by sample, rock and soil took turns along one cliff.)
  if (any) {
    // (Water and snow have no say in it: only the land about.)
    for (let k = 0; k < WIDE * WIDE; k += 1) { const h = at[k * SAYS + 3]; ALL[k] = h >= 0 ? 1 : 0; TOPS[k] = h >= 0 ? h : 0; }
    evened(TOPS, ALL, BOX, SPREAD);
    for (let k = 0; k < WIDE * WIDE; k += 1) at[k * SAYS + 3] = SPREAD[k];
  }
  if (any) climbs(wt, t, family, frame, clock, at, w.kind === "desert" ? [sand0, sand1] : [from0, from1], [sand0, sand1]);
  const out = { of: at, any, baking, said: kindsOf(wt, t, frame, clock), family: FAMILIES.id, rough: ROUGH.is, tries: (was?.tries ?? 0) + 1, at: clock };
  t.great = out;
  return out;
}
/**
 * NO SHORT WALLS. Where a step's cut crosses the map, as far as the steps stand there: a bit of it that goes on for less than LONG samples within REACHES of a place stands on nothing one could name, and is taken out; every
 * place asks it for itself, off what lies close round it, so two tiles say the same of a wall they share.
 */
const LONG = 7;
const REACHES = 4;
const CUT_BY = new Uint8Array(WIDE * WIDE);
const FOUND = new Uint8Array(WIDE * WIDE);
const QUEUE = new Int32Array((2 * REACHES + 1) ** 2);
function longOnly(at: Float32Array): void {
  CUT_BY.fill(0);
  for (let j = 0; j < WIDE - 1; j += 1) for (let i = 0; i < WIDE - 1; i += 1) {
    const k = j * WIDE + i, of = (n: number): number => Math.floor(at[n * SAYS] / GREAT + 0.5), s = of(k);
    // (Along water a step that lifts the land ends in a wall too, wherever its cut runs.)
    const wet = at[k * SAYS + WATERY] > 0, lifts = (n: number): boolean => at[n * SAYS + WATERY] === 0 && at[n * SAYS + 1] > 0.5 && of(n) * GREAT - at[n * SAYS] > 0.06;
    if (wet !== at[(k + 1) * SAYS + WATERY] > 0 && lifts(wet ? k + 1 : k)) CUT_BY[wet ? k + 1 : k] = 1;
    if (wet !== at[(k + WIDE) * SAYS + WATERY] > 0 && lifts(wet ? k + WIDE : k)) CUT_BY[wet ? k + WIDE : k] = 1;
    if (at[k * SAYS + 1] > 0.5 && (of(k + 1) !== s || of(k + WIDE) !== s || of(k + WIDE + 1) !== s)) CUT_BY[k] = 1;
  }
  SPREAD.fill(0);
  for (let j = 0; j < WIDE; j += 1) for (let i = 0; i < WIDE; i += 1) {
    const from = j * WIDE + i;
    if (CUT_BY[from] === 0) continue;
    let n = 1;
    QUEUE[0] = from;
    FOUND[from] = 1;
    for (let q = 0; q < n; q += 1) {
      const x = QUEUE[q] % WIDE, y = (QUEUE[q] / WIDE) | 0;
      for (let v = Math.max(0, j - REACHES, y - 1); v <= Math.min(WIDE - 1, j + REACHES, y + 1); v += 1) for (let u = Math.max(0, i - REACHES, x - 1); u <= Math.min(WIDE - 1, i + REACHES, x + 1); u += 1) {
        const k = v * WIDE + u;
        if (CUT_BY[k] === 0 || FOUND[k] === 1) continue;
        FOUND[k] = 1;
        QUEUE[n++] = k;
      }
    }
    for (let q = 0; q < n; q += 1) FOUND[QUEUE[q]] = 0;
    SPREAD[from] = n >= LONG ? 1 : 2;
  }
  // (Taken out for two samples round, but not where a longer one passes.)
  for (let j = 0, o = 0; j < WIDE; j += 1) for (let i = 0; i < WIDE; i += 1, o += SAYS) {
    if (at[o + 1] <= 0) continue;
    let short = 9, long = 9;
    for (let y = Math.max(0, j - 2); y <= Math.min(WIDE - 1, j + 2); y += 1) for (let x = Math.max(0, i - 2); x <= Math.min(WIDE - 1, i + 2); x += 1) {
      const is = SPREAD[y * WIDE + x];
      if (is === 0) continue;
      const d = Math.sqrt((x - i) * (x - i) + (y - j) * (y - j));
      if (is === 1 && d < long) long = d;
      if (is === 2 && d < short) short = d;
    }
    if (short < long) { at[o + 1] = 0; at[o + 2] = 0; }
  }
}
/** The places round one that say whether it stands alone: 0.005 to 0.006 radii off. */
const ROUND = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]] as const;
/** The tile in hand and the eight round it, where they lie on one face and are as fine: then its margin is read straight off theirs, sample by sample (null: the long way round, over the face's edge). */
const BESIDE: (Tile | null)[] = new Array<Tile | null>(9).fill(null);
const ROUGH = { is: false };
function about(wt: WorldTiles, t: Tile, frame: number): void {
  ROUGH.is = false;
  for (let n = 0; n < 9; n += 1) {
    const a = t.a0 + ((n % 3) - 0.5) * t.side, b = t.b0 + (((n / 3) | 0) - 0.5) * t.side;
    const q = n === 4 ? t : a < -1 || b < -1 || a > 1 || b > 1 ? null : finest(wt, t.face, a, b, t.level, frame);
    if (q !== null && q.level < t.level) ROUGH.is = true;
    BESIDE[n] = q !== null && q.level === t.level && q.face === t.face ? q : null;
  }
}
const besideAt = (x: number, y: number): Tile | null => BESIDE[(y < 0 ? 0 : y > TILE - 1 ? 6 : 3) + (x < 0 ? 0 : x > TILE - 1 ? 2 : 1)];
function wetIn(wt: WorldTiles, t: Tile, x: number, y: number, family: Uint8Array, frame: number, clock: number): number {
  const steps = TILE - 1, by = besideAt(x, y);
  let q = t, u = x, v = y;
  if (by !== null) { q = by; u = x - ((x < 0 ? -1 : x > steps ? 1 : 0) * steps); v = y - ((y < 0 ? -1 : y > steps ? 1 : 0) * steps); }
  else if (x < 0 || y < 0 || x >= TILE || y >= TILE) {
    facePoint(t.face, t.a0 + (x / (TILE - 1)) * t.side, t.b0 + (y / (TILE - 1)) * t.side, P);
    faceOf(P[0], P[1], P[2]);
    q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
    u = Math.min(TILE - 1, Math.max(0, Math.round(((FA[1] - q.a0) / q.side) * (TILE - 1))));
    v = Math.min(TILE - 1, Math.max(0, Math.round(((FA[2] - q.b0) / q.side) * (TILE - 1))));
  }
  const kind = family[kindsOf(wt, q, frame, clock)[v * TILE + u]];
  return WATER[kind] === 1 && kind % BIOMES !== BIOME.SEA_ICE ? 1 : 0;
}
/** Where water lies on the map and HALF samples past it; whether there is any. (All of it asked: looked for here and there, one tile knew of a pond and the next didn't, and the steps ended along the line between them.) */
function readWater(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number): boolean {
  let any = 0;
  for (let j = 0, k = 0; j < SIDE; j += 1) for (let i = 0; i < SIDE; i += 1, k += 1) any |= WET_AT[k] = wetIn(wt, t, i - HALF, j - HALF, family, frame, clock);
  return any === 1;
}
const G2 = 2, OFF = 28, GN = (TILE - 1 + 2 * OFF) / G2 + 1;
const HG = new Float32Array(GN * GN), HS = new Float32Array(GN * GN), HR = new Float32Array(GN * GN), HL = new Uint8Array(GN * GN), HW = new Uint8Array(GN * GN);
const RAN = new Float32Array(WIDE * WIDE * 2);
const over3 = (A: Float32Array): void => {
  HR.set(A);
  for (let j = 1; j < GN - 1; j += 1) for (let i = 1; i < GN - 1; i += 1) { const k = j * GN + i; A[k] = (4 * HR[k] + 2 * (HR[k - 1] + HR[k + 1] + HR[k - GN] + HR[k + GN]) + HR[k - GN - 1] + HR[k - GN + 1] + HR[k + GN - 1] + HR[k + GN + 1]) / 16; }
};
const inG = (A: Float32Array, x: number, y: number): number => {
  const u = Math.min(GN - 1.001, Math.max(0, (x + OFF) / G2)), v = Math.min(GN - 1.001, Math.max(0, (y + OFF) / G2)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i;
  return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + GN] * (1 - a) + A[k + GN + 1] * a) * b;
};
const cellG = (x: number, y: number): number => Math.min(GN - 1, Math.max(0, Math.round((y + OFF) / G2))) * GN + Math.min(GN - 1, Math.max(0, Math.round((x + OFF) / G2)));
const sharp = (v: number): number => smooth(0.2, 0.75, v);
/** How far a walk may go (samples: 0.05 radii), and its stride. */
const FAR = 25, STRIDE = 1;
const AT_END = { x: 0, y: 0, h: 0, wet: false, there: false };
/** From x, y (its height h) up or down the land until height to is met, water, or the way is spent; what is climbed on steep ground on the way. */
function walk(x: number, y: number, h: number, to: number, soft: number[], loose: number[]): number {
  const up = to > h ? 1 : -1;
  let got = 0;
  AT_END.wet = AT_END.there = false; AT_END.x = x; AT_END.y = y;
  for (let n = 0; n < FAR / STRIDE; n += 1) {
    const gx = inG(HG, x + 1, y) - inG(HG, x - 1, y), gy = inG(HG, x, y + 1) - inG(HG, x, y - 1), g = Math.hypot(gx, gy);
    if (g < 1e-6) break;
    x += (up * gx * STRIDE) / g; y += (up * gy * STRIDE) / g;
    const k = cellG(x, y), next = inG(HG, x, y);
    if (HW[k] === 1) { AT_END.wet = true; x = AT_END.x; y = AT_END.y; break; }
    let d = (next - h) * up;
    if (d <= 0) break;
    const met = (next - to) * up >= 0;
    if (met) d = (to - h) * up;
    const lim = HL[k] === 1 ? loose : soft;
    got += d * smooth(lim[0], lim[1], inG(HS, x, y));
    h = next; AT_END.x = x; AT_END.y = y;
    if (met) { AT_END.there = true; break; }
  }
  AT_END.x = x; AT_END.y = y; AT_END.h = h;
  return got;
}
const NO_KINDS = new Uint8Array(0);
function climbs(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number, at: Float32Array, soft: number[], loose: number[]): void {
  const steps = TILE - 1;
  let last: Tile | null = null, kinds: Uint8Array = NO_KINDS;
  for (let j = 0, k = 0; j < GN; j += 1) for (let i = 0; i < GN; i += 1, k += 1) {
    const x = i * G2 - OFF, y = j * G2 - OFF;
    let q: Tile = t, u = x, v = y;
    const by = x >= -steps && y >= -steps && x <= 2 * steps && y <= 2 * steps ? besideAt(x, y) : null;
    if (by !== null) { q = by; u = x - (x < 0 ? -1 : x > steps ? 1 : 0) * steps; v = y - (y < 0 ? -1 : y > steps ? 1 : 0) * steps; }
    else if (x < 0 || y < 0 || x > steps || y > steps) {
      facePoint(t.face, t.a0 + (x / steps) * t.side, t.b0 + (y / steps) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      u = Math.min(steps, Math.max(0, Math.round(((FA[1] - q.a0) / q.side) * steps)));
      v = Math.min(steps, Math.max(0, Math.round(((FA[2] - q.b0) / q.side) * steps)));
    }
    if (q !== last) { last = q; kinds = kindsOf(wt, q, frame, clock); }
    const n = v * TILE + u, kind = family[kinds[n]], own = kind % BIOMES;
    HG[k] = Math.max(0, q.height[n]);
    HS[k] = Math.hypot(q.slope[n * 3], q.slope[n * 3 + 1], q.slope[n * 3 + 2]);
    HW[k] = WATER[kind] === 1 && own !== BIOME.SEA_ICE ? 1 : 0;
    HL[k] = LOOSE.has(own) ? 1 : 0;
  }
  over3(HG); over3(HS);
  const half = GREAT / 2, from = REACH - 2, to = REACH + TILE + 1;
  // (At every second sample, sides and all: how far a wall stands goes slowly along it. Between them the middle, further on.)
  for (let j = from; j <= to; j += 2) for (let i = from; i <= to; i += 2) {
    const k = j * WIDE + i, o = k * SAYS;
    RAN[k * 2] = RAN[k * 2 + 1] = 0;
    let x = i - REACH, y = j - REACH;
    const s = at[o], m = (Math.floor(s / GREAT) + 0.5) * GREAT, wetHere = HW[cellG(x, y)] === 1;
    // To the wall itself (or the water before it).
    let h = inG(HG, x, y);
    if (wetHere) { RAN[k * 2] = -1; continue; }
    {
      walk(x, y, h, m, soft, loose);
      if (!AT_END.there && !AT_END.wet) continue;
      x = AT_END.x; y = AT_END.y; h = AT_END.wet ? Math.max(m, AT_END.h) : m;
    }
    const near = AT_END.wet;
    let lift = 0, drop = 0;
    for (let v = Math.round(y) - 1; v <= Math.round(y) + 1; v += 1) for (let u = Math.round(x) - 1; u <= Math.round(x) + 1; u += 1) {
      const e = (Math.min(WIDE - 1, Math.max(0, v + REACH)) * WIDE + Math.min(WIDE - 1, Math.max(0, u + REACH))) * SAYS;
      lift = Math.max(lift, at[e + 1]); drop = Math.max(drop, at[e + 2]);
    }
    if (lift <= 0 && drop <= 0) continue;
    const base = near ? Math.min(half, Math.max(0, h - m)) : 0;
    RAN[k * 2] = sharp(lift) * Math.min(1, (base + (h >= m + half ? 0 : walk(x, y, h, m + half, soft, loose))) / half);
    RAN[k * 2 + 1] = sharp(drop) * Math.min(1, walk(x, y, h, m - half, soft, loose) / half);
  }
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) {
    if (((i | j) & 1) === 0) continue;
    const k = j * WIDE + i, a = i & 1, b = (j & 1) * WIDE;
    // (Water where the land says water; else by those of its neighbours that are land.)
    if (HW[cellG(i - REACH, j - REACH)] === 1) { RAN[k * 2] = -1; RAN[k * 2 + 1] = 0; continue; }
    let up = 0, down = 0, n = 0;
    for (let c = 0; c < 4; c += 1) { const q = (k + (c & 1 ? a : -a) + (c & 2 ? b : -b)) * 2; if (RAN[q] < 0) continue; up += RAN[q]; down += RAN[q + 1]; n += 1; }
    RAN[k * 2] = n > 0 ? up / n : 0;
    RAN[k * 2 + 1] = n > 0 ? down / n : 0;
  }
  // (A wall that would stand under a third of a step is none, and it is whole as it is from three fifths up: lower ones ran over the plains as kerbs and ropes, everywhere of one height.)
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) {
    const k = j * WIDE + i;
    if (RAN[k * 2] < 0) continue;
    const least = smooth(0.3, 0.6, (RAN[k * 2] + RAN[k * 2 + 1]) / 2);
    RAN[k * 2] *= least;
    RAN[k * 2 + 1] *= least;
  }
  // (Over the water beside it a step stands as on its bank.)
  for (let pass = 0; pass < 2; pass += 1) {
    for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; SPREAD[k] = RAN[k * 2]; }
    for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) {
      const k = j * WIDE + i;
      if (SPREAD[k] >= 0) continue;
      const m = Math.max(i > from ? SPREAD[k - 1] : -1, i < to ? SPREAD[k + 1] : -1, j > from ? SPREAD[k - WIDE] : -1, j < to ? SPREAD[k + WIDE] : -1);
      RAN[k * 2] = m;
    }
  }
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; if (RAN[k * 2] < 0) RAN[k * 2] = 0; }
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; at[k * SAYS + 1] = RAN[k * 2]; at[k * SAYS + 2] = RAN[k * 2 + 1]; }
}
/** Which block of the rock a place lies in: a number of its own, -1 to 1. */
export function blockAt(x: number, y: number, z: number): number {
  const n = 170, u = x * n, v = y * n, w = z * n, i0 = Math.floor(u), j0 = Math.floor(v), k0 = Math.floor(w);
  let one = 9, id = 0;
  for (let k = k0 - 1; k <= k0 + 1; k += 1) for (let j = j0 - 1; j <= j0 + 1; j += 1) for (let i = i0 - 1; i <= i0 + 1; i += 1) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    const a = i + (h & 255) / 255 - u, b = j + ((h >>> 8) & 255) / 255 - v, c = k + ((h >>> 16) & 255) / 255 - w, d = a * a + b * b + c * c;
    if (d < one) { one = d; id = ((h >>> 24) & 255) / 127.5 - 1; }
  }
  return id;
}
/** Which piece of a stepped slope a height lies on: even, the ledge of that step (half of it); odd, the wall over it. */
export function pieceAt(side: number): number {
  const s = side > 0 ? side : 0, n = Math.floor(s / GREAT), r = s - n * GREAT;
  return 2 * n + (r >= GREAT / 2 - HALF_WALL ? 1 : 0) + (r >= GREAT / 2 + HALF_WALL ? 1 : 0);
}
/** Where one of them ends and the next begins (the cut over piece k). */
export const cutOver = (k: number): number => ((k >> 1) + 0.5) * GREAT + ((k & 1) === 0 ? -HALF_WALL : HALF_WALL);
/** How much higher a place stands than its land, on piece `k`: `side` its height by the one map, `up` and `down` how far a step stands there that lifts it or lets it down. */
export function standsOver(k: number, side: number, up: number, down: number): number {
  const s = side > 0 ? side : 0, n = k >> 1;
  const half = GREAT / 2 - HALF_WALL;
  if ((k & 1) === 0) { const e = n * GREAT - s; return e > 0 ? Math.max(0, e - half * (1 - up)) : Math.min(0, e + half * (1 - down)); }
  const t = Math.min(1, Math.max(0, (s - (n + 0.5) * GREAT) / (2 * HALF_WALL) + 0.5));
  return -half * down * (1 - t) + half * up * t;
}
/** How far up its wall a place on it lies (0 its foot, 1 its lip). */
export const upWall = (k: number, side: number): number => Math.min(1, Math.max(0, (side - ((k >> 1) + 0.5) * GREAT) / (2 * HALF_WALL) + 0.5));
/**
 * THE ROCK'S BEDS, by the world's seed, as THINK LIVING GROUND found them (`bedsOf`, Temp/living-ground/canyon.cjs on claude/laughing-tesla-a81b0e), until CANYONS' `bedAt` lands: a great hard bed after much soft rock, then a
 * low one after little, by turns, never one like the next (equal ones came out as cake). Their colour shows in a cliff alone.
 */
export type Beds = { from: number; to: number; ink: number }[];
/** A bed's inks: soft rock of two near tones by turns, a pale hard bed, a dark one. */
/** THE BEDS' DOOR: CANYONS' `bedAt` (terrain/grown/ground.ts on claude/canyons) goes in here once the lands are joined: an ink of `BED` for a place of the rock so high, or -1, no bed there. Null: the list below. */
export const ROCK: { bedAt: ((world: World, x: number, y: number, z: number, height: number) => number) | null } = { bedAt: null };
export const BED = { soft: 0, other: 1, pale: 2, dark: 3 };
const lists = new Map<number, { beds: Beds; all: number }>();
export function bedsOf(seed: number): { beds: Beds; all: number } {
  let list = lists.get(seed);
  if (list === undefined) {
    const roll = (k: number, n: number): number => { let h = Math.imul(seed ^ (k * 7919 + n * 104729), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
    const beds: Beds = [];
    let at = 0;
    for (let k = 0; k < 6; k += 1) {
      const great = k % 2 === 0, soft = great ? 0.1 + 0.06 * roll(k, 1) : 0.05 + 0.04 * roll(k, 1), hard = great ? 0.034 + 0.016 * roll(k, 2) : 0.008 + 0.006 * roll(k, 2);
      beds.push({ from: at, to: at + soft, ink: k % 2 === 0 ? BED.soft : BED.other }, { from: at + soft, to: at + soft + hard, ink: roll(k, 3) < 0.5 ? BED.pale : BED.dark });
      at += soft + hard;
    }
    list = { beds, all: at };
    lists.set(seed, list);
  }
  return list;
}
