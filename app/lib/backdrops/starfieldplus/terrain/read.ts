/**
 * TERRAIN READABLE (Luke, 2026-12-22: "its really buggy and messy looking especially in motion, and with the shadows and clouds, the terrain
 * itself is also not readable yet"; "i like the geometry"): the same ground, read at a glance and staying put as the view moves. SHAPE FIRST:
 * the shape is clean and still, its skin never hides it. In order of loudness: water against land, a lit slope against a shaded one, height,
 * the kind of ground, the weather. This file holds the colours' and patterns' side of it; globe.ts draws with it (`read` there):
 *   - nothing on the ground is dithered against the screen: a tone is a flat step, a kind's edge is worked out for every cell from the tile's own
 *     samples, so both sit on the ground;
 *   - a world shows at most four land colours and two of water (`fourInks`): its kinds share the colour of their family (green, dry, rock, cold)
 *     and are told apart by the pattern lying on them (`PATTERN_OF`);
 *   - the clouds look as they did (Luke: "the clouds actually look okay"); their shadow is one steady kind of its own.
 */
import { mix, shade, type Palette } from '../../engine';
import { BIOME, BIOMES, biomeAt, isSea, slopeOfOut } from './biome';
import type { Hue } from './hue';
import { GLOWS, TONES } from './palette';
import { sample, type World } from './planet';
import { LEAF_WATER_UNDER, LEAVES, UNLEAFED, followSun, leafFromSea, leafSteps, leafOf, light, waterFromLeaf } from './grown/leaf';

/** What grows. */
const GREEN = [BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND];
const DRY = [BIOME.SAND, BIOME.SAVANNA, BIOME.HOT_DESERT, BIOME.COLD_DESERT, BIOME.TUNDRA, BIOME.DUNES, BIOME.SALT];
const COLD = [BIOME.ICE, BIOME.SNOW];
const COLD_ALL: ReadonlySet<number> = new Set([...COLD, BIOME.SEA_ICE]);
export const GREENS: ReadonlySet<number> = new Set([...GREEN, BIOME.SAVANNA]);

/** The kinds with things standing or lying on them, drawn as clumps a tone darker, fixed to the ground: how much of it they cover (of 255). */
export const PATTERN_OF = new Uint8Array(256);
for (const [b, share] of [[BIOME.FOREST, 92], [BIOME.JUNGLE, 128], [BIOME.BOREAL, 64], [BIOME.WETLAND, 40], [BIOME.SAVANNA, 30], [BIOME.TUNDRA, 40], [BIOME.GRASS, 14], [BIOME.COLD_DESERT, 28], [BIOME.HOT_DESERT, 22], [BIOME.BASALT, 34], [BIOME.ASH, 24], [BIOME.METAL, 16], [BIOME.ICE, 18], [BIOME.SNOW, 10]] as const) PATTERN_OF[b] = PATTERN_OF[b + BIOMES] = share;

const counts = new WeakMap<World, Uint32Array>();
/** How many points the kinds are counted at, spread evenly over the world. */
const COUNTED = 500;
/**
 * How much of each kind of ground a world has, by points of its own (worked out once, about a millisecond). Never off its baked tiles: what they
 * hold depends on whether its rivers were in yet, so the same world could come out in other colours.
 */
export function kindsOn(w: World): Uint32Array {
  let count = counts.get(w);
  if (count === undefined) {
    count = new Uint32Array(BIOMES);
    for (let n = 0; n < COUNTED; n += 1) {
      const y = 1 - (2 * (n + 0.5)) / COUNTED;
      const out = Math.sqrt(1 - y * y);
      const x = Math.cos(n * 2.399963) * out;
      const z = Math.sin(n * 2.399963) * out;
      const h = sample(w, x, y, z, 0.02, true);
      count[biomeAt(w, x, y, z, h, slopeOfOut() * (w.eight ? 3 : 1))] += 1;
    }
    counts.set(w, count);
  }
  return count;
}

/** The commonest of a family on this world (by the counts), or -1 where it has none of it. */
function commonest(family: readonly number[], count: ArrayLike<number>): number {
  let best = -1;
  for (const b of family) if (count[b] > 0 && (best < 0 || count[b] > count[best])) best = b;
  return best;
}

/**
 * The palette (palette.ts `huedPaletteOf`'s two halves) with each family in one ink, its commonest kind's, and the steps between the tones made
 * stronger. `count`: how much there is of each kind (`kindsOn`). On a graded world (hue.ts) the coloured half is one ink for
 * all its low ground, and rock and snow stay natural, so the two halves together are still four. An EYE world keeps its rings' own colours.
 */
