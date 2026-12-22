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
import { dustKelvin, through, type Stuff } from './matter';

export type LayerId = 'natural' | 'gases' | 'heat' | 'weight';
export const LAYERS: readonly LayerId[] = ['natural', 'gases', 'heat', 'weight'];

/** The layer this picture is seen through; `off`: today's OMEGA, cell for cell. */
export const SEEING: { layer: LayerId | 'off' } = { layer: 'off' };

/** What a layer makes of some stuff: the light it adds (0 to 1 and past, before `tone`), and how much of what is behind comes through, colour by colour. */
export type Seen = { r: number; g: number; b: number; passR: number; passG: number; passB: number };
export const newSeen = (): Seen => ({ r: 0, g: 0, b: 0, passR: 1, passG: 1, passB: 1 });

type Ink = readonly [number, number, number];
/** A layer's inks, taken from a palette once. `suns`: from the coolest to the hottest (3,200 to 14,080 kelvin, by equal steps of the logarithm). */
export type Eye = { layer: LayerId; hydrogen: Ink; oxygen: Ink; sulphur: Ink; suns: readonly Ink[]; scale: readonly Ink[] };

const inkOf = (palette: Palette, name: string): Ink => {
  const c = palette[name] ?? 0xffffffff;
  return [(c & 255) / 255, ((c >>> 8) & 255) / 255, ((c >>> 16) & 255) / 255];
};
const inksOf = (palette: Palette, names: readonly string[]): Ink[] => names.map((name) => inkOf(palette, name));

/** Each layer's dyes. HEAT's `scale` is dust from cool to hot; WEIGHT's is thin to thick. */
export const LAYER_DYES = {
  natural: { hydrogen: 'rose', oxygen: 'mint', sulphur: 'deep-red', suns: ['tangerine', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'], scale: ['black'] },
  gases: { hydrogen: 'daffodil', oxygen: 'mint', sulphur: 'rose', suns: ['moon-ink'], scale: ['black'] },
  heat: { hydrogen: 'light-blue', oxygen: 'light-blue', sulphur: 'coral', suns: ['coral', 'vellum', 'moon-ink', 'light-blue', 'light-blue', 'light-blue'], scale: ['deep-red', 'light-red', 'tangerine', 'vellum'] },
  weight: { hydrogen: 'black', oxygen: 'black', sulphur: 'black', suns: ['black'], scale: ['royal-blue', 'orchid', 'light-red', 'daffodil', 'vellum'] },
} as const;

const eyes = new WeakMap<Palette, Partial<Record<LayerId, Eye>>>();
/** The layer's eye in this palette (worked out once each). */
export function eyeOf(layer: LayerId, palette: Palette): Eye {
  let of = eyes.get(palette);
  if (of === undefined) eyes.set(palette, (of = {}));
  const known = of[layer];
  if (known !== undefined) return known;
  const d = LAYER_DYES[layer];
  return (of[layer] = { layer, hydrogen: inkOf(palette, d.hydrogen), oxygen: inkOf(palette, d.oxygen), sulphur: inkOf(palette, d.sulphur), suns: inksOf(palette, d.suns), scale: inksOf(palette, d.scale) });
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
  heat: [0.07, 0.05, 0.12],
  weight: [0, 0, 0],
};

/** What this layer sees of `stuff`, into `out`. */
export function see(stuff: Stuff, eye: Eye, out: Seen): Seen {
  const { layer } = eye;
  let r = 0;
  let g = 0;
  let b = 0;
  const add = (ink: readonly number[], much: number): void => {
    r += ink[0] * much;
    g += ink[1] * much;
    b += ink[2] * much;
  };
  if (layer === 'weight') {
    // The map: nothing where it is thinner than even; its colour runs with the logarithm of how thick.
    const thick = Math.log2(1 + Math.max(0, stuff.weight)) / 4;
    if (thick > 0) add(along(eye.scale, thick), Math.min(1, 0.25 + thick));
    return Object.assign(out, { r, g, b, passR: 1, passG: 1, passB: 1 });
  }
  const { dust, glow, hard, lit } = stuff;
  const loss = LOSS[layer];
  out.passR = through(dust, loss[0]);
  out.passG = through(dust, loss[1]);
  out.passB = through(dust, loss[2]);
  if (stuff.shine > 0) add(along(eye.suns, sunPlace(stuff.kelvin)), stuff.shine * sunShare(layer, stuff.kelvin));
  if (glow > 0) {
    if (layer === 'natural') {
      add(eye.hydrogen, glow * (1 - 0.45 * hard * hard));
      add(eye.oxygen, glow * 0.75 * hard * hard);
    } else if (layer === 'gases') {
      const skin = Math.max(0, 1 - hard / 0.45);
      add(eye.sulphur, glow * skin);
      add(eye.hydrogen, glow * Math.max(0, 1 - Math.abs(hard - 0.4) / 0.45));
      add(eye.oxygen, glow * Math.min(1, Math.max(0, (hard - 0.4) / 0.4)));
    } else add(eye.hydrogen, glow * 0.3);
  }
  if (lit > 0 && dust > 0) {
    // Starlight on dust. Its brightness on a stretched scale: a real range of a hundred thousand has to fit in one picture.
    const falls = Math.min(1, Math.log10(1 + lit) / 4);
    if (layer === 'natural') add(along(eye.suns, sunPlace(stuff.by * 1.5)), 0.55 * falls * (1 - out.passB) * through(dust, 0.12));
    else if (layer === 'heat') {
      // Its own glow: cool dust deep red, warm dust pale; none to speak of below about 25 kelvin.
      const warm = dustKelvin(lit);
      const k = Math.min(1, Math.max(0, (warm - 22) / 95));
      if (k > 0) add(along(eye.scale, k), (0.35 + 0.65 * k) * (1 - through(dust, 0.6)));
    }
  }
  out.r = r;
  out.g = g;
  out.b = b;
  return out;
}

/** The light of a whole line of sight to a cell: a gentle shoulder, so bright things keep their colour and never clip flat. */
export function tone(r: number, g: number, b: number): number {
  const most = Math.max(r, g, b);
  if (most <= 0) return pixel(0, 0, 0);
  const k = most <= 0.7 ? 1 : (0.7 + 0.3 * (1 - Math.exp(-(most - 0.7) / 0.3))) / most;
  return pixel(Math.round(r * k * 255), Math.round(g * k * 255), Math.round(b * k * 255));
}
