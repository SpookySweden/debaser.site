/**
 * THE ONE DOOR TO THE LAND (LANDS TOGETHER 2, docs/lanes/lands-together-2/): for a place on a world, looked at with samples so wide apart, its height, its water (which, how deep, how wide), its kind of ground, the bed of its
 * rock and its ice. All the lands' laws have had their say by then, each once and in the order of causes; which land a place has (the world's own, the grown one, a string's island) is settled behind this door.
 *
 * It is the tiles' own reading (`tiles.ts` `readPlace`, which bakes every sample the same way): so what is said here is what is drawn there. Whoever needs the land at a place, and not a whole tile of it, asks here and nowhere
 * else: NEW GROUND's `ROCK.bedAt` is `inkOfBed`, its kinds and its water are `LAND`'s. Nothing is grown by asking: the finest land that is in answers.
 */
import { BIOME, isSea, isSeaIce, type Biome } from './biome';
import { LAID, nearIsle, onIsle } from './grown/reefs';
import { OUT, sample, type World } from './planet';
import type { RiverNet } from './rivers';
import { RIVER_LEAST, RIVER_THERE, UNDER, landUnder, readPlace } from './tiles';

/** Which water: none; a sea; a lake that is paid for, or one that ice has left; a river or an arm of a delta; what is left of a sea that shrank. */
export const WATER = { none: 0, sea: 1, lake: 2, river: 3, brine: 4 } as const;
export type Land = {
  /** Its height (heights; 0 the sea's), a water's face where one lies on it, ice and all; and its slope over the ball (x, y, z, heights a radian). */
  h: number;
  slope: Float64Array;
  /** The slope its kind goes by (radii a radian): of the land at large, without the walls its beds make. */
  steep: number;
  kind: Biome;
  /** Its water (`WATER`); how deep it is there (heights) and how wide (radians from bank to bank; a sea or a lake: 9, no bank is told); whether it is frozen. */
  water: number;
  deep: number;
  wide: number;
  frozen: boolean;
  /** How far off the middle of the nearest river runs (radians; 9: none near), in it or not. */
  river: number;
  /** How thick ice lies (heights); and how far out from the middle of a tongue of it (1: the edge; 9: in none). */
  ice: number;
  tongue: number;
  /** Whether its land is grown (rain, and all that comes of it), or the world's own. */
  grown: boolean;
};
export const LAND: Land = { h: 0, slope: new Float64Array(3), steep: 0, kind: BIOME.DEEP, water: 0, deep: 0, wide: 0, frozen: false, river: 9, ice: 0, tongue: 9, grown: false };

/** LAND WITHOUT WATER: while a world's new land is the one that is shown, it answers here in the old one's place (`../../land-for-all-door.ts`), into the `Land` it is given; false: that place or world isn't its. Null: today's ground is what is shown. */
export const SHOWN: { land: ((w: World, x: number, y: number, z: number, wide: number, to: Land) => boolean) | null } = { land: null };
const THERE: Land = { ...LAND, slope: new Float64Array(3) };
/** Whether the shown land has something to say of a place. */
export const shownAt = (w: World, x: number, y: number, z: number, wide: number): boolean => SHOWN.land !== null && SHOWN.land(w, x, y, z, wide, THERE);

/** A lake is so deep this far in from its shore (`UNDER` 16, 0.5 and more in its middle), and a river so deep for each radian of its width: nobody carves either, but the picture's shallows go by it. */
const LAKE_FALLS = 0.12;
const RIVER_FALLS = 9;

