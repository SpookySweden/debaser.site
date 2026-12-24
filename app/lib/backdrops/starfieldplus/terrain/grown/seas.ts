/**
 * THE SEAS THAT SHRINK (Luke, 2026-12-23, told that a third of the sea floor on sand worlds would fall dry: "Yes, let them"; docs/lanes/seas-that-shrink/): a sea is as large as
 * what it is paid. Here: the one switch, how far each sea has fallen (kept on the world itself, `World.seas`, so a helper's copy has it too), and the height moved by it.
 *
 * THE HEIGHT IS MOVED AND NOT THE WATER: half the code asks "is the height under 0?" for the sea, so the water stays at 0 everywhere. Of a sea that fell by `l` the floor over its last
 * water comes out dry, 0 at the water and LIP at the old shore; the land by that shore rises by as much, fading to nothing at FADE; what lies under the last water keeps its depth
 * under it. One rising curve of the height alone: water runs down where it ran down, and on over the floor.
 *
 * Imports nothing of the terrain that runs: `planet.ts` reads this file for every height, and a file that led back to it would load in a ring and take the page down. The book itself
 * (`seas-book.ts`) is handed what it asks of the world for the same reason.
 */
import type { World } from '../planet';

/** The one switch. A world keeps what it was made with (`World.seas`). OFF: Luke sees a film first. */
export const GROWN: { seas: boolean } = { seas: false };
/** The kinds whose seas are judged: those with land of their own making. */
const KINDS: ReadonlySet<World['kind']> = new Set(['temperate', 'ocean', 'desert']);
export const canShrink = (w: World): boolean => w.hasSea && KINDS.has(w.kind);

/** The year's warmth (degrees, at the sea's height) and rain (0 to 1) at a place, by the climate of the OLD seas; and that climate made in small steps. Put here by `biome.ts` as it loads (it reads `planet.ts` while it does, so `planet.ts` can't import it). */
export const CLIMATE_DOOR: { steps: ((w: World) => Generator<undefined, void>) | null; at: ((w: World, x: number, y: number, z: number) => readonly [heat: number, wet: number]) | null } = { steps: null, at: null };

/** Cells along a side of a cube's face in the seas' net, and with a rim of one round it. */
export const SEA_NET = 48;
export const RIMMED = SEA_NET + 2;
/** What is kept of each sea (`Seas.each`): how far it has fallen (heights; 0: it stands), the share of that way down at which its rim of salt begins, how many times less water it has, whether none is left (1), its greatest depth, its whole surface and what is left of it (radians squared), the place of its deepest cell. */
export const EACH = 10;
export const IS = { FELL: 0, SALT: 1, LESS: 2, GONE: 3, DEEP: 4, AREA: 5, LEFT: 6, X: 7, Y: 8, Z: 9 } as const;
/**
 * How far the seas have fallen, cell by cell with a rim round each face: `fell` by how much, `has` how much of the move a place has (1 in and round a fallen sea; a little on ponds the net doesn't know, in dry country),
 * `gone` 1 where no water is left; `of` which sea a cell is or lies beside (-1: none); `near` 1 where any of the nine cells about it is moved.
 */
export type Seas = { fell: Float32Array; has: Float32Array; gone: Float32Array; of: Int16Array; near: Uint8Array; each: Float64Array; /** How strong the sun is on this world's seas: with it their lakes are judged (lakes.ts). */ sun: number };

/** How much more the sun takes where it is warmer: the one curve set by hand. Nothing under 0 degrees, where water lies frozen. */
const TAKES = { from: 0.3, each: 0.028, least: 0.12, most: 1.6, thaws: 3 };
export const takesOf = (heat: number): number => (heat <= 0 ? 0 : (heat >= TAKES.thaws ? 1 : heat / TAKES.thaws) * Math.min(TAKES.most, Math.max(TAKES.least, TAKES.from + TAKES.each * heat)));

/** The floor's height at the old shore; and the height from which land isn't moved. */
export const LIP = 0.012;
export const FADE = 0.08;
/** Dry ground is never lower than this. */
export const DRY = 1e-4;

/** The cube's faces, as tiles.ts has them: the way each looks, and its two sides. */
export const FACES = [
  [1, 0, 0, 0, 0, -1, 0, 1, 0],
  [-1, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, -1],
  [0, -1, 0, 1, 0, 0, 0, 0, 1],
  [0, 0, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, -1, -1, 0, 0, 0, 1, 0],
] as const;
/** Which face a place is on (0), and where on it (1, 2: -1 to 1). */
export const ON_CUBE = new Float64Array(3);
export function onCube(x: number, y: number, z: number): void {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const az = z < 0 ? -z : z;
  const face = ax >= ay && ax >= az ? (x >= 0 ? 0 : 1) : ay >= az ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5;
  const n = face < 2 ? ax : face < 4 ? ay : az;
  const f = FACES[face];
  ON_CUBE[0] = face;
  ON_CUBE[1] = (x * f[3] + y * f[4] + z * f[5]) / n;
  ON_CUBE[2] = (x * f[6] + y * f[7] + z * f[8]) / n;
}
/** The rimmed net's cell a place is in. */
export function seaCell(x: number, y: number, z: number): number {
  onCube(x, y, z);
  const i = Math.min(SEA_NET - 1, Math.floor(((ON_CUBE[1] + 1) / 2) * SEA_NET));
  const j = Math.min(SEA_NET - 1, Math.floor(((ON_CUBE[2] + 1) / 2) * SEA_NET));
  return (ON_CUBE[0] * RIMMED + j + 1) * RIMMED + i + 1;
}