export function fourInks(w: World, pal: Uint32Array, hue: Hue, count: ArrayLike<number>, palette: Palette, white: number): Uint32Array {
  const was = UNLEAFED.get(pal);
  if (was === undefined) return inked(w, pal, hue, count, palette, white, false);
  const { plain, natural } = was;
  // LEAF COLOUR: every ink as under our own sun, then what grows from the changed palette, so nothing else moves.
  const today = inked(w, plain, hue, count, palette, white, false);
  const out = Uint32Array.from(today);
  const grown = inked(w, pal, hue, count, palette, white, true);
  const dry = commonest(DRY, count);
  const asSand = (b: number): boolean => w.kind !== 'eye' && (b === BIOME.SAVANNA || b === BIOME.TUNDRA) && dry !== b;
  for (const b of LEAVES.keys()) {
    // (Savanna and cold scrub drawn in the sand's ink stay in it, as they look: they darken where the colour is their own.)
    if (asSand(b)) continue;
    for (const k of [b * TONES, (b + BIOMES) * TONES]) out.set(grown.subarray(k, k + TONES), k);
  }
  // (Then fresh water's ink, after the leaf's: the green there is most of.)
  const green = commonest(GREEN, count);
  const living = green >= 0 ? green : dry === BIOME.SAVANNA ? dry : -1;
  // (A graded world's coloured half draws all its low ground in one ink, often the sand's: what grows there keeps that hue and takes
  // the leaf's darkening, or a red sun's woods would look as they did.)
  if (w.kind !== 'eye' && hue.look === 'graded') {
    for (const b of LEAVES.keys()) {
      if (asSand(b)) continue;
      const k = (b + BIOMES) * TONES;
      const by = light(leafOf(today[k + 2], w.sunHeat, palette, LEAVES.get(b))) / Math.max(1, light(today[k + 2]));
      for (let n = 0; n < TONES; n += 1) out[k + n] = shade(today[k + n], by);
      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);
      leafSteps(out, k, white);
    }
  }
  // (And on ground painted its world's own colour, what lives and what looks as if it did goes to the leaf's own colour.)
  let followed: [number, boolean][] = [];
  if (w.kind !== 'eye' && hue.look !== 'not') {
    followed = followSun(out, today, natural, w.sunHeat, hue.look === 'fully' ? [0, BIOMES] : [BIOMES], (b) => LEAVES.has(b) && !asSand(b), 0.86, BIOMES);
    for (const [k] of followed) {
      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);
      leafSteps(out, k, white);
    }
  }
  if ((living >= 0 || followed.length > 0) && (w.sunHeat ?? LEAF_WATER_UNDER) < LEAF_WATER_UNDER) {
    for (const half of [0, BIOMES]) {
      // (The lightest and the darkest of what grows on this half: the woods and grass, and whatever else followed its sun.)
      const inks = [...followed.map(([k]) => k).filter((k) => k >= BIOMES * TONES === (half === BIOMES)), ...[...GREEN, BIOME.SAVANNA].filter((b) => count[b] > 0 && (b !== BIOME.SAVANNA || living === b)).map((b) => (b + half) * TONES)];
      if (inks.length === 0) continue;
      const lum = (k: number): number => light(out[k + 2]);
      const top = inks.reduce((a, b) => (lum(b) > lum(a) ? b : a));
      const low = inks.reduce((a, b) => (lum(b) < lum(a) ? b : a));
      waterFromLeaf(out, (BIOME.SHELF + half) * TONES, top, BIOME.SEA * TONES, white, w.sunHeat, low);
    }
  }
  return out;
}

/** `fourInks` of one palette; `leaves`: the leaves keep their steps. */
function inked(w: World, pal: Uint32Array, hue: Hue, count: ArrayLike<number>, palette: Palette, white: number, leaves: boolean): Uint32Array {
  const out = Uint32Array.from(pal);
  if (w.kind !== 'eye') {
    const green = commonest(GREEN, count);
    const dry = commonest(DRY, count);
    // (Snow's own ink for all of the cold, whichever there is more of: the one made for his eyes, palette.ts SOFT.)
    const cold = BIOME.SNOW;
    const low = green >= 0 && (dry < 0 || count[green] >= count[dry]) ? green : dry;
    const take = (to: number, from: number): void => {
      for (let n = 0; n < TONES; n += 1) out[to * TONES + n] = pal[from * TONES + n];
    };
    for (const [family, own] of [[GREEN, green], [DRY, dry], [COLD, cold]] as const) {
      if (own < 0) continue;
      for (const b of family) {
        take(b, own);
        take(b + BIOMES, hue.look === 'graded' ? (family === COLD ? own : low + BIOMES) : own + BIOMES);
      }
    }
    if (hue.look === 'graded') take(BIOME.ROCK + BIOMES, BIOME.ROCK);
    // Two of water: the open sea one ink, the shallows (and rivers and lakes) the other.
    for (const half of [0, BIOMES]) take(BIOME.DEEP + half, BIOME.SEA);
    // (And its ice, on land or water, one white: a frozen sea is only a water of its own on a world frozen over.)
    if (w.kind !== 'ice') for (const half of [0, BIOMES]) take(BIOME.SEA_ICE + half, cold);
  }
  const blue = palette['royal-blue'] ?? out[BIOME.SEA * TONES + 2];
  for (let b = 0; b < BIOMES * 2; b += 1) {
    const kind = b % BIOMES;
    if (GLOWS.has(kind)) continue;
    const k = b * TONES;
    if (kind === BIOME.SEA_ICE && (w.kind === 'ice' || w.kind === 'eye')) {
      // (Frozen water is still water: bluer than any ice that lies on land.)
      for (let n = 0; n < TONES; n += 1) out[k + n] = mix(out[k + n], shade(blue, 0.5 + 0.25 * n), 0.34);
      continue;
    }
    if (isSea(kind) && kind !== BIOME.SEA_ICE) continue;
    // The tones in strong steps: a shaded face, the ground lying level, a face to the sun.
    const base = out[k + 2];
    out[k + 1] = mix(out[k + 1], shade(base, 0.54), 0.7);
    // (Snow and ice are held under white, for his eyes: palette.ts SOFT. Their level and lit tones stay where that puts them.)
    if (COLD_ALL.has(kind)) continue;
    out[k + 2] = shade(base, 0.86);
    out[k + 3] = mix(out[k + 3], white, 0.12);
    out[k + 4] = mix(out[k + 4], white, 0.34);
    if (leaves && LEAVES.has(kind)) {
      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);
      leafSteps(out, k, white);
    }
  }
  return out;
}

/** The shadow under a cloud: how much of the light it takes (half of that at its rim), and the cloud toward the sun (cover, as globe.ts `cloudAt` has it) it begins at and is whole from. */
export const SHADOW = 0.36;
export const SHADOW_FROM = 0.02;
export const SHADOW_WHOLE = 0.09;
