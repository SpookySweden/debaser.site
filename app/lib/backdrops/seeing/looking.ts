/**
 * FOUR WAYS OF SEEING, where OMEGA's drawing asks (`layers.ts` does the looking, `matter.ts` says what is there; Luke, 2026-12-22, of the
 * sixteen pictures: "Yes, natural first (Recommended)", "Yes, WEIGHT (Recommended)"). Today's clouds know no dust and no hardness of light,
 * so `cloudSeen` reads them out of the numbers the gas is drawn from now. NEBULAE's clouds say them outright, and then that part goes.
 */
import { mix, pixel, type Palette } from '../engine';
import type { Values } from '../knobs';
import { HEARTH } from '../starfieldplus/hearth';
import { BIOME, BIOMES } from '../starfieldplus/terrain/biome';
import { TONES } from '../starfieldplus/terrain/palette';
import { along, eyeOf, isLens, LENS_UNDER, newSeen, SEEING, see, sunPlace, sunShare, warmEnough, type Eye, type LayerId, type LensId, type Seen } from './layers';
import { fades, nothing, strips } from './matter';

export { SEEING };

/** The layers asked for by name (NATURAL goes by its COLOURS: `seeThrough`). */
const READY: readonly unknown[] = ['gases', 'heat', 'weight'];
/** The layer the picture is seen through; null: none, the picture as it always was. */
export const looking = (): LayerId | null => (SEEING.layer === 'off' ? null : SEEING.layer);
/**
 * Sets it for the picture about to be drawn, from OMEGA's settings: GASES, HEAT and WEIGHT by name; else NATURAL in COLOURS TRUE, and in any other
 * COLOURS the free colours OMEGA always had (no layer). No settings: none.
 */
export function seeThrough(values: Values | null): void {
  SEEING.layer = layerOfValues(values);
  SEEING.lens = lensOfValues(values);
}
/** Which of the five a galaxy seen whole is asked for in (none while HEARTH is off). */
export const lensOfValues = (values: Values | null): LensId | null => (HEARTH.on && isLens(values?.layer) ? values.layer : null);
export function layerOfValues(values: Values | null): LayerId | 'off' {
  const lens = lensOfValues(values);
  if (lens !== null) return LENS_UNDER[lens];
  return (READY.includes(values?.layer) ? values?.layer : values?.colours === 'true' ? 'natural' : 'off') as LayerId | 'off';
}

/** A sun's surface, kelvin, from its heat (`cyclical/variety.ts`'s `kelvinOf`). */
const kelvinOf = (heat: number): number => 3200 * 4.4 ** Math.max(0, Math.min(1, heat));
const inked = (ink: readonly number[], much: number): number => pixel(Math.round(255 * Math.min(1, ink[0] * much)), Math.round(255 * Math.min(1, ink[1] * much)), Math.round(255 * Math.min(1, ink[2] * much)));

/**
 * What the drawing asks over and over, worked out once for a layer and a palette: a sun's ink by its heat (in 256 steps), and the grains' 256 (made
 * again as the view rises out of the galaxy, in 32 steps).
 */
