/**
 * WHAT IS AT A PLACE of the grown land, looked at with a certain fineness: its height, its water, how much rain. The finest land that is kept there and that the
 * eye can use answers; where it is not in yet, the one before it does, and the whole world's coarse land always can. Nothing is grown by asking.
 *
 * It is the land as the rain left it, whose water and `up` go with it: the canyons' cuts and the beds in the rock (`strata.ts`) come after it, and are in what the tiles hold (`ground.ts`).
 *
 * Who lives there is asked afterwards (`grown/life.ts`): warmth, rain, the height over the water and how much water comes by are handed on for it.
 */
import { FINEST, KEEPS, SIZE, WHO, netAt, onNet, whoAt } from './ball';
import { clamp, read, smooth } from './grid';
import { EVERY, LINES, SKIES, UPS, type Land, type Piece } from './pieces';

/** The answer, read straight after `landAt`. */
export type Place = {
  /** Its height (the world's heights: 0 the sea's); sea is where it is 0 or less, as deep as it is under. */
  h: number;
  /** How far inside a river it is (radians; under 0: that far outside, down to what a piece's lines reach). */
  river: number;
  /** How much water comes through here, in a river the whole river's (radians of ground squared, times rain). */
  water: number;
  /** How high it stands over the water it drains to (heights). */
  up: number;
  /** Rain, 0 to 1, and warmth at the sea's height (degrees), as `climateAt` has them. */
  rain: number;
  heat: number;
  /** The finenesses it was read from: 1.4 is REGION, on its way to COUNTRY. */
  level: number;
};
export const PLACE: Place = { h: 0, river: -1, water: 0, up: 0, rain: 0, heat: 0, level: 0 };

/** Seen with cells this much wider than its samples, a piece shows its great rivers only. */
const GREAT = 1.3;

/** (WORLD LADDER: the levels under COUNTRY are seen as it is, at so many of their own samples.) */
const LADDER = SIZE.slice(FINEST + 1);
/** The width of a cell (radians) at which each fineness begins to be seen, and from which on it is seen whole. COUNTRY early: a far range has its rock faces, ribs and snow gullies by it, and is a smooth cone without; earlier still and an ocean world's islands shimmer in a fall (flicker.cjs). */
const BEGINS = [0, 0.0139, 0.0036, ...LADDER.map((s) => s * 3.7)];
const WHOLE = [0, 0.0062, 0.0017, ...LADDER.map((s) => s * 1.75)];
/** The fineness a cell `wide` radians across wants: a whole number and how far it is on its way to it from the one before. `most`: the finest there is. */
export function levelFor(wide: number, most = FINEST): number {
  for (let l = most; l > 0; l -= 1) if (wide < BEGINS[l]) return wide <= WHOLE[l] ? l : l - 1 + smooth(BEGINS[l], WHOLE[l], wide);
  return 0;
}
/** From this width of a cell down a fineness has its own rivers drawn (above it the one before has them: as lines they are wider there). */
export const RIVERS_FROM = [0, 0.01, 0.0019];

const one = { h: 0, river: 0, water: 0, up: 0, rain: 0, heat: 0 };
/** One fineness read at a place, into `one`; false where its own piece is not kept. (A neighbour's that is not in yet leaves its say to the place's own.) */
function readAt(land: Land, l: number, x: number, y: number, z: number, wide: number): boolean {
  const { world, kept } = land;
  if (l === 0) {
    if (world === null) return false;
    netAt(x, y, z);
    one.h = onNet(world.h) + (world.ice === undefined ? 0 : onNet(world.ice));
    one.up = onNet(world.up);
    one.rain = onNet(world.wet);
    one.heat = onNet(world.heat);
    one.water = onNet(world.area);
    one.river = -SIZE[0];
    return true;
  }
  const n = whoAt(l, x, y, z);
  let all = 0;
  one.h = one.river = one.water = one.up = one.rain = one.heat = 0;
  for (let k = 0; k < n; k += 1) {
    const p = kept.get(WHO.name[k]);
    if (p === undefined) {
      if (k === 0) return false;
      continue;
    }
    const share = WHO.k[k];
    const [u, v] = [WHO.x[k], WHO.y[k]];
    all += share;
    one.h += share * read(p.top ?? p.h, KEEPS, u, v);
    one.up += (share * read(p.up, KEEPS, u, v)) / UPS;
    const river = read(l < FINEST && wide > SIZE[l] * GREAT ? p.great : p.line, KEEPS, u, v);
    one.river += (share * river * SIZE[l]) / LINES;
    one.water += share * most(p, u, v, river > 0 ? BED : 0);
    one.rain += share * read(p.wet, SKIES, u / EVERY, v / EVERY);
    one.heat += share * read(p.heat, SKIES, u / EVERY, v / EVERY);
  }
  one.h /= all;
  one.up /= all;
  one.river /= all;
  one.water /= all;
  one.rain /= all;
  one.heat /= all;
  return true;
}
/** A river's line is eased and bent, and up to ten samples wide: its water's own way lies within so many of any place in it. */
const BED = 8;
/** The most water of the four samples round a place (the water's way is a sample wide), and of those `r` farther: in a river, the river's own. */
function most(p: Piece, u: number, v: number, r: number): number {
  const i = Math.floor(u);
  const j = Math.floor(v);
  let sum = 0;
  for (let y = clamp(j - r, 0, KEEPS - 1); y <= clamp(j + 1 + r, 0, KEEPS - 1); y += 1) for (let x = clamp(i - r, 0, KEEPS - 1); x <= clamp(i + 1 + r, 0, KEEPS - 1); x += 1) if (p.area[y * KEEPS + x] > sum) sum = p.area[y * KEEPS + x];
  return sum;
}

/** The grown land at a unit point, seen with cells `wide` radians across, into `to` (`PLACE`); false where there is none (its world step not in, or a world that keeps today's land). */
export function landAt(land: Land, x: number, y: number, z: number, wide: number, to: Place = PLACE): boolean {
  const want = levelFor(wide);
  let l = Math.ceil(want);
  while (l >= 0 && !readAt(land, l, x, y, z, wide)) l -= 1;
  if (l < 0) return false;
  const t = l < want || l === 0 ? 1 : 1 - (l - want);
  Object.assign(to, one);
  to.level = l < want ? l : want;
  if (t < 1 && readAt(land, l - 1, x, y, z, wide)) {
    to.h = one.h + (to.h - one.h) * t;
    to.up = one.up + (to.up - one.up) * t;
    to.rain = one.rain + (to.rain - one.rain) * t;
    to.heat = one.heat + (to.heat - one.heat) * t;
    if (wide > RIVERS_FROM[l] && l > 1) {
      to.river = one.river;
      to.water = one.water;
    }
  }
  return true;
}
