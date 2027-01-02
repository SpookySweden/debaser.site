/**
 * TERRAIN T1 (R1206-09, SPEC-starfield-terrain.md, "The look"): each world's colours. Every biome has a natural hue, mixed
 * from the site's own dyes (never a written colour: a background is a simulation, and its colours are the dyes), then
 * moved toward its world's own colour (the one the sky already draws it in) so two worlds never look alike and each sits
 * in the theme. Each biome is a ramp of five tones: the shadow end leans cool (toward the world's night colour), the lit
 * end warm (toward its sun's colour), so shading reads as light, not grey.
 *
 * Q2, Luke's answer (2026-12-06, SPEC 58e3fc65): "Natural, tinted (Recommended)": green forests, sand deserts, white ice,
 * blue-teal seas, each shifted toward the world's own colour and the theme. One switch, `LAND_COLOURS`: 'natural' (his
 * answer), 'world' (every biome a shade of the planet's colour) or 'wild' (each world its own invented hues).
 */
import { mix, pixel, shade, wheel, type Palette } from '../../engine';
import { hash32 } from './noise';
import { BELTS, BIOME, BIOMES, biomeAt, isSea, isSeaIce, meansOf } from './biome';
import { airUnder, heatBySun, iceUnder, kindUnder, leafWins, litBySun, lives } from './by-sun';
import { GROWN, brineLives } from './grown/dry';
import { rockOf } from './grown/frost';
import { OUT, RELIEF, sample, type HueWorld, type World } from './planet';
import { deadInks, inLight } from './round/paper-dead';
import { contrastInk, hueOf, huesApart, shareAt, TO_SEA } from './hue';

/** Q2's answer, Luke's (see the header). */
export const LAND_COLOURS: { mode: 'natural' | 'world' | 'wild' } = { mode: 'natural' };

/**
 * How far each biome's natural hue moves toward its world's colour ('natural'). (T3b, coordinator-1206: "the tint as a
 * lean, not a wash": T2's 0.24 and 0.12 paled every biome toward one colour.)
 */
const WORLD_TINT = 0.15;
/** The seas less (water keeps its blue under any world). */
const WATER_TINT = 0.08;
/** How much further from grey each natural hue is pushed before the tint (T3b: the dyes' mixes are muted; greens, ochres, seas stronger). */
const VIVID_LAND = 1.4;
const VIVID_WATER = 1.2;

/** `c` pushed away from its own grey by `k` (1 leaves it), each channel kept in 0..255. */
const vivid = (c: number, k: number): number => {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  const l = (r + g + b) / 3;
  const at = (v: number) => Math.max(0, Math.min(255, Math.round(l + (v - l) * k)));
  return pixel(at(r), at(g), at(b));
};
/** Tones per biome: deep shadow, shadow, middle, lit, highlight. */
export const TONES = 5;

type DyeName = Parameters<typeof dyeOf>[1];
/** A dye from the palette (the engine's names), black where it lacks one. */
const dyeOf = (palette: Palette, name: 'black' | 'nigrosine' | 'royal-blue' | 'mint' | 'tangerine' | 'flavine' | 'rose' | 'emerald' | 'lime' | 'deep-red' | 'deep-green' | 'light-red' | 'moon-ink' | 'sepia-paper' | 'sepia-ink' | 'white' | 'light-blue'): number =>
  palette[name] ?? 0;

/**
 * Each biome's natural hue: a dye, then up to two more mixed in, each by its share. Only dyes the STARFIELDPLUS theme does
 * not repaint (`theme.ts`), so the land keeps its natural colours under every theme; the theme comes in through the world's
 * colour and the sun's.
 */
