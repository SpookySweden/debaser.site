/**
 * FOUR WAYS OF SEEING, THE LOOKING (`matter.ts` says what is there): four instruments, each gathering what it really would of the
 * same stuff and missing what it really would.
 *
 *   NATURAL  a camera on a long exposure. Hydrogen's red, starlight thrown back blue by dust, dust black in front.
 *   GASES    three narrow filters, one gas each: sulphur red, hydrogen gold, oxygen teal. Starlight all but filtered out.
 *   HEAT     infrared, 2 to 10 thousandths of a millimetre: short waves shown blue, long ones red (Webb's rule). Dust lets the
 *            light through, and glows by its own warmth.
 *   WEIGHT   no light at all: a map of what weighs, by a colour scale, as maps made from bent light are drawn.
 *
 * Each cause has an INK, one of the site's dyes, and the sums say how much of each: so the picture stays in the site's own
 * colours and the words under it ("RED IS HYDROGEN") stay true. PURE but for one thing, `SEEING.layer`, set once a picture.
 */
import { pixel, type Palette } from '../engine';
import { dustKelvin, nothing, through, type SkyLight, type Stuff } from './matter';

export type LayerId = 'natural' | 'gases' | 'heat' | 'weight';
export const LAYERS: readonly LayerId[] = ['natural', 'gases', 'heat', 'weight'];

/** WHAT A GALAXY IS, five more ways to see one whole (HEARTH, `starfieldplus/hearth-ways.ts`; the key I). Nearer than that, what is there is seen through the layer beside it. */
export type LensId = 'left' | 'happening' | 'goo' | 'sealed' | 'hot';
export const LENS_UNDER: Readonly<Record<LensId, LayerId>> = { left: 'natural', happening: 'gases', goo: 'weight', sealed: 'natural', hot: 'heat' };
export const isLens = (id: unknown): id is LensId => typeof id === 'string' && Object.hasOwn(LENS_UNDER, id);

/** The layer this picture is seen through; `off`: today's OMEGA, cell for cell. `lens`: one of the five over it. */
export const SEEING: { layer: LayerId | 'off'; lens: LensId | null } = { layer: 'off', lens: null };

/** What a layer makes of some stuff: the light it adds (0 to 1 and past, before `tone`), and how much of what is behind comes through, colour by colour. */
export type Seen = { r: number; g: number; b: number; passR: number; passG: number; passB: number };
export const newSeen = (): Seen => ({ r: 0, g: 0, b: 0, passR: 1, passG: 1, passB: 1 });

type Ink = readonly [number, number, number];
/** Where in the order of heat an old sun's gas glows gold (`matter.ts` `hard`), how wide that band is, and by which of the layer's sun inks (SUNS' ring, `shellnear.ts`, has the same order: blue, blue-green, cream, gold, orange, red). */
const GOLD = { at: 0.42, wide: 0.24, ink: 2 };
/** A layer's inks, taken from a palette once. `suns`: from the coolest to the hottest (3,200 to 14,080 kelvin, by equal steps of the logarithm). */
export type Eye = { layer: LayerId; hydrogen: Ink; oxygen: Ink; sulphur: Ink; suns: readonly Ink[]; scale: readonly Ink[]; /** How much light dust loses in it, against green: red, green, blue. */ loss: readonly [number, number, number]; /** Set for a cloud, whose glowing gas is a hundred times brighter than all else, and whose whole line of light is measured once, at the end (`nebula/kept.ts`): so what its dust throws back is told plain, as light, times `natural`; `heat`: how much more of the dust's own warmth is taken. */ readonly dusty?: { readonly natural: number; readonly heat: number } };

/** A dye, or two mixed half and half (`daffodil+tangerine`: gold). */
const inkOf = (palette: Palette, name: string): Ink => {
  if (name.includes('+')) {
    const [a, b] = name.split('+').map((one) => inkOf(palette, one));
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }
  const c = palette[name] ?? 0xffffffff;
  return [(c & 255) / 255, ((c >>> 8) & 255) / 255, ((c >>> 16) & 255) / 255];
};
const inksOf = (palette: Palette, names: readonly string[]): Ink[] => names.map((name) => inkOf(palette, name));

/** Each layer's dyes. HEAT's `scale` is dust from cool to hot; WEIGHT's is thin to thick. */
export const LAYER_DYES = {
  natural: { hydrogen: 'rose', oxygen: 'mint+light-blue', sulphur: 'deep-red', suns: ['tangerine', 'tangerine', 'sepia-paper', 'white', 'light-blue', 'light-blue'], scale: ['black'] },
  gases: { hydrogen: 'daffodil+tangerine', oxygen: 'mint+light-blue', sulphur: 'rose', suns: ['moon-ink'], scale: ['black'] },
  heat: { hydrogen: 'light-blue', oxygen: 'light-blue', sulphur: 'coral', suns: ['coral', 'vellum', 'moon-ink', 'light-blue', 'light-blue', 'light-blue'], scale: ['deep-red', 'deep-red', 'light-red', 'tangerine', 'tangerine', 'vellum'] },
  weight: { hydrogen: 'black', oxygen: 'black', sulphur: 'black', suns: ['black'], scale: ['royal-blue', 'orchid', 'light-red', 'tangerine', 'vellum'] },
} as const;

