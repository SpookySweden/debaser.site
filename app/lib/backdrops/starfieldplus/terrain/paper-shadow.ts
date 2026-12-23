/**
 * PAPER LAND's long shadows (Luke, 2026-12-23: "i like long shadows"; docs/lanes/paper-land/FEEDBACK.md): each sheet throws its own outline on the sheets
 * below, from the sun that is really there: short at noon, long at evening, over several sheets, none once it has set.
 *
 * What is kept is not a shadow but HOW HIGH THE SHADOW STANDS over each place (`Tile.cast`, at places all over a tile): the most, over all the
 * ground toward the sun, of that ground's height less what the sun's ray has come down by on its way here. A sheet lying lower than that is in the
 * shade. The field runs on without a break, whatever the ground does, so it is read between its samples as the heights are; and it knows nothing of the
 * camera or of the step between sheets, so a shadow stays on the ground as the view moves and as sheets split.
 *
 * It is worked out a few tiles a picture, the coarsest first, and again when the sun has gone a little way. A tile without one yet has its parent's.
 */
import { DISSOLVE, FA, TILE, faceOf, facePoint, footprintAt, type Tile, type WorldTiles } from './tiles';
import { PLACES, sheetOf } from './paper-sheet';
import { RELIEF } from './planet';

/** The shadow's height is kept at twice as many places a side as a tile has samples, and read off the smooth ground the sheets are cut from (paper-sheet.ts). */
const CASTS = (TILE - 1) * 2 + 1;
const SPAN = CASTS - 1;
const SIDE = PLACES - 1;
/** How tall the land stands for its shadows, times its true height: the same from every height, so a shadow never grows or shrinks as the camera moves. */
const TALL = 24;
/** The lowest sun a shadow is thrown by (the sine of its height): lower, the shadows go no longer, and fade (`shadeBy`). */
const LOWEST = 0.06;
/** The steps toward the sun, each longer than the last by this much, and the tallest rise looked for (heights). */
const LONGER = 1.42;
const RISE = 0.9;
/** The sun gone this far (radians) since a tile's shadows were worked out, they are worked out again. */
const SUN_WENT = 0.004;
/** The most of a picture spent on them (milliseconds). */
export const CAST_MS = 0.6;
/** No shadow: one that stands under any ground there is. (Not a number far off: it is blended with real heights, from one tile's to the next's and from one sample to the next, and a shadow's edge must lie where the land has it.) */
const NONE = -1;

/** How strong the shadows are with the sun this high (0 to 1): going out as it sets. */
export const shadeBy = (mu: number): number => (mu <= 0.005 ? 0 : mu >= 0.07 ? 1 : (mu - 0.005) / 0.065);
/** How far a sunray comes down over a radian of ground (heights), the sun this high. */
export const fallOf = (mu: number): number => {
  const m = mu < LOWEST ? LOWEST : mu;
  return m / (Math.sqrt(Math.max(1e-4, 1 - m * m)) * RELIEF * TALL);
};

/** The height at a place of a face, off the finest tile there down to `level` that is baked. */
function heightIn(wt: WorldTiles, near: Tile, face: number, a: number, b: number, level: number, family: Uint8Array, frame: number, clock: number): number {
  let t = near;
  if (t.face !== face || t.level > level || a < t.a0 || a > t.a0 + t.side || b < t.b0 || b > t.b0 + t.side) t = wt.roots[face];
  while (t.level < level) {
    const half = t.side / 2;
    const child = t.children[(a >= t.a0 + half ? 1 : 0) + (b >= t.b0 + half ? 2 : 0)];
    if (child === null || child.asked) break;
    t = child;
  }
  LAST.tile = t;
  const H = sheetOf(wt, t, family, frame, clock).height;
  const u = ((a - t.a0) / t.side) * SIDE;
  const v = ((b - t.b0) / t.side) * SIDE;
  const i = u >= SIDE ? SIDE - 1 : u | 0;
  const j = v >= SIDE ? SIDE - 1 : v | 0;
  const x = u - i;
  const y = v - j;
  const k = j * PLACES + i;
  return (H[k] * (1 - x) + H[k + 1] * x) * (1 - y) + (H[k + PLACES] * (1 - x) + H[k + PLACES + 1] * x) * y;
}
const LAST: { tile: Tile | null } = { tile: null };
const P = new Float64Array(3);