const NATURAL: Record<number, readonly [DyeName, DyeName, number, DyeName?, number?]> = {
  [BIOME.DEEP]: ['royal-blue', 'nigrosine', 0.62],
  [BIOME.SEA]: ['royal-blue', 'deep-green', 0.22, 'nigrosine', 0.25],
  [BIOME.SHELF]: ['royal-blue', 'emerald', 0.45, 'moon-ink', 0.22],
  [BIOME.SEA_ICE]: ['moon-ink', 'royal-blue', 0.2],
  [BIOME.OLD_ICE]: ['moon-ink', 'royal-blue', 0.6, 'mint', 0.25],
  [BIOME.DUST_ICE]: ['sepia-ink', 'nigrosine', 0.55],
  [BIOME.DARK_ICE]: ['royal-blue', 'moon-ink', 0.22],
  [BIOME.SAND]: ['sepia-paper', 'sepia-ink', 0.18, 'flavine', 0.06],
  [BIOME.GRASS]: ['deep-green', 'lime', 0.45, 'sepia-ink', 0.12],
  [BIOME.SAVANNA]: ['sepia-paper', 'sepia-ink', 0.42, 'lime', 0.22],
  [BIOME.HOT_DESERT]: ['sepia-paper', 'deep-red', 0.2, 'flavine', 0.1],
  [BIOME.COLD_DESERT]: ['sepia-ink', 'sepia-paper', 0.45, 'moon-ink', 0.15],
  [BIOME.FOREST]: ['deep-green', 'emerald', 0.22],
  [BIOME.BOREAL]: ['deep-green', 'nigrosine', 0.35, 'royal-blue', 0.08],
  [BIOME.JUNGLE]: ['deep-green', 'emerald', 0.42, 'lime', 0.08],
  [BIOME.WETLAND]: ['deep-green', 'sepia-ink', 0.38, 'royal-blue', 0.12],
  [BIOME.TUNDRA]: ['sepia-ink', 'moon-ink', 0.42, 'deep-green', 0.12],
  [BIOME.ICE]: ['moon-ink', 'royal-blue', 0.1],
  [BIOME.SNOW]: ['moon-ink', 'white', 0.5],
  [BIOME.ROCK]: ['sepia-ink', 'nigrosine', 0.32, 'moon-ink', 0.16],
  [BIOME.BASALT]: ['nigrosine', 'sepia-ink', 0.25],
  [BIOME.LAVA]: ['rose', 'flavine', 0.42],
  [BIOME.ASH]: ['nigrosine', 'moon-ink', 0.28],
  [BIOME.METAL]: ['moon-ink', 'nigrosine', 0.45, 'royal-blue', 0.08],
  [BIOME.MIRROR]: ['moon-ink', 'light-blue', 0.15],
  [BIOME.RUST]: ['deep-red', 'sepia-ink', 0.4, 'light-red', 0.18],
  // (T3b, coordinator-1206: "dark maria against bright highlands") Highlands light and a little warm; maria near black.
  // (T3b2: the highlands a mid-light grey, not T3b's near-white, so their lit tones have room to step and crater rims and
  // shadows read in them; the maria darker to keep them apart.)
  [BIOME.REGOLITH]: ['nigrosine', 'moon-ink', 0.55, 'sepia-paper', 0.15],
  [BIOME.MARE]: ['nigrosine', 'moon-ink', 0.04, 'sepia-ink', 0.12],
  // (WORLD PASTS: `deadTones` puts its own inks here.)
  [BIOME.UPLAND]: ['nigrosine', 'moon-ink', 0.68, 'sepia-paper', 0.15],
  [BIOME.RAY]: ['nigrosine', 'moon-ink', 0.9, 'sepia-paper', 0.1],
  [BIOME.FROST]: ['moon-ink', 'white', 0.5],
  [BIOME.DUNES]: ['sepia-paper', 'deep-red', 0.26, 'flavine', 0.12],
  [BIOME.SALT]: ['sepia-paper', 'moon-ink', 0.55],
  [BIOME.CRUST]: ['sepia-paper', 'moon-ink', 0.55],
  [BIOME.MUD]: ['sepia-paper', 'sepia-ink', 0.26, 'tangerine', 0.08],
  [BIOME.BLUSH]: ['moon-ink', 'light-red', 0.5, 'nigrosine', 0.06],
  [BIOME.BLOOM]: ['deep-red', 'light-red', 0.45, 'sepia-paper', 0.36],
  [BIOME.SILT]: ['sepia-paper', 'sepia-ink', 0.6, 'tangerine', 0.05],
  [BIOME.CRACK]: ['sepia-ink', 'nigrosine', 0.32, 'moon-ink', 0.1],
  [BIOME.BRINE]: ['light-blue', 'emerald', 0.4, 'nigrosine', 0.3],
  [BIOME.BRINE_DEEP]: ['royal-blue', 'emerald', 0.45, 'nigrosine', 0.48],
  // (GROWN.dunes: brown bare ground; the three after it are mixed from it, the sand and the pans: BETWEEN.)
  [BIOME.BARE]: ['sepia-paper', 'sepia-ink', 0.3, 'deep-red', 0.14],
  [BIOME.THIN_SAND]: ['sepia-ink', 'sepia-paper', 0.5],
  [BIOME.HALF_SAND]: ['sepia-ink', 'sepia-paper', 0.5],
  [BIOME.SALT_SAND]: ['sepia-paper', 'moon-ink', 0.3],
  [BIOME.LOOSE_SAND]: ['sepia-paper', 'deep-red', 0.26, 'flavine', 0.12],
  // (Its tones are the shallows' own lightest: `reefTones`.)
  [BIOME.REEF]: ['royal-blue', 'emerald', 0.45, 'moon-ink', 0.22],
};