type Kept = { suns: Uint32Array; grains: Uint32Array; grainsAt: number };
const keptInks = new WeakMap<Eye, Kept>();
function keptOf(eye: Eye): Kept {
  let kept = keptInks.get(eye);
  if (kept === undefined) {
    keptInks.set(eye, (kept = { suns: new Uint32Array(256), grains: new Uint32Array(256), grainsAt: -1 }));
    for (let n = 0; n < 256; n += 1) kept.suns[n] = sunInkOf(eye, n / 255);
  }
  return kept;
}
/** A sun near enough to be a body. GASES' hydrogen filter is what solar telescopes look through: its glowing skin, gold here, is what there is to see. */
export const sunInk = (layer: LayerId, palette: Palette, heat: number): number => keptOf(eyeOf(layer, palette)).suns[Math.round(255 * Math.max(0, Math.min(1, heat)))];
function sunInkOf(eye: Eye, heat: number): number {
  const { layer } = eye;
  if (layer === 'gases') return inked(eye.hydrogen, 0.8);
  return inked(along(eye.suns, sunPlace(kelvinOf(heat))), Math.min(1, sunShare(layer, kelvinOf(heat))));
}
/** Far stars: six kinds, the hottest first (`draw-marks.ts` STAR_HEAT). */
export function starInks(layer: LayerId, palette: Palette, out: Uint32Array): Uint32Array {
  const eye = eyeOf(layer, palette);
  for (let n = 0; n < out.length; n += 1) {
    const kelvin = kelvinOf(1 - n / (out.length - 1));
    out[n] = inked(along(eye.suns, sunPlace(kelvin)), Math.min(1, sunShare(layer, kelvin)));
  }
  return out;
}
/** The galaxy's own far suns (its body): the old ones cool and gold, the young ones hot and blue, and round the young ones the red of the gas they light. */
export function grainInksInto(layer: LayerId, palette: Palette, outside: number, out: Uint32Array): void {
  const eye = eyeOf(layer, palette);
  const kept = keptOf(eye);
  const at = Math.round(outside * 32) / 32;
  if (kept.grainsAt !== at) {
    kept.grainsAt = at;
    for (let n = 0; n < 256; n += 1) kept.grains[n] = grainInk(eye, n / 256, at);
  }
  out.set(kept.grains);
}
function grainInk(eye: Eye, heat: number, outside: number): number {
  const kelvin = kelvinOf(0.12 + heat * 0.95);
  const young = strips(kelvin);
  clean();
  stuff.shine = 1 - 0.4 * young * outside;
  stuff.kelvin = stuff.by = kelvin;
  stuff.glow = 0.55 * young * outside;
  stuff.hard = 0.45;
  stuff.dust = 1.2 * young * outside;
  stuff.lit = 3000 * young * outside;
  const seen = see(stuff, eye, out);
  return inked([seen.r, seen.g, seen.b], 1);
}
/** A world in HEAT, by its own real warmth. */
export function worldWarm(palette: Palette, kelvin: number): number {
  // (From a frozen world at 60 kelvin, deep red, to one at 1,200 beside its sun, pale.)
  return inked(along(eyeOf('heat', palette).scale, Math.max(0.12, Math.min(1, Math.log(Math.max(1, kelvin) / 60) / Math.log(20)))), 0.95);
}
/** A world whose own warmth nobody handed in (a moon, a loose one). */
export function worldInk(layer: LayerId, palette: Palette, tone: number): number {
  const eye = eyeOf(layer, palette);
  if (layer === 'heat') return inked(along(eye.scale, 0.25 + 0.6 * ((tone * 7.7) % 1)), 0.95);
  return inked(eye.suns[0], 0.42);
}
/** A star newly born in a cloud (`tone`: its own number): young, so hot. HEAT finds them best: wrapped in warm dust, they are the brightest things in the wall. */
export function newbornInk(layer: LayerId, palette: Palette, tone: number): number {
  const eye = eyeOf(layer, palette);
  if (layer === 'heat') return palette.white ?? 0xffffffff;
  return inked(along(eye.suns, 0.55 + 0.45 * tone), layer === 'gases' ? 0.5 : 1);
}
/** What a sun's own glow is made of: its light, and in HEAT the fine warm dust that lies about it, red. */
export function bloomInk(palette: Palette, sun: number): number {
  return SEEING.layer === 'heat' ? inked(along(eyeOf('heat', palette).scale, 0.3), 0.8) : sun;
}
/** The hot gas going round a hole, and its jets: white-hot reddened by its own dust in NATURAL; in GASES next to nothing (it gives every colour alike and no one gas's own); in HEAT pale. */
export function hotInk(layer: LayerId, palette: Palette): number {
  if (layer === 'gases') return inked(eyeOf(layer, palette).suns[0], 0.34);
  return palette[layer === 'heat' ? 'vellum' : 'tangerine'] ?? 0xffffffff;
}
/**
 * What land is drawn from, close up: TERRAIN mixes every ground, sea and cloud out of the site's dyes, so a layer hands it dyes of its own.
 * GASES: the scrap of sunlight three narrow filters let by, grey. HEAT: how warm each stands: sand and bare rock hot, forest milder, sea cooler,
 * snow and cloud tops cold, lava the hottest there is; and the night, which gives back the day's warmth, dim red and never black.
 */