const eyes = new WeakMap<Palette, Partial<Record<LayerId, Eye>>>();
/** The layer's eye in this palette (worked out once each). */
export function eyeOf(layer: LayerId, palette: Palette): Eye {
  let of = eyes.get(palette);
  if (of === undefined) eyes.set(palette, (of = {}));
  const known = of[layer];
  if (known !== undefined) return known;
  const d = LAYER_DYES[layer];
  return (of[layer] = { layer, hydrogen: inkOf(palette, d.hydrogen), oxygen: inkOf(palette, d.oxygen), sulphur: inkOf(palette, d.sulphur), suns: inksOf(palette, d.suns), scale: inksOf(palette, d.scale), loss: LOSS[layer] });
}

const between: [number, number, number] = [0, 0, 0];
/** A place (0 to 1) along a row of inks. */
export function along(inks: readonly Ink[], at: number): readonly [number, number, number] {
  const p = Math.min(1, Math.max(0, at)) * (inks.length - 1);
  const n = Math.min(inks.length - 1, Math.floor(p));
  const m = Math.min(inks.length - 1, n + 1);
  const f = p - n;
  for (let c = 0; c < 3; c += 1) between[c] = inks[n][c] + (inks[m][c] - inks[n][c]) * f;
  return between;
}
/** Where a sun of this heat is along `suns` (0: 3,200 kelvin, 1: 14,080). */
export const sunPlace = (kelvin: number): number => Math.log(Math.max(1, kelvin) / 3200) / Math.log(4.4);

/**
 * Whether light this warm (kelvin) reaches a layer, 0 to 1: a camera sees nothing under about 900 and all of it from 2,600; infrared (to 10
 * microns) nothing under about 120 and all of it from 500. So what cools, or is stretched, leaves NATURAL first and HEAT long after.
 */
export function warmEnough(layer: LayerId, kelvin: number): number {
  if (layer === 'weight') return 0;
  const [none, whole] = layer === 'heat' ? [120, 500] : [900, 2600];
  const t = Math.min(1, Math.max(0, Math.log(Math.max(1, kelvin) / none) / Math.log(whole / none)));
  return t * t * (3 - 2 * t);
}

/** How much of a sun's light each layer gathers: GASES' filters let through about a twentieth; HEAT finds cool suns the brighter for their heat. */
export function sunShare(layer: LayerId, kelvin: number): number {
  if (layer === 'natural') return 1;
  if (layer === 'gases') return 0.28;
  if (layer === 'heat') return Math.min(1.25, Math.max(0.55, (6000 / Math.max(1000, kelvin)) ** 0.5));
  return 0;
}

/** How much light dust loses against green: red, green and blue light, in each layer (real figures: `DESIGN.md`). */
const LOSS: Readonly<Record<LayerId, readonly [number, number, number]>> = {
  natural: [0.78, 1, 1.32],
  gases: [0.78, 0.8, 1.1],
  heat: [0.078, 0.041, 0.078],
  weight: [0, 0, 0],
};

/** The ink of the suns that light the dust, kept from the sample before: a whole cloud's are the same. */
const byInk: { eye: Eye | null; by: number; ink: [number, number, number] } = { eye: null, by: -1, ink: [0, 0, 0] };
function litInk(eye: Eye, by: number): readonly number[] {
  if (byInk.eye !== eye || byInk.by !== by) {
    const [r, g, b] = along(eye.suns, sunPlace(by * 1.5));
    Object.assign(byInk, { eye, by });
    byInk.ink[0] = r;
    byInk.ink[1] = g;
    byInk.ink[2] = b;
  }
  return byInk.ink;
}
/**
 * What this layer sees of `stuff`, into `out`. Asked for each of thousands of samples a picture: its sums are its own (a number kept outside a
 * function is made anew at every change), and nothing is made for it.
 */