/** THE DRIED SEA (grown/dry.ts) on a SALT world: its last pool, a brine, dark and greener than any sea; and its two rims where nothing lives in it: white, and a pale green. */
const BRINE: typeof NATURAL = {
  [BIOME.SHELF]: ['light-blue', 'deep-green', 0.42, 'sepia-paper', 0.3],
  [BIOME.SEA]: ['deep-green', 'light-blue', 0.26, 'nigrosine', 0.3],
  [BIOME.DEEP]: ['deep-green', 'royal-blue', 0.3, 'nigrosine', 0.55],
};
const LIFELESS: typeof NATURAL = {
  [BIOME.BLUSH]: ['moon-ink', 'mint', 0.12, 'nigrosine', 0.08],
  [BIOME.BLOOM]: ['moon-ink', 'mint', 0.4, 'deep-green', 0.24],
};
/** Whether a world is drawn with the dried sea's inks. */
export const isDried = (w: Pick<World, 'kind' | 'dry'>): boolean => w.dry !== undefined || (w.kind === 'salt' && GROWN.dry);
/** The mud of a sea that shrank lies beside sand, not salt: darker, or its floor is not seen from afar. */
const FLOOR_MUD: (typeof NATURAL)[number] = ['sepia-paper', 'sepia-ink', 0.44, 'tangerine', 0.06];
/** Whether some of a world's ground is what a sea left: a SALT world's pans, or the floors of seas that shrank (grown/seas.ts). */
export const hasFloors = (w: Pick<World, 'kind' | 'dry' | 'seas'>): boolean => isDried(w) || w.seas !== undefined;
/** What a kind of ground is made of on this world. (A world known only by its first facts is asked for its colour from afar, which has no rim in it.) */
const naturalOf = (w: World, b: number): (typeof NATURAL)[number] => {
  // (A SALT world's one rock, RUST there, and a crack in dried mud are bare rock's grey brown: drawn as ROCK itself its thin lines broke up into loose stones close up.)
  if (b === BIOME.RUST && (w.kind === 'salt' || isDried(w))) return NATURAL[BIOME.ROCK];
  if (!hasFloors(w)) return NATURAL[b];
  if (b === BIOME.MUD && !isDried(w)) return FLOOR_MUD;
  if ((b === BIOME.BLUSH || b === BIOME.BLOOM) && w.plates !== undefined && !brineLives(w.thick, meansOf(w).global)) return LIFELESS[b];
  return (isDried(w) ? BRINE[b] : undefined) ?? NATURAL[b];
};

/** Tints made of two grounds: this one, of these two, so much of the second. */
const BETWEEN = [[BIOME.THIN_SAND, BIOME.BARE, BIOME.DUNES, 1 / 3], [BIOME.HALF_SAND, BIOME.BARE, BIOME.DUNES, 2 / 3], [BIOME.SALT_SAND, BIOME.SALT, BIOME.DUNES, 1 / 2], [BIOME.LOOSE_SAND, BIOME.BARE, BIOME.DUNES, 1]] as const;
/** (THIRST's in-between kinds have no hue of their own: `mixBelts`.) */
const MIXED: ReadonlySet<number> = new Set(BELTS.map(([kind]) => kind));
/** Each in-between kind's tones in a half of a palette that begins at `from`: its green's and its bare ground's, by how much of it is green; `strong` 0 to 1: how far a band stands out of the belt's one tone. */
export function mixBelts(pal: Uint32Array, from = 0, strong = 1): void {
  for (const [kind, green, bare, share, own] of BELTS) for (let n = 0; n < TONES; n += 1) pal[from + kind * TONES + n] = mix(pal[from + bare * TONES + n], pal[from + green * TONES + n], share + (own - share) * strong);
}

/** Biomes whose lit tones step further toward white (T3b2: an airless world's highlands). */
const STEP_LIT: ReadonlySet<number> = new Set([BIOME.REGOLITH]);
/**
 * Ground with no colour of its own (an airless world's highlands and maria, a volcanic world's basalt and ash: a grey with a
 * little of the world in it), whose lit tones take the sun's light as value, never its hue. TRUE COLOUR (coordinator-1211,
 * 2026-12-13: "the body keeps its own hue up close and the sun's light changes value, not hue"): a fifth of a dim sun's colour
 * was the whole hue of a near-grey rock, so a world blue from afar read purple close up, an orange one yellow-green. Every
 * other biome's lit end still leans to its sun (SPEC-starfield-terrain).
 */
const SUN_AS_VALUE: ReadonlySet<number> = new Set([BIOME.REGOLITH, BIOME.MARE, BIOME.BASALT, BIOME.ASH]);

/** Biomes that make their own light (drawn at full tone by night too). */
export const GLOWS: ReadonlySet<number> = new Set([BIOME.LAVA]);

export type Inks = {
  /** The world's own colour, as the sky draws it now (sim.ts `planetColour`). */
  world: number;
  /** Its sun's colour (the lit end leans to it). */
  sun: number;
};

/** A colour made lighter toward white by `by` (0 to 1), keeping its hue. */
const lighter = (c: number, by: number, white: number): number => mix(c, white, by);
/** How light a colour looks (0 to 255). */
const lightness = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/**
 * `c`, lightened toward white until it is at least as light as `than`: a lit tone tinted by a dim sun (a pale blue on white
 * ice) must still be lighter than the tone below it.
 */
const atLeast = (c: number, than: number, white: number): number => {
  let out = c;
  for (let n = 0; n < 8 && lightness(out) < lightness(than); n += 1) out = lighter(out, 0.2, white);
  return out;
};
/**
 * `c` in the sun's light `by` of the way (`SUN_AS_VALUE`): as light as `c` mixed that far toward the sun, in `c`'s own hue
 * (darkened or brightened, and past its brightest toward white, never toward the sun's colour).
 */
