/**
 * THE DARK BETWEEN GALAXIES (docs/lanes/dark-between/BRIEF.md; Luke, 2026-12-24: "the universe doesnt yet feel to scale"). From the map's
 * deepest zoom to a galaxy's own far end the picture narrowed some 500 times in ONE roll of the wheel, and nothing said so.
 *
 * With `BETWEEN.on`, one zoom (`cam.z`) goes on for as far as it is, a roll at a time. Up to `BETWEEN.from` the map is as it was. From there a
 * galaxy's PLACE goes on spreading with the zoom, and its SIZE is held, so the map thins to one mark in the dark; once the picture is so narrow that
 * the mark is the galaxy's true width, it grows with the zoom, into the far end of its own sky, which stands at the very width it always had.
 *
 * Two numbers for a galaxy, then: the zoom its place is at (as `lift.ts` has it), and that times its `shareOf`: the zoom it is drawn at, 48 at its own
 * far end, whatever its kind and the screen. What is farther than the one you cross to is that much smaller, and fewer of them show.
 *
 * PORTABLE: pure, no clock, no state. `sim.ts` hands in what it knows.
 */
export const BETWEEN = {
  /** The one switch. */
  on: false,
  /** How many rolls more there are between the map and a galaxy than there were (Luke's, by eye): `Infinity`, every one of them, so that no roll narrows the picture by more than 1.25; with fewer each goes farther. */
  rolls: Infinity,
  /** The zoom sizes are held from. */
  from: 8,
  /** By this zoom the threads and what light they bend are gone. */
  threads: 260,
  /** The far galaxies painted behind the web never look nearer than at this zoom. */
  behind: 14,
  /** What is left of the galaxies round about, deep in the dark: how many, and how bright. */
  left: 0.16,
  dim: 0.55,
  /** The glow that comes up round the one you cross to: how far (cells), and how thick at its middle. */
  glow: { reach: 13, light: 0.34 },
  /**
   * The small galaxies about a great one, which the map is too coarse to show: how many, how far off the nearest and the farthest are (light-years: the
   * Magellanic Clouds, a near cluster), how wide one is, the least it is drawn (its half, in cells), its light. Each parts from the great one's own light as the
   * picture narrows, and slides out over the edge: about one a roll, so that every roll of the crossing has something new.
   */
  kin: { many: 27, near: 170_000, far: 24_000_000, half: 7_000, least: 0.9, light: 0.85 },
};

/** The dark as one picture has it: the share sizes are held at, each galaxy's own (by its trait), the zoom the picture reads. */
export type Dark = { readonly hold: number; readonly own: Float64Array; readonly traits: Uint16Array; readonly seen: number; /** Cells to a light-year at zoom 1. */ readonly perLy: number };

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => clamp01(v) ** 2 * (3 - 2 * clamp01(v));

/** The share of its place's zoom everything is drawn at, held: 1 on the map. */
export const holdAt = (seen: number): number => (!BETWEEN.on || seen <= BETWEEN.from ? 1 : BETWEEN.from / seen);

/** How far into the dark a zoom is, 0 on the map to 1 (some 90 times narrower): what thins, thins by this. */
export const deepIn = (seen: number): number => (!BETWEEN.on ? 0 : smooth(Math.log(seen / BETWEEN.from) / Math.log(90)));

/** The zoom the web's threads thin by: as it was on the map, gone (`gone`: the zoom they always went at) by `BETWEEN.threads`. */
export function threadZoom(seen: number, gone: number): number {
  if (!BETWEEN.on || seen <= BETWEEN.from) return seen;
  return BETWEEN.from * (seen / BETWEEN.from) ** (Math.log(gone / BETWEEN.from) / Math.log(BETWEEN.threads / BETWEEN.from));
}

/** The zoom the painted far galaxies are at: they are a long way behind, so they stop growing. */
export const behindZoom = (zoom: number): number => (!BETWEEN.on || zoom <= BETWEEN.from ? zoom : 1 / (1 / zoom + (1 - BETWEEN.from / zoom) / BETWEEN.behind));

/** A galaxy's share of the picture's light and whether it shows at all, 0 to 1: `off` is its own zoom over the picture's (1: as near as the one crossed to). */
export function farLight(i: number, off: number, seen: number): number {
  const deep = deepIn(seen);
  if (deep <= 0 || off >= 0.8) return 1;
  // (Far off only: what is hardly farther than the one you cross to is going out over the edges by itself.)
  const far = smooth((0.8 - off) / 0.5) * deep;
  const luck = ((Math.imul(i + 1, 2654435761) >>> 0) % 1024) / 1024;
  const most = 1.12 - (1.12 - BETWEEN.left) * far;
  return clamp01((most - luck) / 0.12) * (1 - BETWEEN.dim * far);
}

/** One small galaxy about a great one: where (light-years from it, across and down), how wide against the others, how warm (0 to 1). */
export type Kin = { readonly x: number; readonly y: number; readonly size: number; readonly warm: number };
const KIN = new Map<number, readonly Kin[]>();
const dice = (seed: number, n: number): number => {
  let v = Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(n + 0x3c6ef372, 0x85ebca6b);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
};
/** The small galaxies about the one of this seed: dealt once, evenly by equal ratios of their distance, the same for everybody. */
export function kinOf(seed: number): readonly Kin[] {
  let kin = KIN.get(seed);
  if (kin !== undefined) return kin;
  const { many, near, far } = BETWEEN.kin;
  kin = Array.from({ length: many }, (_, n) => {
    const off = near * (far / near) ** ((n + 0.5 * (dice(seed, 5 * n) - 0.5)) / (many - 1));
    // (Each a good way round from the last, so they never leave in a line.)
    const turn = (n * 0.382 + 0.16 * dice(seed, 5 * n + 1) + dice(seed, 9999)) * 2 * Math.PI;
    return { x: Math.cos(turn) * off, y: Math.sin(turn) * off, size: 0.6 + 0.8 * dice(seed, 5 * n + 2), warm: dice(seed, 5 * n + 3) };
  });
  if (KIN.size > 400) KIN.clear();
  KIN.set(seed, kin);
  return kin;
}

/** How many rolls' worth of 1.25 a roll is from `from` on, where the deepest zoom is `most` of them: 1 with all of them given. */
export function strideOf(most: number, step: number, was: number): number {
  if (!BETWEEN.on || !Number.isFinite(BETWEEN.rolls)) return 1;
  const all = Math.log(most / BETWEEN.from) / Math.log(step);
  const had = Math.log(was / BETWEEN.from) / Math.log(step);
  return Math.max(1, all / (had + BETWEEN.rolls));
}

/** The zoom `by` times nearer, a roll in the dark going `stride` of them; back again by the same road. */
export function rolledTo(z: number, by: number, stride: number): number {
  if (stride === 1) return z * by;
  const from = Math.log(BETWEEN.from);
  const road = (v: number): number => (v <= from ? v : from + (v - from) / stride);
  const at = road(Math.log(z)) + Math.log(by);
  return Math.exp(at <= from ? at : from + (at - from) * stride);
}