/** What the last `movedBy` found: 0 how far the sea there has fallen, 1 how much of the move the place has, 2 how much of its last water is gone; 3 to 5 and 6 to 8 how the first two change (x, y, z); 9 the height before the move; 10 the sea it is or lies beside (-1: none). Read straight after `sample`. */
export const FALLEN = new Float64Array(11);

/** The three fields read at a place by a smooth curve through nine cells (a quadratic spline, so no slope shows the net). False: nothing is moved there. */
export function fallAt(s: Seas, x: number, y: number, z: number, slope: boolean): boolean {
  const cell = seaCell(x, y, z);
  FALLEN[10] = s.of[cell];
  if (s.near[cell] === 0) {
    FALLEN[0] = FALLEN[1] = FALLEN[2] = 0;
    return false;
  }
  const o = ON_CUBE[0] * RIMMED * RIMMED;
  const k = cell - o;
  const i = k % RIMMED;
  const u = ((ON_CUBE[1] + 1) / 2) * SEA_NET + 0.5 - i;
  const v = ((ON_CUBE[2] + 1) / 2) * SEA_NET + 0.5 - (k - i) / RIMMED;
  const a0 = 0.5 * (0.5 - u) * (0.5 - u);
  const a1 = 0.75 - u * u;
  const a2 = 0.5 * (0.5 + u) * (0.5 + u);
  const b = [0.5 * (0.5 - v) * (0.5 - v), 0.75 - v * v, 0.5 * (0.5 + v) * (0.5 + v)];
  const c = [v - 0.5, -2 * v, v + 0.5];
  FALLEN.fill(0, 0, 9);
  let lu = 0;
  let lv = 0;
  let ku = 0;
  let kv = 0;
  for (let r = 0; r < 3; r += 1) {
    const at = cell + (r - 1) * RIMMED;
    const l = s.fell[at - 1] * a0 + s.fell[at] * a1 + s.fell[at + 1] * a2;
    const h = s.has[at - 1] * a0 + s.has[at] * a1 + s.has[at + 1] * a2;
    FALLEN[0] += l * b[r];
    FALLEN[1] += h * b[r];
    FALLEN[2] += (s.gone[at - 1] * a0 + s.gone[at] * a1 + s.gone[at + 1] * a2) * b[r];
    if (!slope) continue;
    lu += (s.fell[at - 1] * (u - 0.5) - s.fell[at] * 2 * u + s.fell[at + 1] * (u + 0.5)) * b[r];
    ku += (s.has[at - 1] * (u - 0.5) - s.has[at] * 2 * u + s.has[at + 1] * (u + 0.5)) * b[r];
    lv += l * c[r];
    kv += h * c[r];
  }
  if (slope) {
    // (From the face's plane to the ball: a place on it is (right / outward, up / outward).)
    const f = FACES[ON_CUBE[0]];
    const out = (x * f[0] + y * f[1] + z * f[2]) * (2 / SEA_NET);
    const [a, e] = [ON_CUBE[1], ON_CUBE[2]];
    for (let m = 0; m < 3; m += 1) {
      const right = (f[3 + m] - a * f[m]) / out;
      const up = (f[6 + m] - e * f[m]) / out;
      FALLEN[3 + m] = lu * right + lv * up;
      FALLEN[6 + m] = ku * right + kv * up;
    }
  }
  return FALLEN[1] > 1e-9 && FALLEN[0] > 1e-9;
}

/** How the moved height changes with the height before (0), with how far the sea fell (1) and with how much of the move the place has (2). */
export const BY = new Float64Array(3);
/** The height moved: `h` before, the sea there fallen by `l`, `k` of the move, `gone` of its last water. */
export function moved(h: number, l: number, k: number, gone: number): number {
  BY[1] = 0;
  BY[2] = 0;
  const up = LIP * k;
  if (h >= 0) {
    const t = h >= FADE ? 1 : h / FADE;
    const left = 1 - t * t * (3 - 2 * t);
    BY[0] = 1 - (up * 6 * t * (1 - t)) / FADE;
    BY[2] = LIP * left;
    return h + up * left;
  }
  if (h > -l) {
    const t = 1 + h / l;
    BY[0] = up / l;
    BY[1] = (-up * h) / (l * l);
    BY[2] = LIP * t;
    return up * t;
  }
  BY[0] = 1 - gone;
  BY[1] = 1 - gone;
  return (h + l) * (1 - gone);
}

/** A height `h` from before the move at a unit point, moved; its slope in `OUT` 1 to 3 and that of the noise ground in `RAW` turned with it. */
export function movedBy(s: Seas, x: number, y: number, z: number, h: number, slope: boolean, OUT: Float64Array, RAW: Float64Array): number {
  const is = fallAt(s, x, y, z, slope);
  FALLEN[9] = h;
  if (!is) return h;
  const to = moved(h, FALLEN[0], FALLEN[1], FALLEN[2]);
  if (slope) {
    for (let m = 0; m < 3; m += 1) {
      const more = BY[1] * FALLEN[3 + m] + BY[2] * FALLEN[6 + m];
      OUT[1 + m] = OUT[1 + m] * BY[0] + more;
      RAW[m] = RAW[m] * BY[0] + more;
    }
  }
  OUT[0] = to;
  return to;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Straight after a world's `sample`: how much the place is the floor of a sea that fell, 0 to 1 (its last water too). What the rain must not lift. */
export const floorShare = (w: World): number => {
  if (w.seas === undefined || FALLEN[1] < 0.2) return 0;
  // (Rounded: a height's last digit differs between browsers, and the land must not hang on it.)
  return Math.floor(smooth(0.2, 0.6, FALLEN[1]) * smooth(0.012, 0, FALLEN[9]) * 1024 + 0.5) / 1024;
};