const litBy = (c: number, sun: number, by: number, white: number): number => {
  const want = Math.round(lightness(mix(c, sun, by)));
  // (Where brightening clips a channel, the rest of the way is toward white.)
  return atLeast(shade(c, want / Math.max(1, lightness(c))), pixel(want, want, want), white);
};

/**
 * SOFT SNOW (Luke, 2026-12-22, shown snow at its full white, he has poor eyesight: "Yes, softer snow"): a view full of sunlit snow is held a
 * little below white: the light (of white's 1) its middle, lit and highest tones have at most, from orbit and near the ground. Close up a
 * slope in the sun is told from one it only grazes, and both from the shaded one, which is as it was. Ice, the whole
 * ground of an ice world and patches in snow elsewhere, and the frozen sea are held just under the snow close up (from orbit they already
 * are), for the same eyes: or they would now be the brightest ground there is.
 */
const SOFT: ReadonlyMap<number, { far?: readonly number[]; near: readonly number[] }> = new Map([
  [BIOME.SNOW, { far: [0.83, 0.89, 0.91], near: [0.73, 0.79, 0.8] }],
  [BIOME.ICE, { near: [0.7, 0.77, 0.78] }],
  [BIOME.SEA_ICE, { near: [0.7, 0.77, 0.78] }],
  // (WORLD PASTS: frost that never melts, and the pale dust of a young hit.)
  [BIOME.FROST, { far: [0.73, 0.79, 0.8], near: [0.73, 0.79, 0.8] }],
  [BIOME.RAY, { far: [0.7, 0.77, 0.78], near: [0.7, 0.77, 0.78] }],
]);
/** SALT WORLDS (salt.ts): their pans fill a view from every height, so they are held to snow's near limit from orbit too, and turned less to blue (salt, not ice). */
const SOFT_SALT: readonly number[] = [0.73, 0.79, 0.8];
const SALT_COOL = 0.14;
/** The ridges on the salt of a dried sea (grown/dry.ts): its palest, whichever way they face, and no paler than any snow. */
const SOFT_CRUST: readonly number[] = [0.78, 0.79, 0.8];
/** How far a held tone of snow turns to the blue of the open sky on it (deeper by colour: by light alone it goes grey), and on snow in its world's own colour. */
const SOFT_COOL = 0.6;
const SOFT_COOL_OWN = 0.45;
/** ...and how much of that turn it has from orbit. */
const SOFT_COOL_FAR = 0.4;
/** The heights over the ground (radii) at which snow has all of its near tones, and none of them. */
const SOFT_LOW = 0.05;
const SOFT_HIGH = 0.8;
/** How much of its near tones snow has, seen from `high` radii over the ground (Infinity: from far off). */
export function softNear(high: number): number {
  const t = Math.log(SOFT_HIGH / Math.max(1e-9, high)) / Math.log(SOFT_HIGH / SOFT_LOW);
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}
/**
 * `c` held to `most` of white's light and turned `by` of the way to `cool`'s hue: every tone by the same share, held or not, so the lit ones
 * still lean to their sun more than the middle one, and no sun's pink is left in the ice beside blue snow.
 */
const heldTo = (c: number, most: number, cool: number, by: number): number => {
  const want = Math.round(Math.min(lightness(c) / 255, most) * 255);
  const grey = pixel(want, want, want);
  return mix(keepLight(c, grey), keepLight(cool, grey), by);
};

/**
 * A world's palette: `BIOMES x TONES` colours (biome b's tones at b*TONES .. b*TONES+4), from the dyes the sky is drawn with
 * and the world's and sun's colours. Made once per world and theme, then read per cell. `near`: its snow as from the ground (SOFT).
 */