export function see(stuff: Stuff, eye: Eye, out: Seen): Seen {
  const { layer } = eye;
  let r = 0;
  let g = 0;
  let b = 0;
  if (layer === 'weight') {
    // The map: nothing where it is thinner than even; its colour runs with the logarithm of how thick.
    const thick = Math.log2(1 + Math.max(0, stuff.weight)) / 4;
    if (thick > 0) {
      const ink = along(eye.scale, thick);
      const much = Math.min(1, 0.25 + thick);
      r = ink[0] * much;
      g = ink[1] * much;
      b = ink[2] * much;
    }
    out.passR = 1;
    out.passG = 1;
    out.passB = 1;
    out.r = r;
    out.g = g;
    out.b = b;
    return out;
  }
  const { dust, glow, hard, lit, rich, shine } = stuff;
  let passB = 1;
  if (dust > 0) {
    const loss = eye.loss;
    passB = through(dust, loss[2]);
    out.passR = through(dust, loss[0]);
    out.passG = through(dust, loss[1]);
  } else {
    out.passR = 1;
    out.passG = 1;
  }
  out.passB = passB;
  if (shine > 0) {
    const ink = along(eye.suns, sunPlace(stuff.kelvin));
    const much = shine * sunShare(layer, stuff.kelvin) * warmEnough(layer, stuff.kelvin);
    r += ink[0] * much;
    g += ink[1] * much;
    b += ink[2] * much;
  }
  if (glow > 0) {
    const { hydrogen, oxygen, sulphur } = eye;
    let ofH = 0;
    let ofO = 0;
    if (layer === 'natural') {
      // Hydrogen's deep red, lifted toward coral by the paler lines beside it. Where the light is hardest oxygen's green outshines it: 1.3
      // times in Orion, near 5 in a planetary nebula's middle (measured: `DESIGN.md` 2 and 3; the figures here are NEBULAE's).
      // (An old sun's own wind has more in it: between the oxygen by the ember and the hydrogen at the rim it glows gold.)
      const gold = rich <= 0 ? 0 : rich * Math.max(0, 1 - ((hard - GOLD.at) / GOLD.wide) ** 2);
      if (gold > 0) {
        const ink = eye.suns[GOLD.ink];
        r += ink[0] * gold * glow;
        g += ink[1] * gold * glow * 0.76;
        b += ink[2] * gold * glow * 0.3;
      }
      const left = glow * (1 - 0.8 * hard * hard) * (1 - 0.85 * gold);
      const coral = eye.suns[0];
      r += coral[0] * 0.2 * left;
      g += coral[1] * 0.2 * left;
      b += coral[2] * 0.2 * left;
      ofH = 0.78 * left;
      // (Its dye leans to blue: hydrogen's own blue line comes with it.)
      ofO = glow * 1.05 * hard * hard;
    } else if (layer === 'gases') {
      const skin = glow * Math.max(0, 1 - hard / 0.45);
      r += sulphur[0] * skin;
      g += sulphur[1] * skin;
      b += sulphur[2] * skin;
      ofH = glow * Math.max(0, 1 - Math.abs(hard - 0.4) / (hard > 0.4 ? 0.28 : 0.4));
      ofO = glow * Math.min(1, Math.max(0, (hard - 0.4) / 0.4));
    } else ofH = glow * 0.34 * (0.4 + hard);
    r += hydrogen[0] * ofH + oxygen[0] * ofO;
    g += hydrogen[1] * ofH + oxygen[1] * ofO;
    b += hydrogen[2] * ofH + oxygen[2] * ofO;
  }
  if (lit > 0 && dust > 0) {
    // Starlight on dust. Its brightness on a stretched scale: a real range of a hundred thousand has to fit in one picture (and a little steeper than that, or a wall in shadow would be half as bright as one in full light).
    if (layer === 'natural') {
      const { dusty } = eye;
      const falls = Math.min(1, Math.log(1 + lit) * PER_FALL);
      const much = 0.5 * (dusty === undefined ? falls * Math.sqrt(falls) : lit * dusty.natural) * (1 - passB) * through(dust, 0.3);
      const ink = litInk(eye, stuff.by);
      r += ink[0] * much;
      g += ink[1] * much;
      b += ink[2] * much;
    } else if (layer === 'heat') {
      // Its own glow: cool dust deep red, warm dust pale; none to speak of below about 25 kelvin.
      const k = Math.min(1, Math.max(0, (dustKelvin(lit) - 20) / 85));
      if (k > 0) {
        const much = (0.22 + 0.62 * k) * (1 - through(dust, 0.45)) * (eye.dusty === undefined ? 1 : eye.dusty.heat);
        const ink = along(eye.scale, k);
        r += ink[0] * much;
        g += ink[1] * much;
        b += ink[2] * much;
      }
    }
  }
  out.r = r;
  out.g = g;
  out.b = b;
  return out;
}

/** A logarithm to the base ten, over four: a range of ten thousand from dark to full. */
const PER_FALL = 1 / (4 * Math.LN10);
const skyStuff = nothing();
/** What this layer sees of the empty sky itself, into `out`: laid down first, behind everything. WEIGHT sees none: an even sheet leaves no mark. */
export function seeSky(sky: SkyLight, eye: Eye, out: Seen): Seen {
  skyStuff.shine = sky.shine;
  skyStuff.kelvin = sky.kelvin;
  return see(skyStuff, eye, out);
}

/** The light of a whole line of sight to a cell: a gentle shoulder, so bright things keep their colour and never clip flat. */
export function tone(r: number, g: number, b: number): number {
  const most = Math.max(r, g, b);
  if (most <= 0) return pixel(0, 0, 0);
  const k = most <= 0.7 ? 1 : (0.7 + 0.3 * (1 - Math.exp(-(most - 0.7) / 0.3))) / most;
  return pixel(Math.round(r * k * 255), Math.round(g * k * 255), Math.round(b * k * 255));
}