/** The land at a unit point, looked at with samples `wide` radians apart, into `LAND` (or `to`). `net`: today's rivers, for a world whose land is not grown. */
export function landAt(w: World, x: number, y: number, z: number, wide: number, net: RiverNet | null = null, to: Land = LAND): Land {
  if (SHOWN.land !== null && SHOWN.land(w, x, y, z, wide, to)) return to;
  RIVER_THERE.lake = RIVER_THERE.river = RIVER_THERE.width = 0;
  const t = readPlace(w, x, y, z, wide, net);
  const kind = t.biome[0] as Biome;
  const h = t.height[0];
  for (let n = 0; n < 3; n += 1) to.slope[n] = t.slope[n];
  to.h = h;
  to.kind = kind;
  to.steep = t.biomeSlope[0] < 0 ? -t.biomeSlope[0] : t.biomeSlope[0];
  if (w.eight) to.steep /= 3;
  to.grown = landUnder.on;
  to.ice = to.grown ? UNDER[7] : 0;
  to.tongue = to.grown && UNDER[10] > 0 ? UNDER[11] : 9;
  to.river = to.grown ? UNDER[4] : 9;
  to.frozen = isSeaIce(kind);
  to.water = WATER.none;
  to.deep = 0;
  to.wide = 0;
  if (!isSea(kind)) return to;
  to.wide = 9;
  if (kind === BIOME.BRINE || kind === BIOME.BRINE_DEEP) {
    to.water = WATER.brine;
    to.deep = h < 0 ? -h : 0;
  } else if (h < 0) {
    to.water = WATER.sea;
    to.deep = -h;
  } else if (to.grown && UNDER[16] > 0) {
    to.water = WATER.lake;
    to.deep = LAKE_FALLS * (UNDER[16] < 0.5 ? UNDER[16] * 2 : 1);
  } else if (to.grown && UNDER[9] > 0) {
    to.water = WATER.lake;
    to.deep = UNDER[9] > UNDER[0] ? UNDER[9] - UNDER[0] : 0;
  } else if (to.grown) {
    // (No thinner than it is drawn.)
    to.water = WATER.river;
    to.wide = 2 * Math.max(UNDER[5], wide * RIVER_LEAST);
    to.deep = RIVER_FALLS * UNDER[5];
  } else if (RIVER_THERE.lake > 0.5) {
    to.water = WATER.lake;
    to.deep = LAKE_FALLS;
  } else {
    to.water = RIVER_THERE.river > 0 ? WATER.river : WATER.sea;
    if (to.water === WATER.river) {
      to.wide = RIVER_THERE.width;
      to.deep = RIVER_THERE.carve;
    }
  }
  return to;
}

/** The height alone (no kind, no water): much cheaper, for whoever goes over many places. Its slope is left in `OUT`, where `sample` leaves it. */
export function heightOf(w: World, x: number, y: number, z: number, wide: number, slope: boolean): number {
  if (shownAt(w, x, y, z, wide)) {
    if (slope) for (let n = 0; n < 3; n += 1) OUT[n + 1] = THERE.slope[n];
    return (OUT[0] = THERE.h);
  }
  if (landUnder.read === null || !landUnder.read(w, x, y, z, wide)) return sample(w, x, y, z, wide, slope);
  // (A string's island keeps its own shape: tiles.ts `placeIn`.)
  if (w.reefs !== undefined && nearIsle(w.reefs, x, y, z)) {
    LAID[0] = 0;
    const own = sample(w, x, y, z, wide, slope);
    if (onIsle(w)) return own;
  }
  // (ICE: a lake's face is level, and as high as it stands.)
  const lake = UNDER[9] > 0 && UNDER[0] > 0 && UNDER[0] < UNDER[9];
  if (slope) for (let n = 1; n < 4; n += 1) OUT[n] = lake ? 0 : UNDER[n];
  return lake ? UNDER[9] : UNDER[0];
}

/** The bed of the rock that comes to light at a place (CANYONS IN BEDS): one of four inks, hard or soft, how bare the rock lies, how far its beds stand out in the ground. Null: none there. */
export const rockAt = (w: World, x: number, y: number, z: number, wide: number): { ink: number; hard: boolean; bare: number; shows: number } | null => (landUnder.bed === null ? null : landUnder.bed(w, x, y, z, wide));

/** For NEW GROUND's `ROCK.bedAt` (`ground-great.ts`), as it asks today: which of its inks (0 soft, 1 the other soft one, 2 pale, 3 dark) a place of the rock has at a height, or -1, no bed there. The height is the one on the wall it draws. */
export function inkOfBed(w: World, x: number, y: number, z: number, height: number): number {
  const bed = landUnder.bed === null ? null : landUnder.bed(w, x, y, z, 0, height);
  return bed === null || bed.bare <= 0 ? -1 : (bed.hard ? 2 : 0) + (bed.ink & 1);
}
