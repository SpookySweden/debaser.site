/**
 * WORLDS BY THEIR SUN: what one sees on a world has the colour its own sun gives it. What lives is green under a sun like ours, olive under an orange one, nearly black under a red one, pale gold under a hot one; sea, snow, sand
 * and rock lie in that sun's light; the sky is that light scattered.
 *
 * Nothing is told anew here. The sums are `sun-hue.ts` (light, sky) and `ground-inks.ts` (the table of what lies on the ground), which the new land reads already: so a world has one set of colours from afar, from orbit and on foot.
 * This file only carries them to the inks the globe is drawn in, as how many times lighter or darker each of red, green and blue is than under our own sun. At a heat of 0.4, ours, everything is as it was.
 *
 * ONE switch, `BY_SUN.on` (by-sun-switch.ts), off: every picture is as it always was. An address with `?bysun=1` turns it on for that tab, for OMEGA alone. Worked out once for a world, with its inks: nothing for each picture.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOME } from './biome';
import { BY_SUN } from './by-sun-switch';
import { litBy } from './ground-inks';
import { dayAir, inLight, lin, un, whiteUnder } from './sun-hue';

/** Our own sun's heat: where nothing changes. */
export const OURS = 0.4;
/**
 * A SUN THAT IS SEEN RED COUNTS AS RED. The tables have their red at a heat of 0.05 and orange from 0.1; the sky draws every sun under a sixth in its reddest ink (`../draw-marks.ts` SUN_HEAT, six of them): under suns as red as those leaves were
 * bronze and rivers blue. So the tables are read a little further down there, evenly; from 0.3 up a heat is itself.
 */
const READ_AT: readonly (readonly [number, number])[] = [[0, 0], [0.1, 0.05], [1 / 6, 0.1], [0.22, 0.18], [0.3, 0.3], [1, 1]];
export function asSeen(heat: number): number {
  let n = 1;
  while (n < READ_AT.length - 1 && heat > READ_AT[n][0]) n += 1;
  const [[a, from], [b, to]] = [READ_AT[n - 1], READ_AT[n]];
  return from + ((to - from) * (heat - a)) / (b - a);
}
/** The heat a world's colours go by (the tables' own): none (undefined) with the switch off, or where its sun isn't known. */
export const heatBySun = (sunHeat: number | undefined): number | undefined => (BY_SUN.on && sunHeat !== undefined ? asSeen(sunHeat) : undefined);

/**
 * The heat of the sun as it is NOW (`../sun-now.ts`: it reddens with its years, swells red, is laid bare white), as the sky draws it: a world's colours go by the light that falls on it, not by the sun it was born under.
 * In steps too small to see (a whole set of inks is made for each, in under a millisecond): a few dozen in a sun's life.
 */
export const heatShown = (heat: number): number => Math.round(Math.min(1, Math.max(0, heat)) * 64) / 64;

/** What lives, and which row of the table it follows. */
const LIVING: ReadonlyMap<number, 'grass' | 'straw' | 'moss' | 'marsh' | 'broad' | 'needle'> = new Map([
  [BIOME.GRASS, 'grass'], [BIOME.SAVANNA, 'straw'], [BIOME.FOREST, 'broad'], [BIOME.JUNGLE, 'broad'], [BIOME.BOREAL, 'needle'], [BIOME.WETLAND, 'marsh'], [BIOME.TUNDRA, 'moss'],
]);
/** Open water, ice and snow, and their rows. (Ice under a red sun stays a cold grey beside its rosy snow: lit as any white thing is, the two and the rock were one pink.) */
const WATER: ReadonlyMap<number, 'sea' | 'deep' | 'ice' | 'snow'> = new Map([[BIOME.SEA, 'sea'], [BIOME.DEEP, 'deep'], [BIOME.SEA_ICE, 'ice'], [BIOME.ICE, 'ice'], [BIOME.SNOW, 'snow']]);
/** The colour ice has under a sun of such heat. */
export const iceUnder = (heat: number): number => pixel(...(litBy(heat).ice as [number, number, number]));
/** What makes its own light: no sun colours it. */
const OWN_LIGHT: ReadonlySet<number> = new Set([BIOME.LAVA]);
export const lives = (kind: number): boolean => LIVING.has(kind);

/** How light a colour looks (0 to 255). */
const light = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** The least light of level living ground, of white's: darker than that its shape can't be read. */
export const LEAST = 0.15;

/** How much of its light the open sea loses under the reddest sun. */
const SWALLOWS = 0.7;
/** ...and how much is left of it under a sun of such heat. */
const swallowed = (heat: number): number => 1 - SWALLOWS * Math.min(1, Math.max(0, (0.22 - heat) / 0.12));

/** Our own noon sky; and how much of their sky shallows and rivers give back under a red sun, which has no blue for them. */
const OUR_SKY = pixel(78, 106, 186);
const MIRRORS = 0.6;

