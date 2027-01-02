/**
 * WORLDS BY THEIR SUN: what one sees on a world has the colour its own sun gives it. What lives is green under a sun like ours, olive under an orange one, nearly black under a red one, pale gold under a hot one; sea, snow, sand
 * and rock lie in that sun's light; the sky is that light scattered.
 *
 * Nothing is told anew here. The sums are `sun-hue.ts` (light, sky) and `ground-inks.ts` (the table of what lies on the ground), which the new land reads already: so a world has one set of colours from afar, from orbit and on foot.
 * This file only carries them to the inks the globe is drawn in, as how many times lighter or darker each of red, green and blue is than under our own sun. At a heat of 0.4, ours, everything is as it was.
 *
 * ONE switch, `BY_SUN.on` (by-sun-switch.ts), off: every picture is as it always was. An address with `?bysun=1` turns it on for that tab, for OMEGA alone. Worked out once for a world, with its inks: nothing for each picture.
 */
import { pixel, shade } from '../../engine';
import { BIOME } from './biome';
import { BY_SUN } from './by-sun-switch';
import { litBy } from './ground-inks';
import { dayAir, inLight, lin, un, whiteUnder } from './sun-hue';

/** Our own sun's heat: where nothing changes. */
export const OURS = 0.4;
/** The heat a world's colours go by: none (undefined) with the switch off, or where its sun isn't known. */
export const heatBySun = (sunHeat: number | undefined): number | undefined => (BY_SUN.on ? sunHeat : undefined);

/**
 * The heat of the sun as it is NOW (`../sun-now.ts`: it reddens with its years, swells red, is laid bare white), as the sky draws it: a world's colours go by the light that falls on it, not by the sun it was born under.
 * In steps too small to see (a whole set of inks is made for each, in under a millisecond): a few dozen in a sun's life.
 */
export const heatShown = (heat: number): number => Math.round(Math.min(1, Math.max(0, heat)) * 64) / 64;

/**
 * The heat of the sun as it is NOW (`../sun-now.ts`: it reddens with its years, swells red, is laid bare white), as the sky draws it: a world's colours go by the light that falls on it, not by the sun it was born under.
 * In steps too small to see (a whole set of inks is made for each, in under a millisecond): a few dozen in a sun's life.
 */
export const heatShown = (heat: number): number => Math.round(Math.min(1, Math.max(0, heat)) * 64) / 64;

/** What lives, and which row of the table it follows. */
const LIVING: ReadonlyMap<number, 'grass' | 'straw' | 'moss' | 'marsh' | 'broad' | 'needle'> = new Map([
  [BIOME.GRASS, 'grass'], [BIOME.SAVANNA, 'straw'], [BIOME.FOREST, 'broad'], [BIOME.JUNGLE, 'broad'], [BIOME.BOREAL, 'needle'], [BIOME.WETLAND, 'marsh'], [BIOME.TUNDRA, 'moss'],
]);
/** Open water, and its rows. */
const WATER: ReadonlyMap<number, 'sea' | 'deep' | 'shallows'> = new Map([[BIOME.SEA, 'sea'], [BIOME.DEEP, 'deep'], [BIOME.SHELF, 'shallows']]);
/** What makes its own light: no sun colours it. */
const OWN_LIGHT: ReadonlySet<number> = new Set([BIOME.LAVA]);
export const lives = (kind: number): boolean => LIVING.has(kind);

/** How light a colour looks (0 to 255). */
const light = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** The least light of level living ground, of white's: darker than that its shape can't be read. */
export const LEAST = 0.13;

/** The ink of a kind of ground, `ink` under our sun, under one of such heat. */
export function kindUnder(kind: number, ink: number, heat: number): number {
  if (OWN_LIGHT.has(kind)) return ink;
  const row = LIVING.get(kind) ?? WATER.get(kind);
  if (row === undefined) return inLight(ink, heat);
  const now = litBy(heat)[row], ours = litBy(OURS)[row];
  const by = (c: number): number => (now[c] === ours[c] ? (ink >>> (c * 8)) & 255 : Math.round(un((lin((ink >>> (c * 8)) & 255) * lin(now[c])) / Math.max(1e-4, lin(ours[c])))));
  const out = pixel(by(0), by(1), by(2));
  const least = Math.min(light(ink), LEAST * 255);
  return LIVING.has(kind) && light(out) < least ? shade(out, least / Math.max(1, light(out))) : out;
}

/** The day's air: clean, its hue is its sun's light scattered; full of dust or ash (`dusty`), the dust's own colour in that light. */
export const airUnder = (ink: number, heat: number, dusty: boolean): number => (dusty ? inLight(ink, heat) : dayAir(ink, heat));
/** ...and what lies in the light and has no hue of its own (cloud, the pale horizon). */
export const whiteBySun = (white: number, heat: number | undefined): number => (heat === undefined ? white : whiteUnder(white, heat));
/** A thing's own colour in that sun's light; itself with no heat given. */
export const litBySun = (ink: number, heat: number | undefined): number => (heat === undefined ? ink : inLight(ink, heat));
/** How far a sun is from ours, 0 to 1: how much of a land painted in its world's own colour its living part leaves for the leaf's. */
export const leafWins = (heat: number): number => 1 - Math.exp(-(((heat - OURS) / 0.15) ** 2));