/** The dust on old ice is the world's own rock, blown: so much of its colour. */
const DUST_TINT = 0.32;
export function paletteOf(w: World, palette: Palette, inks: Inks, mode: (typeof LAND_COLOURS)['mode'] = LAND_COLOURS.mode, near = false, sunned: number | null | undefined = heatBySun(w.sunHeat)): Uint32Array {
  const out = new Uint32Array(BIOMES * TONES);
  const white = dyeOf(palette, 'white');
  const heat = sunned ?? undefined;
  // (WORLDS BY THEIR SUN, by-sun.ts: `heat` is its sun's, none with the switch off or asked for as under ours, `null`. The blue of the open sky on snow is that sky's.)
  const openSky = mix(dyeOf(palette, 'light-blue'), white, 0.5);
  const cool = heat === undefined ? openSky : airUnder(openSky, heat, false);
  const bright = litBySun(white, heat);
  const coolBy = mode === 'natural' ? SOFT_COOL : SOFT_COOL_OWN;
  // The night colour: the deep blue of the sky's own night, a little of the world in it.
  const night = mix(mix(dyeOf(palette, 'nigrosine'), dyeOf(palette, 'royal-blue'), 0.3), inks.world, 0.12);
  for (let b = 0; b < BIOMES; b += 1) {
    if (MIXED.has(b)) continue;
    const [first, second, part, third, part3] = naturalOf(w, b);
    let base = mix(dyeOf(palette, first), dyeOf(palette, second), part);
    if (third !== undefined && part3 !== undefined) base = mix(base, dyeOf(palette, third), part3);
    // (THE SEAS THAT SHRINK: the last water of a fallen sea is no part of its world's rock: leaning to a yellow world's colour it was a meadow's green.)
    if (mode === 'natural' && w.seas !== undefined && (b === BIOME.BRINE || b === BIOME.BRINE_DEEP)) base = vivid(base, VIVID_WATER);
    else if (mode === 'natural') base = mix(vivid(base, b <= BIOME.SEA_ICE || isSeaIce(b) ? VIVID_WATER : VIVID_LAND), inks.world, b <= BIOME.SEA_ICE || b === BIOME.OLD_ICE || b === BIOME.DARK_ICE ? WATER_TINT : b === BIOME.DUST_ICE ? DUST_TINT : WORLD_TINT);
    else if (mode === 'world') {
      // Every biome a shade of the world's colour, by how light its natural hue is.
      const light = ((base & 255) + ((base >>> 8) & 255) + ((base >>> 16) & 255)) / 765;
      base = light < 0.5 ? shade(inks.world, 0.25 + light * 1.2) : mix(inks.world, white, (light - 0.5) * 1.2);
    } else {
      // Its own invented hue per biome, from the world's seed, at the natural hue's lightness.
      const light = ((base & 255) + ((base >>> 8) & 255) + ((base >>> 16) & 255)) / 765;
      base = mix(shade(wheel(hash32(w.seed, b) / 4294967296), 0.35 + light * 0.6), base, 0.35);
    }
    if (heat !== undefined) base = mode === 'natural' ? kindUnder(b, base, heat) : litBySun(base, heat);
    const k = b * TONES;
    if (GLOWS.has(b)) {
      out[k] = shade(base, 0.55);
      out[k + 1] = shade(base, 0.75);
      out[k + 2] = base;
      out[k + 3] = lighter(base, 0.2, white);
      out[k + 4] = lighter(base, 0.4, white);
      continue;
    }
    out[k] = mix(shade(base, 0.32), night, 0.4);
    out[k + 1] = mix(shade(base, 0.62), night, 0.2);
    out[k + 2] = base;
    // Water lightens and takes the sun's colour less than land: a deep sea's lit side stays a sea, not a beach.
    // (Old ice and dusty ice are ground, not water: they take the sun as land does.)
    const water = isSea(b) && b !== BIOME.OLD_ICE && b !== BIOME.DUST_ICE && b !== BIOME.DARK_ICE;
    // (T3b: the lit end lightens less, so a high sun no longer washes the land toward white, and takes a little more of
    // the sun so pale ice still leans to a pale blue sun; T2: 0.14/0.32 white, 0.14/0.28 sun.)
    // (T3b2: an airless world's highlands step further toward white, as T2's did: with no air and no colour, their light
    // and shade is all the relief they show.)
    const steps = STEP_LIT.has(b);
    // (A SALT world's sand and rock too: a sand part pink, part gold is a colour too many.)
    const sunned2 = SUN_AS_VALUE.has(b) || w.kind === 'salt' ? (c: number, by: number) => litBy(c, inks.sun, by, white) : (c: number, by: number) => mix(c, inks.sun, by);
    // (WORLDS BY THEIR SUN: its light is in the ink already, so a lit slope is only lighter: lit twice, an olive meadow was rust.)
    const sunlit = heat === undefined ? sunned2 : (c: number, by: number) => mix(sunned2(c, by), litBy(c, inks.sun, by, white), leafWins(heat));
    out[k + 3] = atLeast(sunlit(lighter(base, steps ? 0.16 : 0.08, bright), water ? 0.1 : 0.16), out[k + 2], white);
    out[k + 4] = atLeast(sunlit(lighter(base, water ? 0.18 : steps ? 0.36 : 0.2, bright), water ? 0.16 : 0.2), out[k + 3], white);
    // (...and a leaf on a sunny slope is the same leaf in more light: so many times lighter, never whitened. A dash of white made dark plum a pale mauve, and its rivers were lost in it.)
    if (heat !== undefined && lives(b)) for (const [n, more] of [[3, 1.3], [4, 1.5]] as const) out[k + n] = mix(out[k + n], atLeast(shade(base, more), out[k + n - 1], white), leafWins(heat));
    const crust = b === BIOME.CRUST;
    const salt = (w.kind === 'salt' || hasFloors(w)) && (b === BIOME.SALT || crust);
    const soft = crust ? SOFT_CRUST : salt ? SOFT_SALT : SOFT.get(b)?.[near ? 'near' : 'far'];
    // (One blue for the three, as pale as the lightest can be: a blue made light turns paler, so the middle one would have the strongest.)
    const pale = soft === undefined ? cool : keepLight(heat !== undefined && (b === BIOME.ICE || b === BIOME.SEA_ICE) ? iceUnder(heat) : cool, shade(white, soft[2]));
    if (soft !== undefined) for (let n = 0; n < 3; n += 1) out[k + 2 + n] = heldTo(out[k + 2 + n], soft[n], pale, salt ? SALT_COOL : near ? coolBy : coolBy * SOFT_COOL_FAR);
  }
  for (const [b, one, two, part] of BETWEEN) for (let n = 0; n < TONES; n += 1) out[b * TONES + n] = mix(out[one * TONES + n], out[two * TONES + n], part);
  mixBelts(out);
  return out;
}

