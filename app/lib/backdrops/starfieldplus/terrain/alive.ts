import { mix } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { TONES } from './palette';

/**
 * WHETHER WHAT GROWS HERE HAS GROWN YET. A world's ground is laid out once, with its meadows and woods where the climate has them; how far they have come up by now is another thing, and CYCLICAL OMEGA knows it (`../../cyclical/life-live.ts`).
 * It tells it here, as a share from 0 to 1, and every kind of ground that is alive is drawn in so much of its own ink, the rest in the ink of the bare ground under it: in the world's own palette, so near, far and by night alike.
 * Nobody tells (STARFIELDPLUS; OMEGA without its key): every ink is as it was.
 */
export type Alive = (system: number, planet: number) => number | undefined;

/** Steps of it: the inks of a world are made anew only when it has gone on by one, and nobody sees a step. */
export const ALIVE_STEPS = 64;
/** The share world `key` (`<seed>:s16p0`) is alive by, in steps; undefined where nobody says, and for a moon. */
export function aliveOf(alive: Alive | undefined, key: string): number | undefined {
  if (alive === undefined) return undefined;
  const at = /:s(\d+)p(\d+)$/.exec(key);
  const share = at === null ? undefined : alive(Number(at[1]), Number(at[2]));
  return share === undefined ? undefined : Math.round(Math.min(1, Math.max(0, share)) * ALIVE_STEPS) / ALIVE_STEPS;
}

/** What lies bare where each living kind of ground has not grown yet. */
export const UNDER: readonly (readonly [number, number])[] = [
  [BIOME.GRASS, BIOME.COLD_DESERT], [BIOME.SAVANNA, BIOME.HOT_DESERT], [BIOME.FOREST, BIOME.ROCK], [BIOME.BOREAL, BIOME.ROCK], [BIOME.JUNGLE, BIOME.ROCK], [BIOME.WETLAND, BIOME.COLD_DESERT], [BIOME.TUNDRA, BIOME.COLD_DESERT],
  ...[BIOME.BELT_3, BIOME.BELT_2, BIOME.BELT_1, BIOME.BAND_3_GREEN, BIOME.BAND_2_GREEN, BIOME.BAND_1_GREEN].map((b) => [b, BIOME.COLD_DESERT] as const),
  ...[BIOME.BELT_HOT_3, BIOME.BELT_HOT_2, BIOME.BELT_HOT_1, BIOME.BAND_HOT_3_GREEN, BIOME.BAND_HOT_2_GREEN, BIOME.BAND_HOT_1_GREEN].map((b) => [b, BIOME.HOT_DESERT] as const),
];

/** A world's table of inks (`huedPaletteOf`: two halves) with its living ground grown so far; the same table where that is all of it or nobody says. */
export function grownInks(pal: Uint32Array, share: number | undefined): Uint32Array {
  if (share === undefined || share >= 1) return pal;
  const out = Uint32Array.from(pal);
  for (let half = 0; half < 2; half += 1) for (const [live, bare] of UNDER) for (let n = 0; n < TONES; n += 1) {
    const at = (half * BIOMES + live) * TONES + n;
    if (at < out.length) out[at] = mix(pal[(half * BIOMES + bare) * TONES + n], pal[at], share);
  }
  return out;
}
