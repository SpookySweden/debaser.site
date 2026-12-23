/**
 * WHAT IS AT A PLACE of the grown land, looked at with a certain fineness: its height, its water, how much rain. The finest land that is kept there and that the
 * eye can use answers; where it is not in yet, the one before it does, and the whole world's coarse land always can. Nothing is grown by asking.
 *
 * Who lives there is asked afterwards (`grown/life.ts`): warmth, rain, the height over the water and how much water comes by are handed on for it.
 */
import { KEEPS, SIZE, WHO, netAt, onNet, whoAt } from './ball';
import { clamp, read, smooth } from './grid';
import { EVERY, LINES, SKIES, UPS, type Land, type Piece } from './pieces';

/** The answer, read straight after `landAt`. */
export type Place = {
  /** Its height (the world's heights: 0 the sea's); sea is where it is 0 or less, as deep as it is under. */
  h: number;
  /** How far inside a river it is (radians; under 0: that far outside, down to what a piece's lines reach). */
  river: number;
  /** How much water comes through here (radians of ground squared, times rain). */
  water: number;
  /** How high it stands over the water it drains to (heights). */
  up: number;
  /** Rain, 0 to 1, and warmth at the sea's height (degrees), as `climateAt` has them. */
  rain: number;
  heat: number;
  /** The finenesses it was read from: 2.4 is COUNTRY, on its way to VALLEY. */
  level: number;
};
export const PLACE: Place = { h: 0, river: -1, water: 0, up: 0, rain: 0, heat: 0, level: 0 };

/** A sample is never wider than about this many cells of the picture. */
const FROM = 1.5;
/** Seen with cells this much wider than its samples, a piece shows its great rivers only. */
const GREAT = 1.3;

/** The fineness a cell `wide` radians across wants: a whole number and how far it is on its way to it from the one before. */
export function levelFor(wide: number): number {
  let l = 0;
  while (l < 3 && SIZE[l] > wide * FROM) l += 1;
  if (l === 0) return 0;
  if (l === 3 && wide * FROM < SIZE[3]) return 3;
  const from = SIZE[l - 1] / FROM;
  return l - 1 + smooth(from, from * 0.45, wide);
}

const one = { h: 0, river: 0, water: 0, up: 0, rain: 0, heat: 0 };
/** One fineness read at a place, into `one`; false where its own piece is not kept. (A neighbour's that is not in yet leaves its say to the place's own.) */
function readAt(land: Land, l: number, x: number, y: number, z: number, wide: number): boolean {
  const { world, kept } = land;
  if (l === 0) {
    if (world === null) return false;
    netAt(x, y, z);
    one.h = onNet(world.h);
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
    one.h += share * read(p.h, KEEPS, u, v);
    one.up += (share * read(p.up, KEEPS, u, v)) / UPS;
    one.river += (share * read(wide > SIZE[l] * GREAT ? p.great : p.line, KEEPS, u, v) * SIZE[l]) / LINES;
    one.water += share * most(p, u, v);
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
/** The most water of the four samples round a place: a river is a sample wide in the water's way. */
function most(p: Piece, u: number, v: number): number {
  const i = clamp(Math.floor(u), 0, KEEPS - 2);
  const j = clamp(Math.floor(v), 0, KEEPS - 2);
  const k = j * KEEPS + i;
  return Math.max(p.area[k], p.area[k + 1], p.area[k + KEEPS], p.area[k + KEEPS + 1]);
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
    if (t < 0.5 && l > 1) {
      to.river = one.river;
      to.water = one.water;
    }
  }
  return true;
}