/**
 * DUST ON ICE is rock ground fine and rusted: brown to rust to grey on every world. It leans to its world's own colour as far as it stays so, and never toward green, which means life (its land keeps that colour whole; what has lain
 * on ice for thousands of millions of years doesn't). As light as the natural tones have it, in both halves.
 */
function dustTones(a: Uint32Array, b: Uint32Array, palette: Palette, own: number): void {
  const rust = mix(dyeOf(palette, 'sepia-ink'), dyeOf(palette, 'tangerine'), 0.3);
  const ground = [0.4, 0.25, 0.1, 0].map((by) => mix(rust, keepLight(own, rust), by)).find((c) => (c & 255) > 1.2 * ((c >>> 8) & 255)) ?? rust;
  for (let k = BIOME.DUST_ICE * TONES; k < (BIOME.DUST_ICE + 1) * TONES; k += 1) a[k] = b[k] = keepLight(ground, a[k]);
  // (Nor is ice green: under a yellow sun or on a green world its blue went over to it.)
  for (const g of [BIOME.OLD_ICE, BIOME.DARK_ICE]) for (let k = g * TONES; k < (g + 1) * TONES; k += 1) a[k] = b[k] = notGreen(a[k]);
}
/** A colour whose green is stronger than its blue: the two change places by as much as it takes, and it stays as light. */
const notGreen = (c: number): number => {
  const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  return g <= 0.94 * b ? c : keepLight(pixel(Math.min(r, Math.round(0.9 * g)), Math.round(0.94 * g), g), c);
};

/** REEFS AND RINGS (grown/reefs.ts): a reef has no colour of its own but the lightest of the shallows it stands in, a tone lighter in shade too. In both halves of a table that has two. */
export function reefTones(out: Uint32Array): void {
  for (let half = 0; half < out.length; half += BIOMES * TONES) for (let n = 0; n < TONES; n += 1) out[half + BIOME.REEF * TONES + n] = out[half + BIOME.SHELF * TONES + Math.min(TONES - 1, n < 2 ? n + 1 : TONES - 1)];
}

/** Lightness (as the eye weighs red, green and blue). */
const lumaOf = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/**
 * `hued` at `natural`'s lightness, its hue kept: the hue rule changes a land's hue, never its light, so the shape that lightness
 * carries (highland relief, far ground through the haze) reads the same on a hued world (coordinator-1211, 12-13: "Hue is
 * allowed to change and lightness carries the shape"). Scaled, then lifted toward white where scaling alone tops out.
 */
export function keepLight(hued: number, natural: number): number {
  const want = lumaOf(natural);
  const have = lumaOf(hued);
  let r = hued & 255;
  let g = (hued >>> 8) & 255;
  let b = (hued >>> 16) & 255;
  if (have < 1) {
    r = g = b = want;
  } else {
    const k = want / have;
    r *= k;
    g *= k;
    b *= k;
    const top = Math.max(r, g, b);
    if (top > 255) {
      r = (r * 255) / top;
      g = (g * 255) / top;
      b = (b * 255) / top;
      const now = 0.3 * r + 0.59 * g + 0.11 * b;
      const lift = now >= 255 ? 1 : Math.min(1, Math.max(0, (want - now) / (255 - now)));
      r += (255 - r) * lift;
      g += (255 - g) * lift;
      b += (255 - b) * lift;
    }
  }
  const q = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return ((hued & 0xff000000) | (q(b) << 16) | (q(g) << 8) | q(r)) >>> 0;
}

/**
 * THE HUE RULE's palette (hue.ts): two halves of BIOMES x TONES, the natural one first (biomes 0 .. BIOMES-1) and the
 * world's own colour second (biome + BIOMES). Which half a point takes is the globe's (shareAt). A fully hued world reads
 * its hued half in both; a natural world its natural half in both. Water stays natural in either: the one contrast that
 * keeps a hued world's shape. A graded world's hued half is drawn in an ink at least FROM_SEA degrees from its sea's hue,
 * from a soft tint to its loudest dye by the world's seed (Luke: "Varies by world").
 */
/** An EYE world's hot middle keeps at least this far (degrees of hue) from its green ring: reds, pinks and oranges, never lime or olive, which read as more ring. */
export const FROM_RING = 90;

