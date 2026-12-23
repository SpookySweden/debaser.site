/**
 * LEAF COLOUR (docs/lanes/leaf-colour; Luke, 2026-12-23, of plants nearly black under a red sun: "is dark makes sense"). A leaf's
 * colour is the light it leaves over: green under a sun like ours, dark olive to nearly black as the sun is redder (little of its
 * light is of use: the leaf takes all it can), pale yellow-green under a hot blue one (blue is plenty and strong: the leaf takes
 * it and leaves yellow and green). (Kiang and others, Astrobiology 2007: a fair guess, not a thing anybody has seen.) Only what
 * grows: rock, sand, snow and water don't change, nor any world under a sun of heat 0.3 to 0.5.
 *
 * `GROWN.leaf`, off until Luke has seen it. Everything here is worked out once per world, with its palette: nothing per picture.
 */
import { mix, shade, type Palette } from '../../../engine';
import { BIOME } from '../biome';
import { huesApart } from '../hue';

export const GROWN = {} as { leaf: { on: boolean } };
GROWN.leaf = { on: false };

/** What grows, and how much of the change each takes: cold scrub half. */
export const LEAVES: ReadonlyMap<number, number> = new Map([
  [BIOME.GRASS, 1], [BIOME.SAVANNA, 1], [BIOME.FOREST, 1], [BIOME.BOREAL, 1], [BIOME.JUNGLE, 1], [BIOME.WETLAND, 1], [BIOME.TUNDRA, 0.5],
]);

/** Level ground's least light, of white's (his eyes). */
export const LEAF_FLOOR = 0.13;
/** Leaves stop darkening here (a redder sun gives what this one does), or grass and woods become one black. */
export const LEAF_REDDEST = 0.05;
const heatOf = (heat: number): number => Math.min(1, Math.max(LEAF_REDDEST, heat));
/** How far apart a leaf's shaded, level and lit tones stay, in lightness. */
export const LEAF_STEP = 1.35;

type Dye = (name: string) => number;
/** The colour a leaf goes toward under each sun, from the site's dyes. */
const nearBlack = (d: Dye) => mix(d('nigrosine'), d('sepia-ink'), 0.2);
const darkOlive = (d: Dye) => mix(mix(d('sepia-ink'), d('deep-green'), 0.4), d('nigrosine'), 0.25);
const olive = (d: Dye) => mix(mix(d('deep-green'), d('flavine'), 0.25), d('sepia-ink'), 0.4);
const paleYellow = (d: Dye) => mix(d('lime'), d('sepia-paper'), 0.45);
const paleGold = (d: Dye) => mix(mix(d('flavine'), d('sepia-paper'), 0.5), d('lime'), 0.25);
/** The brief's table: the sun's heat, toward what, and by how much; even between. */
const TABLE: readonly (readonly [number, (d: Dye) => number, number])[] = [
  [0, nearBlack, 0.72],
  [0.1, darkOlive, 0.5],
  [0.2, olive, 0.2],
  [0.3, olive, 0],
  [0.5, paleYellow, 0],
  [0.75, paleYellow, 0.2],
  [1, paleGold, 0.35],
];

const rowOf = (heat: number): number => {
  let n = 1;
  while (n < TABLE.length - 1 && heat > TABLE[n][0]) n += 1;
  return n;
};
/** How far a leaf under a sun of `heat` moves from the colour it has under ours: 0, and nothing changes. */
export function leafBy(heat: number | undefined): number {
  if (!GROWN.leaf.on || heat === undefined) return 0;
  const h = heatOf(heat);
  const n = rowOf(h);
  const [a, , from] = TABLE[n - 1];
  const [b, , to] = TABLE[n];
  return from + ((to - from) * (h - a)) / (b - a);
}

export const light = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);

/** A leaf's colour under a sun of `sunHeat`, from its `natural` one; `share` of the change (LEAVES). */
export function leafOf(natural: number, sunHeat: number | undefined, palette: Palette, share = 1): number {
  const by = leafBy(sunHeat) * share;
  if (by <= 0) return natural;
  const h = heatOf(sunHeat ?? 0.3);
  const n = rowOf(h);
  const [a, from] = TABLE[n - 1];
  const [b, to] = TABLE[n];
  const d: Dye = (name) => palette[name] ?? 0;
  let toward = mix(from(d), to(d), (h - a) / (b - a));
  // (A red sun's leaf is never lighter than it was, however dark its kind; a blue one's never darker.)
  const have = light(toward);
  const was = light(natural);
  if (h < 0.4 ? have > was : have < was) toward = shade(toward, was / Math.max(1, have));
  return mix(natural, toward, by);
}