const WARMTH: Readonly<Record<string, number>> = { black: 0, white: 0.16, vellum: 0.16, 'moon-ink': 0.2, 'light-blue': 0.2, 'royal-blue': 0.3, nigrosine: 0.12, 'deep-green': 0.42, emerald: 0.46, lime: 0.55, 'sepia-ink': 0.62, 'sepia-paper': 0.74, flavine: 0.84, daffodil: 0.84, tangerine: 0.8, 'deep-red': 0.66, 'light-red': 0.78, rose: 1 };
const lands = new WeakMap<Palette, Partial<Record<LayerId, Palette>>>();
export function landPalette(palette: Palette): Palette {
  const layer = looking();
  if (layer !== 'gases' && layer !== 'heat') return palette;
  let of = lands.get(palette);
  if (of === undefined) lands.set(palette, (of = {}));
  const eye = eyeOf(layer, palette);
  // (The built page hands over no `white`, `#fff` being no six figures: TERRAIN would take black for it, and full white for its clouds.)
  return (of[layer] ??= Object.fromEntries(
    Object.entries({ white: 0xffffffff, ...palette }).map(([name, c]) => {
      if (name === 'black') return [name, c];
      if (layer === 'heat') {
        const warm = WARMTH[name] ?? 0.5;
        return [name, inked(along(eye.scale, warm), 0.45 + 0.55 * warm)];
      }
      const bright = (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255;
      return [name, inked(eye.suns[0], 0.1 + 0.5 * bright)];
    }),
  ));
}
/**
 * HEAT's ground, each kind by how warm it stands (0 the coldest ice, 1 rock under an EYE world's sun, or lava), in TERRAIN's own table (its kinds by
 * five tones, twice). Not mixed from dyes as the others are: there a lit slope leans to white and to its sun, and in HEAT white is snow, the coldest.
 */
const GROUND: Readonly<Record<keyof typeof BIOME, number>> = {
  DEEP: 0.26, SEA: 0.3, SHELF: 0.36, SEA_ICE: 0.12, SAND: 0.66, GRASS: 0.54, SAVANNA: 0.62, HOT_DESERT: 0.8, COLD_DESERT: 0.22, FOREST: 0.46, BOREAL: 0.36, JUNGLE: 0.5, WETLAND: 0.42,
  TUNDRA: 0.28, ICE: 0.1, SNOW: 0.12, ROCK: 0.5, BASALT: 0.94, LAVA: 1, ASH: 0.7, METAL: 0.6, MIRROR: 0.4, RUST: 0.66, REGOLITH: 0.56, MARE: 0.68, DUNES: 0.78, SALT: 0.86, MUD: 0.74, BLUSH: 0.6, BLOOM: 0.56, CRUST: 0.84,
  BARE: 0.72, THIN_SAND: 0.74, HALF_SAND: 0.76, SALT_SAND: 0.82, LOOSE_SAND: 0.78, BELT_3: 0.46, BELT_2: 0.38, BELT_1: 0.3, BELT_HOT_3: 0.665, BELT_HOT_2: 0.71, BELT_HOT_1: 0.755,
  BAND_3_GREEN: 0.54, BAND_3_BARE: 0.22, BAND_2_GREEN: 0.54, BAND_2_BARE: 0.22, BAND_1_GREEN: 0.54, BAND_1_BARE: 0.22, BAND_HOT_3_GREEN: 0.62, BAND_HOT_3_BARE: 0.8, BAND_HOT_2_GREEN: 0.62, BAND_HOT_2_BARE: 0.8, BAND_HOT_1_GREEN: 0.62, BAND_HOT_1_BARE: 0.8,
  SILT: 0.7, CRACK: 0.68, BRINE: 0.4, BRINE_DEEP: 0.32, REEF: 0.38, UPLAND: 0.52, RAY: 0.46, FROST: 0.1, OLD_ICE: 0.11, DUST_ICE: 0.14, DARK_ICE: 0.16,
};
/** What a slope's light makes of it, from deep shadow to full sun. */
const SLOPES = [0.6, 0.74, 0.87, 0.95, 1];
const grounds = new WeakMap<Palette, Uint32Array>();
export function groundInks(palette: Palette): Uint32Array | undefined {
  if (SEEING.layer !== 'heat') return undefined;
  let inks = grounds.get(palette);
  if (inks === undefined) {
    grounds.set(palette, (inks = new Uint32Array(BIOMES * TONES * 2)));
    const { scale } = eyeOf('heat', palette);
    for (const [name, b] of Object.entries(BIOME)) {
      const warm = GROUND[name as keyof typeof BIOME];
      for (let n = 0; n < TONES; n += 1) inks[b * TONES + n] = inks[(b + BIOMES) * TONES + n] = inked(along(scale, warm * (0.85 + 0.15 * SLOPES[n])), (0.45 + 0.55 * warm) * SLOPES[n]);
    }
  }
  return inks;
}
/** A sun's light on land and air: through GASES' filters grey, not the gold of its own glowing skin. */
export const landSun = (palette: Palette, sun: number): number => (SEEING.layer === 'gases' ? inked(eyeOf('gases', palette).suns[0], 0.6) : sun);
/** What is white on a world, its clouds and its ice: `white` itself but in GASES (dim grey) and HEAT (cold). */
export const worldWhite = (palette: Palette, white: number): number => (SEEING.layer === 'gases' || SEEING.layer === 'heat' ? landPalette(palette).white : white);
/** How much of its day's light a world's night side gives: HEAT's glow by their own warmth. */
export const nightShare = (dark: number): number => (SEEING.layer === 'heat' ? 0.6 : dark);
/**
 * A small far galaxy in the night sky (`own`: its dye in NATURAL, `n`: which of them). GASES: next to nothing, its light is in no one gas's line. HEAT: they
 * come forward, their light stretched red by the way it has come.
 */
export function farInk(palette: Palette, own: number, n: number): number {
  const layer = looking();
  if (layer === 'gases') return inked(eyeOf(layer, palette).suns[0], 0.45);
  if (layer !== 'heat') return own;
  const { scale } = eyeOf(layer, palette);
  return inked(along(scale, 0.35 + 0.6 * ((n * 0.37) % 1)), 1);
}
/**
 * LOOK BACK: the ink of a galaxy whose light has been stretched on its way (`own`: its ink as it left; `left`: how much of its life was left then, which says how hot its suns were; `red`: how many times longer the light is now, 1 not
 * at all, under 1 shorter). Stretched light is the light of suns so many times cooler: what that takes from each of red, green and blue is taken from its ink, so one that is near keeps the very ink the map gives it. Too cool, or past
 * `LAST_RED`, the eye has none of it; HEAT has. GASES: next to nothing, as ever.
 */
export function stretchedInk(palette: Palette, own: number, left: number, red: number): number {
  const layer = looking();
  if (layer === 'gases') return farInk(palette, own, 0);
  const eye = eyeOf(layer === 'heat' ? layer : 'natural', palette);
  const kelvin = galaxyKelvin(left);
  const was = cooled(eye, kelvin, WAS);
  const now = cooled(eye, kelvin / red, NOW);
  const much = 255 * (layer === 'heat' ? 1 : 1 - Math.min(1, Math.max(0, (red - LAST_RED[0]) / (LAST_RED[1] - LAST_RED[0]))));
  const part = (c: number, shift: number): number => Math.round(Math.min(255, (much * ((own >>> shift) & 255) * now[c]) / (255 * Math.max(0.02, was[c]))));
  return pixel(part(0, 0), part(1, 8), part(2, 16));
}
/** Between these the last of its light goes out of red for the eye: thin hydrogen on the way takes all that is bluer than one line of its own (0.1216 thousandths of a millimetre), and stretched so far that line is the last red there is. */
const LAST_RED = [4.9, 5.8] as const;
const [WAS, NOW]: [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
/** The light of suns this warm in a layer; cooler than any sun, down through ember red. */
function cooled(eye: Eye, kelvin: number, into: number[]): readonly number[] {
  const share = sunShare(eye.layer, kelvin) * warmEnough(eye.layer, kelvin);
  const ink = kelvin >= 3200 ? along(eye.suns, sunPlace(kelvin)) : along([eye.sulphur, eye.sulphur, eye.suns[0]], Math.log(Math.max(1, kelvin) / 1500) / Math.log(3200 / 1500));
  for (let c = 0; c < 3; c += 1) into[c] = ink[c] * share;
  return into;
}
/** The gas of a galaxy before its first suns (`own`: its dye in NATURAL): nothing strips it, so in GASES it hardly shows; in HEAT it is barely warm, deep red. */
export const coldGas = (palette: Palette, own: number): number => (SEEING.layer === 'gases' ? inked(eyeOf('gases', palette).suns[0], 0.2) : SEEING.layer === 'heat' ? inked(eyeOf('heat', palette).scale[0], 0.7) : own);
/** The empty sky's own light (NIGHT SKY's, by the universe's hour): three narrow filters let little of it by; HEAT sees it best. */
export const skyShare = (): number => (SEEING.layer === 'gases' ? 0.3 : SEEING.layer === 'heat' ? 1.6 : 1);
/** How warm the light of a galaxy is, kelvin, by how much of its life is left. */
const galaxyKelvin = (left: number): number => 3300 * 3.6 ** left;
/** A galaxy on the web: how much of its life is left (1 fresh, 0 ash) and how hard it burns now, each 0 to 1. Fresh: blue suns, gas to light. Old: red suns, no gas. */
export function galaxyInk(layer: LayerId, palette: Palette, left: number, burns: number): number {
  const kelvin = galaxyKelvin(left);
  const born = Math.min(1, burns * 1.3) * Math.min(1, left * 1.6);
  clean();
  stuff.shine = 0.35 + 0.4 * burns;
  stuff.kelvin = stuff.by = kelvin;
  stuff.glow = 0.95 * born;
  stuff.hard = 0.3 + 0.55 * left;
  stuff.dust = 2.4 * born;
  stuff.lit = 200 + 30000 * born;
  const seen = see(stuff, eyeOf(layer, palette), out);
  return inked([seen.r, seen.g, seen.b], 1);
}

/** The thin near gas you fly through: what its cloud is made of, seen thin. */
export function wispSeen(layer: LayerId, palette: Palette, kind: 'lit' | 'blue', sun: number): number {
  const eye = eyeOf(layer, palette);
  if (layer === 'heat') return mix(inked(eye.hydrogen, 0.8), inked(eye.scale[2], 0.8), kind === 'lit' ? 0.5 : 0.2);
  if (kind === 'lit') return inked(eye.hydrogen, 0.85);
  return layer === 'natural' ? (sun === 0 ? inked(eye.suns[4], 0.8) : mix(sun, inked(eye.suns[4], 1), 0.5)) : inked(eye.suns[0], 0.4);
}

/** Clears the one description this file works with (thousands a picture: none is made for each). */
const stuff = nothing();
const out = newSeen();
/**
 * What a dead sun has let go of, one cell of it, in a way of seeing: red, green and blue, 0 to 255. Its gas glows by how `hard` the light on it is, and is rich in what the sun made; its dust is warm in that light
 * (`lit`). A way that sees nothing of it (WEIGHT: it weighs next to nothing) gives black.
 */
export function shedInk(layer: LayerId, palette: Palette, hard: number, lit: number): readonly [number, number, number] {
  clean();
  Object.assign(stuff, { glow: 0.9, hard, rich: 1, dust: 0.6, lit, by: 14_000 });
  const seen = see(stuff, eyeOf(layer, palette), out);
  stuff.rich = 0;
  return [255 * Math.min(1, seen.r), 255 * Math.min(1, seen.g), 255 * Math.min(1, seen.b)];
}
function clean(): void {
  stuff.shine = stuff.kelvin = stuff.lit = stuff.by = stuff.dust = stuff.glow = stuff.hard = stuff.weight = stuff.hot = 0;
}

/**
 * What today's gas says of itself at a sample (`starfieldplus/nebulae.ts` layCloud fills it in and asks `cloudSeen`). `near`: how near its hot sun, 1 beside
 * it; `hot`: that sun's heat; `inside`: how far you are in it; `far`: how far outside the galaxy.
 */
export const GAS = { dense: 0, lump: 0, wisp: 0, facing: 0, near: 0, hot: 0, inside: 0, far: 0 };
export function cloudSeen(eye: Eye, kind: 'lit' | 'blue' | 'dark', light: number): Seen {
  const { dense, lump, wisp, facing, near, inside, far } = GAS;
  const kelvin = kelvinOf(GAS.hot);
  const side = 1 + Math.max(-0.7, Math.min(1.1, facing * 1.2));
  clean();
  // Thin gas glows or scatters; the thick of its lumps is dust that nothing gets through.
  const thick = Math.max(0, dense - 0.42);
  if (kind === 'dark') {
    stuff.dust = 9 * dense * dense * (1 - 0.8 * far);
    stuff.lit = 2 + 12 * Math.max(0, facing);
    stuff.by = 4500;
  } else if (kind === 'blue') {
    stuff.dust = 1.3 * dense * (1 + 0.8 * far);
    stuff.lit = 60 + 3000 * near * side;
    stuff.by = Math.max(9000, kelvin);
  } else {
    stuff.dust = (0.5 * dense + 16 * thick * thick * (0.3 + 1.2 * lump)) * (1 - 0.55 * inside) * (1 - 0.6 * far);
    stuff.lit = 12 + 9000 * near * near * near * side;
    stuff.by = kelvin;
    // (Lit from outside in: the light is spent on the skin, so the thick of it glows the less.)
    stuff.glow = dense * Math.max(0.35, strips(kelvin)) * (0.3 + 0.7 * near + 0.7 * wisp) * side * fades(1.6 * thick) * (1 + 0.9 * far);
    // (A star-birth cloud's heart is about 0.75, as Orion's is; 1 is a dying sun's ember or a fast shock.)
    stuff.hard = Math.max(0, Math.min(0.75, 0.08 + 1.05 * near - 0.55 * thick - 0.15 * (lump - 0.5))) * (1 - 0.45 * far);
  }
  see(stuff, eye, out);
  out.r *= light;
  out.g *= light;
  out.b *= light;
  return out;
}
