import { mix } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { TONES } from './palette';

/**
 * WHETHER WHAT GROWS HERE HAS GROWN YET. A world's ground is laid out once, with its meadows and woods where the climate has them; how far they have come up by now is another thing, and CYCLICAL OMEGA knows it (`../../cyclical/life-live.ts`).
 * It tells it here, as a share from 0 to 1, and every kind of ground that is alive is drawn in so much of its own ink, the rest in the ink of the bare ground under it: in the world's own palette, so near, far and by night alike.
 * Nobody tells (STARFIELDPLUS; OMEGA without its key): every ink is as it was.
 */
export type Grown = { /** How far life has come over the land, 0 to 1 (`WHEN`: each kind of ground has its turn in it). */ readonly share: number; /** ...and in the shallow sea along the coasts, where it begins. */ readonly sea: number; /** Life comes to it some time, or came: till then its land is plain rock and sand, whatever colour it is to have. */ readonly bears: boolean };
export type Alive = (system: number, planet: number) => Grown | undefined;

/** Steps of it: the inks of a world are made anew only when it has gone on by one, and nobody sees a step. */
export const ALIVE_STEPS = 64;
/** The share world `key` (`<seed>:s16p0`) is alive by, in steps; undefined where nobody says, and for a moon. */
export function aliveOf(alive: Alive | undefined, key: string): Grown | undefined {
  if (alive === undefined) return undefined;
  const at = /:s(\d+)p(\d+)$/.exec(key);
  const grown = at === null ? undefined : alive(Number(at[1]), Number(at[2]));
  const step = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * ALIVE_STEPS) / ALIVE_STEPS;
  return grown === undefined ? undefined : { share: step(grown.share), sea: step(grown.sea), bears: grown.bears };
}

const [DRY_COOL, DRY_HOT] = [[0.5, 0.9], [0.6, 1]] as const;
/**
 * WHEN each living kind of ground is taken, as shares of the whole: the order of our own world's land. First the wet ground by the water, then the warm wet woods, the woods, the cold ones, the tundra; grass and the dry plains last of all, some 400 million years
 * after the first. So green comes up from the shores and rivers, and nobody draws it a front.
 */
export const WHEN: ReadonlyMap<number, readonly [number, number]> = new Map<number, readonly [number, number]>([
  [BIOME.WETLAND, [0, 0.2]], [BIOME.JUNGLE, [0.08, 0.35]], [BIOME.FOREST, [0.15, 0.45]], [BIOME.BOREAL, [0.28, 0.58]], [BIOME.TUNDRA, [0.4, 0.7]], [BIOME.GRASS, DRY_COOL], [BIOME.SAVANNA, DRY_HOT],
]);
const smooth = (u: number): number => { const t = u <= 0 ? 0 : u >= 1 ? 1 : u; return t * t * (3 - 2 * t); };
/** How far along a kind of ground is when life has come `share` of its way. */
export function turnOf(live: number, bare: number, share: number): number {
  const [from, to] = WHEN.get(live) ?? (bare === BIOME.HOT_DESERT ? DRY_HOT : DRY_COOL);
  return smooth((share - from) / (to - from));
}

/** What lies bare where each living kind of ground has not grown yet. */
export const UNDER: readonly (readonly [number, number])[] = [
  [BIOME.GRASS, BIOME.COLD_DESERT], [BIOME.SAVANNA, BIOME.HOT_DESERT], [BIOME.FOREST, BIOME.ROCK], [BIOME.BOREAL, BIOME.ROCK], [BIOME.JUNGLE, BIOME.ROCK], [BIOME.WETLAND, BIOME.COLD_DESERT], [BIOME.TUNDRA, BIOME.COLD_DESERT],
  ...[BIOME.BELT_3, BIOME.BELT_2, BIOME.BELT_1, BIOME.BAND_3_GREEN, BIOME.BAND_2_GREEN, BIOME.BAND_1_GREEN].map((b) => [b, BIOME.COLD_DESERT] as const),
  ...[BIOME.BELT_HOT_3, BIOME.BELT_HOT_2, BIOME.BELT_HOT_1, BIOME.BAND_HOT_3_GREEN, BIOME.BAND_HOT_2_GREEN, BIOME.BAND_HOT_1_GREEN].map((b) => [b, BIOME.HOT_DESERT] as const),
];

/**
 * A world's table of inks (`huedPaletteOf`: two halves) with its living ground grown so far; the same table where that is all of it or nobody says. `plain`: the same world's in natural inks (`paletteOf`: one half), asked for only
 * when it is wanted: a world with a colour of its own comes to it with its life. Mint sand under no meadow would pass for one.
 */
export function grownInks(pal: Uint32Array, grown: Grown | undefined, plain: () => Uint32Array): Uint32Array {
  if (grown === undefined || (grown.share >= 1 && grown.sea >= 1)) return pal;
  const { share, sea, bears } = grown;
  const own = pal;
  const out = Uint32Array.from(pal);
  if (bears) {
    const rock = plain();
    for (let half = 0; half < 2; half += 1) for (let k = (BIOME.SEA_ICE + 1) * TONES; k < BIOMES * TONES; k += 1) out[half * BIOMES * TONES + k] = mix(rock[k], pal[half * BIOMES * TONES + k], share);
    pal = Uint32Array.from(out);
  }
  // (A shallow sea is only clear water till something lives in it: then it has its own ink.)
  for (let half = 0; half < 2; half += 1) for (let n = 0; n < TONES; n += 1) { const at = (half * BIOMES + BIOME.SHELF) * TONES + n; out[at] = mix(own[(half * BIOMES + BIOME.SEA) * TONES + n], own[at], smooth(sea)); }
  for (let half = 0; half < 2; half += 1) for (const [live, bare] of UNDER) for (let n = 0; n < TONES; n += 1) {
    const at = (half * BIOMES + live) * TONES + n;
    // (Of a world that bears life `pal[at]` is part of the way already: its meadow's natural ink is no bare ground either.)
    if (at < out.length) out[at] = mix(pal[(half * BIOMES + bare) * TONES + n], own[at], turnOf(live, bare, share));
  }
  return out;
}