/** Loose dry ground: sand of every kind, and the soil of cold scrub. */
const SANDY = [BIOME.COLD_DESERT, BIOME.SAND, BIOME.HOT_DESERT, BIOME.DUNES, BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.LOOSE_SAND] as const;

/** How light a SHATTERED world's rock is beside the same rock elsewhere. */
const YOUNG_ROCK = 0.68;

/** The palette's places that differ between a world seen from orbit and from near the ground (SOFT), in both its halves. */
export const SOFT_AT: readonly number[] = [...SOFT.keys()].flatMap((b) => [b, b + BIOMES].flatMap((h) => [2, 3, 4].map((n) => h * TONES + n)));

/** (`sunned`: its sun's heat, where that light colours the land; `null`: as under ours. by-sun.ts.) */
export function huedPaletteOf(w: World | HueWorld, palette: Palette, inks: Inks, near = false, sunned: number | null | undefined = heatBySun(w.sunHeat)): Uint32Array {
  const H = hueOf(w);
  const heat = sunned ?? undefined;
  // (paletteOf reads only a world's seed and kind.)
  const a = paletteOf(w as World, palette, inks, LAND_COLOURS.mode, near, heat ?? null);
  let inksH = inks;
  const hot = (c: number): boolean => H.field !== 'eye' || huesApart(c, a[BIOME.FOREST * TONES + 2]) >= FROM_RING;
  const dyes = () => Object.values(palette).filter((c): c is number => typeof c === 'number' && hot(c));
  // (WORLDS BY THEIR SUN: its ground has its rock's colour, rock-ink.ts, and no dye is chosen for it by its seed.)
  if (heat !== undefined) inksH = inks;
  else if (H.look === 'graded') {
    inksH = { ...inks, world: contrastInk(a[BIOME.SEA * TONES + 2], [inks.sun, inks.world].filter(hot), dyes(), H.loud) };
  } else if (H.look === 'fully' && w.hasSea) {
    // A fully hued world with seas keeps its land 60° or more from the sea's hue too (coordinator-1211, 12-13: a blue world
    // with blue seas read the same as a natural one): its own ink if that is far enough, else the sun's, else the nearest dye.
    inksH = { ...inks, world: contrastInk(a[BIOME.SEA * TONES + 2], [inks.world, inks.sun], dyes(), 0, TO_SEA) };
  }
  const b = paletteOf(w as World, palette, inksH, 'world', near, heat ?? null);
  for (let k = 0; k < (BIOME.SEA_ICE + 1) * TONES; k += 1) b[k] = a[k];
  // Land: its own hue at the natural tone's lightness.
  for (let k = (BIOME.SEA_ICE + 1) * TONES; k < b.length; k += 1) b[k] = keepLight(b[k], a[k]);
  // (What lives has its leaf's colour and not its rock's, on every world: a meadow under a sun like ours stood brick red on red rock.)
  if (heat !== undefined) for (let k = 0; k < b.length; k += 1) if (lives(Math.floor(k / TONES))) b[k] = a[k];
  // (WORLDS BY THEIR SUN: sand and dry soil are their rock ground fine, and fine grains throw more light back as it came: half their rock's hue. Brightened to their lightness whole, rust glowed like embers in a dark meadow.)
  if (heat !== undefined) for (const g of SANDY) for (let k = g * TONES; k < (g + 1) * TONES; k += 1) b[k] = mix(b[k], a[k], 0.55);
  // (Ice is no part of its rock: old ice is blue on any world. Its dust is, and has the rock's colour.)
  for (const g of [BIOME.OLD_ICE, BIOME.DARK_ICE]) for (let k = g * TONES; k < (g + 1) * TONES; k += 1) b[k] = a[k];
  // (THE SEAS THAT SHRINK: salt, brine and what lives in it have their own colour on any world: they are no part of its rock.)
  if ('seas' in w && w.seas !== undefined) for (const g of [BIOME.SALT, BIOME.CRUST, BIOME.BLUSH, BIOME.BLOOM, BIOME.BRINE, BIOME.BRINE_DEEP]) for (let k = g * TONES; k < (g + 1) * TONES; k += 1) b[k] = a[k];
  // (Its mud half: all in a green world's own green, a dried floor was a meadow.)
  if ('seas' in w && w.seas !== undefined) for (const g of [BIOME.MUD, BIOME.SILT, BIOME.CRACK]) for (let k = g * TONES; k < (g + 1) * TONES; k += 1) b[k] = mix(a[k], b[k], 0.4);
  // (SHATTERED WORLDS: dark rock with a breath of the world's own colour, so the scarps and the seams are the loudest things; lava and its crust in their own.)
  if (w.kind === 'shattered') for (let k = (BIOME.SEA_ICE + 1) * TONES; k < b.length; k += 1) {
    const glow = Math.floor(k / TONES) === BIOME.LAVA || Math.floor(k / TONES) === BIOME.RUST;
    b[k] = glow ? a[k] : shade(mix(a[k], b[k], 0.3), YOUNG_ROCK);
    if (!glow) a[k] = shade(a[k], YOUNG_ROCK);
  }
  // (ICE: a frozen world's bare ground is its own rock, in both halves: each tone as light as it was.)
  const rock = rockOf(w, palette);
  if (rock !== null) for (let k = (BIOME.SEA_ICE + 1) * TONES; k < b.length; k += 1) if (Math.floor(k / TONES) !== BIOME.OLD_ICE && Math.floor(k / TONES) !== BIOME.DARK_ICE && !SOFT.has(Math.floor(k / TONES))) a[k] = b[k] = keepLight(rock, a[k]);
  dustTones(a, b, palette, inks.world);
  mixBelts(b);
  const out = new Uint32Array(a.length * 2);
  out.set(H.look === 'fully' ? b : a, 0);
  out.set(H.look === 'not' ? a : b, a.length);
  reefTones(out);
  if ('past' in w && w.past !== undefined && w.past.dead && !w.past.iron) deadTones(out);
  return out;
}

