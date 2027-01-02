import { mix } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { TONES } from './palette';

/**
 * WHETHER WHAT GROWS HERE HAS GROWN YET. A world's ground is laid out once, with its meadows and woods where the climate has them; how far life has come over it by now is another thing, and CYCLICAL OMEGA knows it
 * (`../../cyclical/life-live.ts`). It tells it here. The ground itself is then bare where its turn has not come (`alive-land.ts`: spot by spot, so that green moves over a land and no land changes its colour); what is in this file is the inks.
 * Nobody tells (STARFIELDPLUS; OMEGA without its key): all is as it was.
 */
export type Grown = {
  /** How far life has come over the land, 0 to 1. */
  readonly share: number;
  /** ...and in the shallow sea along the coasts, where it begins. */
  readonly sea: number;
  /** Life comes to it some time, or came: till then its land is plain rock and sand, whatever colour it is to have. */
  readonly bears: boolean;
};
export type Alive = (system: number, planet: number) => Grown | undefined;

/** What is told of world `key` (`<seed>:s16p0`); undefined where nobody says, and for a moon. */
export function aliveOf(alive: Alive | undefined, key: string): Grown | undefined {
  if (alive === undefined) return undefined;
  const at = /:s(\d+)p(\d+)$/.exec(key);
  return at === null ? undefined : alive(Number(at[1]), Number(at[2]));
}
/** Steps of the inks: a world's are made anew only when its life has gone on by one, and nobody sees a step. */
const INK_STEPS = 64;
export const inkStep = (grown: Grown | undefined): number | undefined => (grown === undefined || !grown.bears || grown.share >= 1 ? undefined : Math.floor(grown.share * INK_STEPS) / INK_STEPS);

/** What lies bare where each living kind of ground has not grown yet. A shallow sea is clear water till something lives in it. */
export const UNDER: readonly (readonly [number, number])[] = [
  [BIOME.SHELF, BIOME.SEA],
  [BIOME.GRASS, BIOME.COLD_DESERT], [BIOME.SAVANNA, BIOME.HOT_DESERT], [BIOME.FOREST, BIOME.ROCK], [BIOME.BOREAL, BIOME.ROCK], [BIOME.JUNGLE, BIOME.ROCK], [BIOME.WETLAND, BIOME.COLD_DESERT], [BIOME.TUNDRA, BIOME.COLD_DESERT],
  ...[BIOME.BELT_3, BIOME.BELT_2, BIOME.BELT_1, BIOME.BAND_3_GREEN, BIOME.BAND_2_GREEN, BIOME.BAND_1_GREEN].map((b) => [b, BIOME.COLD_DESERT] as const),
  ...[BIOME.BELT_HOT_3, BIOME.BELT_HOT_2, BIOME.BELT_HOT_1, BIOME.BAND_HOT_3_GREEN, BIOME.BAND_HOT_2_GREEN, BIOME.BAND_HOT_1_GREEN].map((b) => [b, BIOME.HOT_DESERT] as const),
];

/** A world's table of inks (`huedPaletteOf`: two halves) while life is still on its way: its bare land in natural inks (`plain`: `paletteOf`, one half) till then, and its own colour with its life. Mint sand under no meadow would pass for one. */
export function rockInks(pal: Uint32Array, step: number | undefined, plain: () => Uint32Array): Uint32Array {
  if (step === undefined) return pal;
  const rock = plain();
  const out = Uint32Array.from(pal);
  for (let half = 0; half < 2; half += 1) for (let k = (BIOME.SEA_ICE + 1) * TONES; k < BIOMES * TONES; k += 1) out[half * BIOMES * TONES + k] = mix(rock[k], pal[half * BIOMES * TONES + k], step);
  // (What does live there has its own colour from the first.)
  for (let half = 0; half < 2; half += 1) for (const [live] of UNDER) for (let n = 0; n < TONES; n += 1) out[(half * BIOMES + live) * TONES + n] = pal[(half * BIOMES + live) * TONES + n];
  return out;
}

/** The same table with nothing alive at all: what a world's dot is seen by from afar before its life (`../true-colour.ts` `bareInk`). */
export function bareInks(pal: Uint32Array, bears: boolean, plain: () => Uint32Array): Uint32Array {
  const rock = rockInks(pal, bears ? 0 : undefined, plain);
  const out = Uint32Array.from(rock);
  for (let half = 0; half < 2; half += 1) for (const [live, under] of UNDER) for (let n = 0; n < TONES; n += 1) out[(half * BIOMES + live) * TONES + n] = rock[(half * BIOMES + under) * TONES + n];
  return out;
}