/** One tile's shadows from the sun at (sx, sy, sz) of the planet's frame. */
export function castTile(wt: WorldTiles, t: Tile, sx: number, sy: number, sz: number, family: Uint8Array, frame: number, clock: number): void {
  const out = t.cast ?? new Float32Array(CASTS * CASTS);
  let rough = false;
  let any = false;
  LAST.tile = t;
  for (let j = 0; j < CASTS; j += 1) {
    for (let i = 0; i < CASTS; i += 1) {
      const a = t.a0 + (i / SPAN) * t.side;
      const b = t.b0 + (j / SPAN) * t.side;
      facePoint(t.face, a, b, P);
      const x = P[0];
      const y = P[1];
      const z = P[2];
      const mu = x * sx + y * sy + z * sz;
      const k = j * CASTS + i;
      if (mu < -0.02) {
        out[k] = NONE;
        continue;
      }
      const flat = 1 / Math.sqrt(Math.max(1e-6, 1 - mu * mu));
      const tx = (sx - mu * x) * flat;
      const ty = (sy - mu * y) * flat;
      const tz = (sz - mu * z) * flat;
      const fall = fallOf(mu);
      const fp = footprintAt(t.level, a, b);
      const far = RISE / fall;
      // (The ground's own height here: a shadow lower than that is none.)
      const own = heightIn(wt, t, t.face, a, b, t.level, family, frame, clock);
      const here = own < 0 ? 0 : own;
      let most = NONE;
      for (let d = fp * 0.7; ; d *= LONGER) {
        if (d > far) break;
        const px = x + tx * d;
        const py = y + ty * d;
        const pz = z + tz * d;
        faceOf(px, py, pz);
        // (Farther off, coarser ground: a step passes over nothing of it.)
        const level = t.level - Math.max(0, 30 - Math.clz32((d * 0.6) / fp));
        const want = level < 0 ? 0 : level;
        const h = heightIn(wt, LAST.tile as Tile, FA[0], FA[1], FA[2], want, family, frame, clock);
        if ((LAST.tile as Tile).level < want) rough = true;
        const s = (h < 0 ? 0 : h) - d * fall;
        if (s > most) most = s;
      }
      out[k] = most;
      if (most > here) any = true;
    }
  }
  t.cast = out;
  t.castAny = any;
  t.castSun = [sx, sy, sz];
  t.castRough = rough;
}

const stale = (t: Tile, sx: number, sy: number, sz: number, clock: number): number => {
  const s = t.castSun;
  if (t.cast === null || s === null) return 2;
  const went = Math.abs(s[0] - sx) + Math.abs(s[1] - sy) + Math.abs(s[2] - sz);
  return went > SUN_WENT ? 1 : t.castRough && t.castTries < 4 && clock - t.castAt > 0.7 ? 1 : 0;
};

const QUEUE: Tile[] = [];
/** The tiles in view (and their parents) that want their shadows worked out, as many as `ms` allows: those with none first, the coarsest of them first. */
export function castSome(wt: WorldTiles, seen: readonly Tile[], sx: number, sy: number, sz: number, clock: number, ms: number, now: () => number, family: Uint8Array, frame: number): void {
  QUEUE.length = 0;
  for (const t of seen) if (stale(t, sx, sy, sz, clock) > 0) QUEUE.push(t);
  if (QUEUE.length === 0) return;
  QUEUE.sort((p, q) => (p.cast === null ? 0 : 1) - (q.cast === null ? 0 : 1) || p.level - q.level || p.castAt - q.castAt);
  const from = now();
  for (const t of QUEUE) {
    const first = t.cast === null;
    castTile(wt, t, sx, sy, sz, family, frame, clock);
    if (first) t.castBorn = clock;
    t.castAt = clock;
    t.castTries = t.castRough ? t.castTries + 1 : 0;
    if (now() - from >= ms) break;
  }
  QUEUE.length = 0;
}

const read = (F: Float32Array, k: number, x: number, y: number): number => (F[k] * (1 - x) + F[k + 1] * x) * (1 - y) + (F[k + CASTS] * (1 - x) + F[k + CASTS + 1] * x) * y;
function castIn(t: Tile, a: number, b: number): number {
  const F = t.cast;
  if (F === null) return NONE;
  let u = ((a - t.a0) / t.side) * SPAN;
  let v = ((b - t.b0) / t.side) * SPAN;
  u = u < 0 ? 0 : u > SPAN ? SPAN : u;
  v = v < 0 ? 0 : v > SPAN ? SPAN : v;
  const i = u >= SPAN ? SPAN - 1 : u | 0;
  const j = v >= SPAN ? SPAN - 1 : v | 0;
  return read(F, j * CASTS + i, u - i, v - j);
}
/** How high the shadow stands at a place (heights), a tile's own coming in over its parent's as its ground does (`own`). */
export function castAt(t: Tile, a: number, b: number, own: number, clock: number): number {
  const p = t.parent;
  // (No shadow anywhere on it, nor on the one it comes in over.)
  if (!t.castAny && (p === null || !p.castAny)) return NONE;
  if (p === null) return castIn(t, a, b);
  const k = t.cast === null ? 0 : Math.min(own, (clock - t.castBorn) / DISSOLVE);
  if (k >= 1 || p.cast === null) return castIn(t, a, b);
  const under = castIn(p, a, b);
  return k <= 0 ? under : under + (castIn(t, a, b) - under) * k;
}