/** WORLD PASTS: the six inks of a world without water (round/paper-dead.ts), all of its own colour, in the place of its dust, its floods and the rest; in both halves of a table. Its five tones are the paper's lights: two of shade, evening, plain, sun. */
const DEAD_AT = [BIOME.REGOLITH, BIOME.UPLAND, BIOME.MARE, BIOME.RAY, BIOME.FROST, BIOME.ROCK] as const;
function deadTones(out: Uint32Array): void {
  const own = out[(BIOMES + BIOME.REGOLITH) * TONES + 2];
  const inks = deadInks(own & 255, (own >>> 8) & 255, (own >>> 16) & 255);
  for (let k = 0; k < 6; k += 1) {
    const ink: [number, number, number] = [inks[k * 3], inks[k * 3 + 1], inks[k * 3 + 2]];
    const [shaded, lit] = [inLight(ink, 0), inLight(ink, 2)];
    // (Level ground by day is drawn in the fourth tone: that is the plain ink; the third is evening's.)
    const tones = [shaded.map((v) => v * 0.55), shaded, ink.map((v) => v * 0.8), ink, lit];
    for (let half = 0; half < 2; half += 1) for (let n = 0; n < TONES; n += 1) out[(half * BIOMES + DEAD_AT[k]) * TONES + n] = pixel(Math.round(tones[n][0]), Math.round(tones[n][1]), Math.round(tones[n][2]));
  }
}

/** Kinds that are no part of a world's bare ground: ice and snow lie on it, these grow on it. */
const NOT_GROUND: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.TUNDRA, BIOME.GRASS, BIOME.SAVANNA, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, ...BELTS.map(([b]) => b)]);
const LAND_SEEN = 400;
const asLight = (v: number): number => (v / 255) ** 2.2;
/**
 * THE COLOUR OF A DRY WORLD'S LAND, as its drawn ball has it: the mean, as light, of its bare ground (sea, ice and what grows left out; all of its land where there is hardly any bare), each kind by its share of the ball and in the
 * half the hue rule gives it there (hue.ts `shareAt`, as globe.ts picks it). Out of this one colour come the inks of its paper (round/paper-dead.ts `deadInks`), so that it stays the world it is. `hued`: `huedPaletteOf` for it.
 * Once a world. (A world without air has one ground: its colour is that ground's own, REGOLITH in the hued half.)
 */
export function landColour(w: World, hued: Uint32Array): [number, number, number] {
  // (Its ground before anything fell on it: what lies there is told by its climate, not by its past.)
  const past = w.past;
  w.past = undefined;
  try {
    return landSeen(w, hued);
  } finally {
    w.past = past;
  }
}
function landSeen(w: World, hued: Uint32Array): [number, number, number] {
  const H = hueOf(w);
  const sums = [new Float64Array(4), new Float64Array(4)];
  for (let n = 0; n < LAND_SEEN; n += 1) {
    const y = 1 - (2 * (n + 0.5)) / LAND_SEEN;
    const q = Math.sqrt(1 - y * y);
    const [x, z] = [q * Math.cos(n * 2.399963229728653), q * Math.sin(n * 2.399963229728653)];
    const h = sample(w, x, y, z, 0.03, true);
    const b = biomeAt(w, x, y, z, h, Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF);
    if (isSea(b) || GLOWS.has(b)) continue;
    const half = H.look === 'fully' || (H.look === 'graded' && shareAt(H, h, x) > 0.5) ? BIOMES : 0;
    const c = hued[(b + half) * TONES + 2];
    for (const sum of NOT_GROUND.has(b) ? [sums[1]] : sums) { for (let k = 0; k < 3; k += 1) sum[k] += asLight((c >>> (8 * k)) & 255); sum[3] += 1; }
  }
  const sum = sums[0][3] > LAND_SEEN * 0.05 ? sums[0] : sums[1];
  if (sum[3] === 0) { const c = hued[(BIOMES + BIOME.REGOLITH) * TONES + 2]; return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; }
  return [0, 1, 2].map((k) => 255 * (sum[k] / sum[3]) ** (1 / 2.2)) as [number, number, number];
}