/** A leaf's five tones (`out` from `k`) as palette.ts makes them, all raised together where level ground would be too dark to see. */
export function leafFloor(out: Uint32Array, k: number, white: number): void {
  // (read.ts draws level ground at 0.86 of the middle tone.)
  const least = (LEAF_FLOOR * light(white)) / 0.86 + 1;
  const have = light(out[k + 2]);
  if (have >= least) return;
  for (let n = 0; n < 5; n += 1) out[k + n] = shade(out[k + n], least / Math.max(1, have));
}

/** How much lighter or darker than its sea a leafy land of much the sea's hue (within `LEAF_SEA_HUE` degrees) stands. */
const LEAF_SEA = 1.18;
const LEAF_SEA_HUE = 45;

/** A changed leaf on the readable ground that has come down to its sea's look (a hued world's blue-green land) steps darker, or lighter where darker could not be seen: the sea never moves. */
export function leafFromSea(out: Uint32Array, k: number, sea: number, white: number): void {
  const level = light(out[k + 2]);
  const water = light(sea);
  if (Math.max(level, water) >= LEAF_SEA * Math.min(level, water) || huesApart(out[k + 2], sea) >= LEAF_SEA_HUE) return;
  const darker = water / LEAF_SEA;
  const want = darker >= LEAF_FLOOR * light(white) + 1 ? darker : water * LEAF_SEA;
  // (leafSteps sets the shaded and lit tones by the level one again.)
  for (let n = 0; n < 5; n += 1) out[k + n] = shade(out[k + n], want / Math.max(1, level));
}

/** A leaf's tones on the readable ground (read.ts): level ground over the floor, its shaded and lit tones clearly apart from it. */
export function leafSteps(out: Uint32Array, k: number, white: number): void {
  const least = LEAF_FLOOR * light(white) + 1;
  const level = light(out[k + 2]);
  if (level < least) for (let n = 1; n < 5; n += 1) out[k + n] = shade(out[k + n], least / Math.max(1, level));
  // (And no lighter than lets a lit face be that far over it: white is as light as there is.)
  const top = light(white) / (LEAF_STEP + 0.03);
  const had = light(out[k + 2]);
  if (had > top) for (let n = 1; n < 5; n += 1) out[k + n] = shade(out[k + n], top / had);
  const now = light(out[k + 2]);
  for (let n = 0; n < 2; n += 1) {
    const most = now / (n === 0 ? LEAF_STEP * LEAF_STEP : LEAF_STEP + 0.02);
    const have = light(out[k + n]);
    if (have > most) out[k + n] = shade(out[k + n], most / have);
  }
  for (let n = 3; n < 5; n += 1) {
    const want = Math.min(light(white), n === 3 ? now * (LEAF_STEP + 0.02) : light(out[k + 3]));
    const have = light(out[k + n]);
    if (have < want) out[k + n] = mix(out[k + n], white, (want - have) / Math.max(1, light(white) - have));
  }
}

/** How far apart in lightness fresh water and living green stand under an orange or red sun: the border that matters most. */
export const LEAF_WATER = 1.6;
/** Suns redder than this: the water's ink is chosen after the leaf's (under ours and hotter ones water is as it was). */
export const LEAF_WATER_UNDER = 0.3;

/**
 * Fresh water's tones (`out` from `water`: the shallows, rivers and lakes) for the leaf whose tones begin at `leaf`: moved, all
 * alike, to 1.6 from its level ground where they are nearer. Darker only if they were already darker, still show (the floor) and
 * stay over the open sea (`sea`), so the two waters stay two; else lighter.
 */