/**
 * FROM OLIVE TO PLUM (between the tables' olive column, 0.15, and their red one; the gold between them, darkened, is brown): with less light to live on a leaf takes more of all of it, so it darkens evenly toward black, and only once it is dark does its hue go over to the breath of wine. Mixed straight across, as
 * the table does between two columns, it went through rust, which no leaf does.
 */
const RED_AT = 0.05, ORANGE_AT = 0.15, LATE = 0.35;
function leafLit(row: keyof ReturnType<typeof litBy>, heat: number): readonly number[] {
  if (heat <= RED_AT || heat >= ORANGE_AT) return litBy(heat)[row];
  const ink = (c: readonly number[]): number => pixel(c[0], c[1], c[2]), t = (heat - RED_AT) / (ORANGE_AT - RED_AT), plum = ink(litBy(RED_AT)[row]), olive = ink(litBy(ORANGE_AT)[row]);
  const hue = mix(plum, olive, Math.min(1, t / LATE)), want = light(plum) * (light(olive) / Math.max(1, light(plum))) ** t, c = shade(hue, want / Math.max(1, light(hue)));
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
}

/** The ink of a kind of ground, `ink` under our sun, under one of such heat. */
export function kindUnder(kind: number, ink: number, heat: number): number {
  if (OWN_LIGHT.has(kind)) return ink;
  // (The shallows are the sea seen thin: half way in hue from it to fresh water, as light as they were. Each channel by itself made the globe's teal a swamp's green under a red sun.)
  if (kind === BIOME.SHELF || kind === BIOME.BRINE || kind === BIOME.BRINE_DEEP) {
    // (The deep last water of a fallen sea is that sea's own hue, and dark as it is.)
    const L = litBy(heat), deep = kind === BIOME.BRINE_DEEP, to = deep ? pixel(...(L.sea as [number, number, number])) : pixel(...([0, 1, 2].map((c) => Math.round((L.sea[c] + L.fresh[c]) / 2)) as [number, number, number]));
    // (A third of its colour goes: seen thin over sand, not deep.)
    const grey = Math.round(light(to)), red = Math.min(1, Math.max(0, (0.12 - heat) / 0.07)), thin = deep ? to : mix(mix(to, pixel(grey, grey, grey), 0.36), dayAir(OUR_SKY, heat), MIRRORS * red);
    const water = mix(ink, shade(thin, light(ink) / Math.max(1, light(thin))), leafWins(heat));
    return deep ? shade(water, swallowed(heat)) : water;
  }
  const row = LIVING.get(kind) ?? WATER.get(kind);
  if (row === undefined) return litBySun(ink, heat) as number;
  const now = LIVING.has(kind) ? leafLit(row, heat) : litBy(heat)[row], ours = litBy(OURS)[row];
  const by = (c: number): number => (now[c] === ours[c] ? (ink >>> (c * 8)) & 255 : Math.round(un((lin((ink >>> (c * 8)) & 255) * lin(now[c])) / Math.max(1e-4, lin(ours[c])))));
  const out = pixel(by(0), by(1), by(2));
  // (Water swallows red light within a few metres, and a red sun has little else to give: its open sea is nearly black. In the table's own wine it was the colour of its meadows, and no coast could be seen.)
  if (kind === BIOME.SEA || kind === BIOME.DEEP) return shade(out, swallowed(heat));
  if (!LIVING.has(kind)) return out;
  // (As light as that makes it, in the table's own hue: the globe's greens are stronger than the table's, and some green was left in a wood under a red sun.)
  const own = pixel(...(now as [number, number, number])), leaf = mix(out, shade(own, light(out) / Math.max(1, light(own))), turned(heat));
  const least = Math.min(light(ink), LEAST * 255);
  return light(leaf) < least ? shade(leaf, least / Math.max(1, light(leaf))) : leaf;
}
/** How far a leaf's hue has gone over to the table's: nothing from 0.3 to 0.5, where the table has leaves as ours; all of it from a red sun and from a hot one. */
const turned = (heat: number): number => Math.min(1, Math.max(0, (0.3 - heat) / 0.18, (heat - 0.5) / 0.25));

/** The day's air: clean, its hue is its sun's light scattered; full of dust or ash (`dusty`), the dust's own colour in that light. */
export const airUnder = (ink: number, heat: number, dusty: boolean): number => (dusty ? inLight(ink, heat) : dayAir(ink, heat));
/** ...and what lies in the light and has no hue of its own (cloud, the pale horizon). */
export const whiteBySun = (white: number, heat: number | undefined): number => (heat === undefined ? white : whiteUnder(white, heat));
/** A thing's own colour in that sun's light; itself with no heat given, and under ours (`inLight` holds what is nearly white a little under it: no more than that sun is far from ours). */
export const litBySun = (ink: number, heat: number | undefined): number => (heat === undefined ? ink : mix(ink, inLight(ink, heat), leafWins(heat)));
/** How far a sun is from ours, 0 to 1: how much of a thing's turning there is. */
export const leafWins = (heat: number): number => 1 - Math.exp(-(((heat - OURS) / 0.15) ** 2));
