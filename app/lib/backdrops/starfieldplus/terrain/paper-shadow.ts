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
import { DISSOLVE, FA, TILE, faceOf, facePoint, footprintAt, type Casts, type Tile, type WorldTiles } from './tiles';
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
export const CAST_MS = 0.35;
/** ...and where all there is in view has its shadows and only the sun has gone on. */
const AGAIN_MS = 0.15;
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

/**
 * The tile whose shadows are being worked out, row by row, over as many pictures as it takes; its old ones are drawn until the new are whole. (One tile costs more than a picture's whole
 * share: done at a go, it was the slowest picture in twenty.)
 */
type Work = { wt: WorldTiles; t: Tile; on: Casts; born: number; row: number; out: Float32Array; sx: number; sy: number; sz: number; rough: boolean; any: boolean };
let work: Work | null = null;
/** One row of it more. */
function castRow(w: Work, family: Uint8Array, frame: number, clock: number): void {
  const { wt, t, row: j, out, sx, sy, sz } = w;
  LAST.tile = t;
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
        // (Nothing out there can stand higher over here than what is found already.)
        if (HIGHEST - d * fall <= most) break;
        const px = x + tx * d;
        const py = y + ty * d;
        const pz = z + tz * d;
        faceOf(px, py, pz);
        // (Farther off, coarser ground: a step passes over nothing of it.)
        const level = t.level - Math.max(0, 30 - Math.clz32((d * 0.6) / fp));
        const want = level < 0 ? 0 : level;
        const h = heightIn(wt, LAST.tile as Tile, FA[0], FA[1], FA[2], want, family, frame, clock);
        if ((LAST.tile as Tile).level < want) w.rough = true;
        const s = (h < 0 ? 0 : h) - d * fall;
        if (s > most) most = s;
      }
      out[k] = most;
      if (most > here) w.any = true;
  }
  w.row += 1;
}
/** The highest any ground stands (heights; the tallest peaks are near 1). */
const HIGHEST = 1.6;

const stale = (t: Tile, c: Casts, sx: number, sy: number, sz: number, clock: number): number => {
  const s = c.castSun;
  if (c.cast === null || s === null) return 2;
  if (c.castRough && c.castTries < 4 && clock - c.castAt > 0.7) return 1;
  const went = Math.abs(s[0] - sx) + Math.abs(s[1] - sy) + Math.abs(s[2] - sz);
  if (went <= SUN_WENT) return 0;
  // (How far that moved a shadow's end, against the places they are kept at: more for a low sun, and less told on a wide tile. Under a quarter of a place is under a cell.)
  facePoint(t.face, t.a0 + t.side / 2, t.b0 + t.side / 2, P);
  const mu = Math.max(LOWEST, P[0] * sx + P[1] * sy + P[2] * sz - t.side * 0.5);
  return went > Math.min(SUN_WENT_MOST, (WORTH * t.side * mu * mu) / SPAN) ? 1 : 0;
};
/** ...never more than this, and how much of it a place's width allows. */
const SUN_WENT_MOST = 0.03;
const WORTH = 5;

const QUEUE: Tile[] = [];
/** The tiles in view (and their parents) that want their shadows worked out, as many as `ms` allows: those with none first, the coarsest of them first. */
export function castSome(wt: WorldTiles, seen: readonly Tile[], sx: number, sy: number, sz: number, clock: number, ms: number, now: () => number, family: Uint8Array, frame: number, /** Whose shadows a tile has, where that is not the sun's (THE NEW GROUND, piece E: by night a moon's). */ whose: ((t: Tile) => { x: number; y: number; z: number } | null) | null = null, /** Which of a tile's shadows these are. */ of: (t: Tile) => Casts = (t) => t): void {
  const old = (t: Tile): number => { const o = whose === null ? null : whose(t); return o === null ? stale(t, of(t), sx, sy, sz, clock) : stale(t, of(t), o.x, o.y, o.z, clock); };
  // (Begun on another world, or on ground baked again since: dropped.)
  if (work !== null && (work.wt !== wt || work.born !== work.t.born)) work = null;
  QUEUE.length = 0;
  for (const t of seen) if (old(t) > 0) QUEUE.push(t);
  if (QUEUE.length === 0 && work === null) return;
  QUEUE.sort((p, q) => (of(p).cast === null ? 0 : 1) - (of(q).cast === null ? 0 : 1) || p.level - q.level || of(p).castAt - of(q).castAt);
  // (Nothing without any: no hurry.)
  const most = work !== null && work.on.cast === null || (QUEUE.length > 0 && of(QUEUE[0]).cast === null) ? ms : Math.min(ms, AGAIN_MS);
  const from = now();
  let next = 0;
  for (;;) {
    if (work === null) {
      while (next < QUEUE.length && old(QUEUE[next]) === 0) next += 1;
      if (next >= QUEUE.length) break;
      const t = QUEUE[next];
      next += 1;
      const o = whose === null ? null : whose(t);
      work = { wt, t, on: of(t), born: t.born, row: 0, out: spare ?? new Float32Array(CASTS * CASTS), sx: o?.x ?? sx, sy: o?.y ?? sy, sz: o?.z ?? sz, rough: false, any: false };
      spare = null;
    }
    castRow(work, family, frame, clock);
    if (work.row === CASTS) {
      const { on: t, out, rough, any } = work;
      const first = t.cast === null;
      spare = t.cast;
      t.cast = out;
      t.castAny = any;
      t.castRough = rough;
      t.castSun = [work.sx, work.sy, work.sz];
      if (first) t.castBorn = clock;
      t.castAt = clock;
      t.castTries = rough ? t.castTries + 1 : 0;
      work = null;
    }
    if (now() - from >= most) break;
  }
  QUEUE.length = 0;
}
/** The old shadows of the last tile done: the next one's are written there. */
let spare: Float32Array | null = null;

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