export function waterFromLeaf(out: Uint32Array, water: number, leaf: number, sea: number, white: number, sunHeat: number | undefined, wood = leaf): void {
  const land = light(out[leaf + 2]);
  const deep = light(out[wood + 2]);
  const have = light(out[water + 2]);
  // (Coming in from a sun of 0.3, wholly there by 0.2: an orange sun, so that nothing jumps as a sun reddens.)
  const want = 1 + (LEAF_WATER + 0.02 - 1) * Math.min(1, leafBy(sunHeat) / 0.2);
  const apart = (of: number): boolean => Math.max(of, have) >= want * Math.min(of, have);
  if (apart(land) && apart(deep)) return;
  const darker = Math.min(land, deep) / want;
  if (have < land && darker >= Math.max(LEAF_FLOOR * light(white), 1.15 * light(out[sea + 2]))) {
    for (let n = 0; n < 5; n += 1) out[water + n] = shade(out[water + n], darker / have);
    return;
  }
  const by = (Math.min(light(white), land * want) - have) / Math.max(1, light(white) - have);
  for (let n = 0; n < 5; n += 1) out[water + n] = mix(out[water + n], white, by);
}

/** For a palette with leaves changed: the one it would have been without, and the natural colours as changed (read.ts needs both). */
export const UNLEAFED = new WeakMap<Uint32Array, { plain: Uint32Array; natural: Uint32Array }>();

/** The woods, drawn a step darker than the grass beside them. */
const WOODS: ReadonlySet<number> = new Set([BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE]);
/** Dry ground: painted a green of its world's own it looks like moss, and follows the sun as grass does. */
const DRY_GROUND: ReadonlySet<number> = new Set([BIOME.SAND, BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.TUNDRA, BIOME.DUNES, BIOME.SALT]);
/** A colour the eye takes for something growing: a clear green, yellow-green to blue-green. */
export function looksGreen(c: number): boolean {
  const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const most = Math.max(r, g, b);
  const d = most - Math.min(r, g, b);
  if (d === 0 || d < 0.35 * most) return false;
  const hue = 60 * (most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return hue >= 55 && hue <= 175;
}
/** How much lighter than the woods grass stands under a red sun, on a world painted its own colour. */
export const LEAF_GRASS = 1.25;

/**
 * Under a sun redder than 0.3, on a world painted its own colour, what lives still follows its sun (the coordinator's feedback on the
 * stills, 2026-12-23: the brightest green of all stood under the reddest sun): its coloured ground turns toward the leaf's own olive
 * and near black, the grass a step lighter than the woods, wholly from a sun of 0.1 down, not at all at 0.3. `out`: the palette
 * (two halves of `biomes` x 5 tones); `plain`: as under our own sun; `natural`: the natural colours under this sun; `halves`: which
 * halves are painted; `living`: whether a kind is drawn as living here; `level`: the share of the middle tone level ground has.
 * Returns where each changed ink's tones begin, with whether it is the woods'.
 */
export function followSun(out: Uint32Array, plain: Uint32Array, natural: Uint32Array, sunHeat: number | undefined, halves: readonly number[], living: (b: number) => boolean, level: number, biomes: number): [number, boolean][] {
  const changed: [number, boolean][] = [];
  if (sunHeat === undefined || sunHeat >= LEAF_WATER_UNDER) return changed;
  const t = Math.min(1, leafBy(sunHeat) / 0.5);
  if (t <= 0) return changed;
  const grass = light(shade(natural[BIOME.GRASS * 5 + 2], level));
  const least = LEAF_FLOOR * 255 + 2;
  const wood = light(shade(natural[BIOME.FOREST * 5 + 2], level));
  const from = [BIOME.GRASS, BIOME.FOREST].map((n) => natural[n * 5 + 2]);
  for (const half of halves) for (let b = 0; b < biomes; b += 1) {
    const k = (b + half) * 5;
    if (!living(b) && !(DRY_GROUND.has(b) && looksGreen(plain[k + 2]))) continue;
    const w = WOODS.has(b) ? 1 : 0;
    // (Grass as light as the natural grass, the woods a step under it, neither under the floor, and never lighter than the ground was.)
    const lawn = Math.max(least * LEAF_GRASS, Math.min(grass, 0.9 * light(plain[k + 2])));
    const want = w === 0 ? lawn : Math.max(least, Math.min(wood, lawn / LEAF_GRASS));
    const leaf = shade(from[w], want / Math.max(1, light(from[w])));
    // (Its five tones go by the level one's steps: shaded, level and lit stay apart.)
    const steps = [0.5, 0.7, 1, 1.45, 1.7];
    for (let n = 0; n < 5; n += 1) out[k + n] = mix(out[k + n], shade(leaf, steps[n]), t);
    changed.push([k, w === 1]);
  }
  return changed;
}
