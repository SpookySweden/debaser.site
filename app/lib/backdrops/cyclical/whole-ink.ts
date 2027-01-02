import { BELTS } from './one-dark';
import { STREW, thickOf } from './whole-points';

/**
 * THE WHOLE (`whole-words.ts`), ITS INK: how light is counted, and what colour it has. No page, no kernel and no graphics card in it; read by everything that draws (`whole-paint.ts` with `scripts/whole-kernel/lay.c`; `whole-grains.ts` and `whole-card.ts`, whose laws of place are `whole-laws.ts`). Two drawers that keep these give the
 * same picture, cell for cell, but for a point that falls within a hair of a cell's edge.
 *
 * 1. CELL. A place is told from what one looks at; it falls in the cell its two numbers, rounded down, name.
 * 2. LIGHT IS COUNTED IN WHOLE NUMBERS. What a point gives (its share of matter, by how thick matter lies about it, by how near one is) is worked out first and rounded down to whole units; a cell holds a whole number of 32 bits without a sign. So it does not
 *    matter in which order points come. Three companions go beside it, each the point's own units times a byte, divided by 256 and rounded down BEFORE it is added: how hot it is, how far back it lies, how near the dark it stands.
 * 3. NO POWER, ROOT OR LOGARITHM WHILE DRAWING. They are in tables made here once: `LIGHT` by thickness, `LEVELS` by how much a cell has gathered, `inksAt` by the hour. From the sums on all is counted in whole numbers, but for three divisions.
 */
export const SCALE = {
  /** So many units are the light at which a cell stands at 1 on the scale (`thin` and `top` are doublings from there); no point gives more than `most`. */
  unit: 4096, most: 0xffffff,
  /** How steeply light goes by how thick matter lies about a point, and no thicker than this counts. */
  power: 0.7, cap: 60,
  /** What lies at the body's back keeps this much of its light; and its ink is so much colder. */
  back: 0.3, cold: 0.22,
  /** The scale: the doublings of light from a cell with nothing to one at its brightest; and by which power of the way between them a cell fills. */
  thin: 3, top: 12.5, fills: 1.15, floor: 0.05, warm: 0.22, hairs: 0.34, tones: 20,
  /** So many cells to a map width where all of it stands in a window of his size: light is counted against this, so it is the same in every window and at every distance. */
  per: 157,
  /** A point this far before what one looks at is as warm as it gets, and as cold one so much farther back (map widths). */
  deepFrom: -0.3, deepOver: 1.2,
  /** Nearer than this to the eye, and it is passed by. */
  passed: 0.12,
};
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Units of light by the byte of a point's thickness (`thickOf`), for a share of 1, at `SCALE.per` cells to a map width. */
export const LIGHT = new Float32Array(256);
/** How near one is: so many times the light, for each map width goes over so many cells more. The same table, for this picture. */
export const lightAt = (per: number, to: Float32Array = new Float32Array(256)): Float32Array => {
  const near = (per / SCALE.per) ** 2;
  for (let b = 0; b < 256; b += 1) to[b] = LIGHT[b] * near;
  return to;
};

/**
 * THE SCALE, by LEVELS. What a cell has gathered (its units, times how many points there are for each one laid), as a number of single length, has its level in its own bits: `levelOf`, `STEP` levels to a doubling. For each level four whole numbers: [0] the
 * doublings, in 1024ths; [1] how full the cell is, in 4096ths; [2] how much a hair that stands alone may add to that, in 4096ths; [3] its ink, in 64ths of a step of the scale of inks.
 */
export const STEP = 32;
export const DOUBLINGS = 26;
export const LEVELS = new Uint16Array(STEP * DOUBLINGS * 4);
/** Of the three companions' averages (bytes): so many 64ths of a step of ink for 256 of them. */
export const WARM = { /** hot is told from 0 to 240 */ heat: 0, cold: 0 };
/** (Asked again only by a bench that tries another scale.) */
export const lights = (): void => {
  const L = SCALE;
  for (let b = 0; b < 256; b += 1) LIGHT[b] = Math.min(L.cap, thickOf(b)) ** L.power * (STREW.full / 255) * L.unit;
  for (let i = 0; i < STEP * DOUBLINGS; i += 1) {
    const lg = Math.log2((2 ** Math.floor(i / STEP) * (1 + ((i % STEP) + 0.5) / STEP)) / L.unit + 0.02);
    const t = clamp((lg - L.thin) / (L.top - L.thin));
    const full = t ** L.fills;
    LEVELS.set([Math.round((lg + 6) * 1024), Math.round((L.floor * clamp(t * 12) + 1.02 * full * (1 + 0.1 * (t - 1))) * 4096), Math.round(L.hairs * (1 - t) * 4096), Math.round(0.9 * t * 256 * 64)], i * 4);
  }
  WARM.heat = Math.round((L.warm * 256 * 64 * 256) / 240);
  WARM.cold = Math.round((L.cold * 256 * 64 * 256) / 255);
};
lights();
/** THE EYE GETS USED TO THE DARK: so many times the light at so many map widths across the window. Against what it sees at one, a doubling and a half more for each halving; and one more each time the window is twice as wide, for from outside all of it is small and far. */
export const usedTo = (wide: number): number => (wide > 1 ? wide : wide ** -1.5);
const F = new Float32Array(1);
const I = new Int32Array(F.buffer);
export const levelOf = (gathered: number): number => {
  F[0] = gathered;
  return Math.max(0, Math.min(STEP * DOUBLINGS - 1, (I[0] >> 18) - 127 * STEP));
};
/** A hair stands out from the five cells each way about it: so many 4096ths of all it may for each 1024th of a doubling, as quarters; `3.2` doublings are all of it. */
export const FINE = 5;
/** Which of sixteen cells turns first as a tone fills (4096ths of a tone). */
export const BAYER = Int32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => n * 256 + 128);

/** THE INKS. [red, green, blue] from thin matter to a knot, violet over rose and gold to white. */
type Inks = readonly (readonly [number, number, number])[];
const INKS: Inks = [[88, 65, 168], [136, 69, 169], [191, 76, 161], [232, 86, 136], [255, 128, 110], [255, 240, 0], [250, 248, 242]];
/** The same seven steps at its other ages: before any sun, only the goo; lit by its first suns, all of them young and blue; and old, when only small red ones are left. */
const GREY: Inks = [[70, 72, 84], [92, 94, 106], [114, 116, 127], [136, 138, 148], [160, 162, 170], [184, 186, 192], [208, 210, 214]];
const BLUE: Inks = [[44, 62, 128], [62, 88, 166], [84, 116, 198], [112, 146, 224], [148, 178, 242], [192, 212, 252], [244, 248, 255]];
const RED: Inks = [[74, 34, 84], [112, 38, 84], [156, 46, 78], [200, 62, 66], [232, 96, 62], [248, 150, 80], [255, 206, 148]];
/** The scales as tables: 256 steps of ink. */
const tabled = (inks: Inks): Float32Array => Float32Array.from({ length: 257 * 3 }, (_, n) => {
  const v = (Math.floor(n / 3) / 256) * 6;
  const k = Math.min(5, Math.floor(v));
  return inks[k][n % 3] + (inks[k + 1][n % 3] - inks[k][n % 3]) * (v - k);
});
const [INK, INK_GREY, INK_BLUE, INK_RED] = [INKS, GREY, BLUE, RED].map(tabled);
/**
 * THE HOUR IN IT. `lit`: how strongly the universe burns now, against its best: with less, all of it is dimmer, and the thickest matter duller. `left`: how much of what it had to burn is left (POTENTIAL, as the corner says it), and by that its colour: grey
 * while nothing has burned yet, blue with its first suns, violet, rose and gold through the long middle, and red when only the small suns are left.
 */
const HOUR = { ink: 0.64, light: 0.74, /** Before the first suns there is nothing brighter to be dim beside. */ goo: 0.95, gooInk: 0.72, /** And the young universe, grey and blue, has so much more light, to be seen. */ young: 1.5 };
/** So many steps of how strongly it burns, and of what is left, are told apart. */
export const LITS = 64;
/** So many steps of how near the dark a thing stands: each has the ink with a little more of GOLD in it, then of red, then of nothing. */
export const NEARS = 8;
const GOLD = [255, 186, 84];
/** Where matter is thin the gold is a dark one, and a dark yellow is olive to the eye: so it is amber there, and turns to gold as it thickens. */
const AMBER = [255, 118, 34];
const GOES = [168, 26, 30];
const DULL = [92, 62, 54];
const DUST = [188, 192, 214];
/** The inks of an hour: `NEARS` scales of 257, each ink red | green << 8 | blue << 16. */
export const inksAt = (lit: number, left: number): Uint32Array => {
  const soft = (from: number, to: number): number => {
    const t = clamp((left - from) / (to - from));
    return t * t * (3 - 2 * t);
  };
  const [burned, grown, old] = [soft(1, 0.985), soft(0.975, 0.88), soft(0.34, 0.05)];
  return Uint32Array.from({ length: 257 * NEARS }, (_, n) => {
    const i = n % 257;
    const near = Math.floor(n / 257) / (NEARS - 1);
    const through = BELTS.gold + near * (1 - BELTS.gold);
    const [dull, dim] = [HOUR.gooInk + (HOUR.ink - HOUR.gooInk) * burned, HOUR.goo + (HOUR.light - HOUR.goo) * burned];
    // (A KNOT HAS A FIRE OF ITS OWN: however little the universe burns as a whole, where most lies pressed together it still does, once anything has burned at all.)
    const fire = Math.max(lit, burned * (i / 256) ** 3);
    const k = Math.round(i * (dull + (1 - dull) * fire)) * 3;
    const by = (dim + (1 - dim) * fire) * (1 + (HOUR.young - 1) * (1 - grown));
    const of = (c: number): number => {
      const lived = INK_BLUE[k + c] + (INK[k + c] - INK_BLUE[k + c]) * grown;
      const aged = lived + (INK_RED[k + c] - lived) * old;
      const own = (INK_GREY[k + c] + (aged - INK_GREY[k + c]) * burned) * by;
      if (near === 0) return Math.min(255, Math.round(own));
      // (As bright as it was, in the other ink: what is thin stays dim.)
      const bright = 0.25 + 0.75 * (i / 256);
      const gold = own + ((AMBER[c] + (GOLD[c] - AMBER[c]) * (i / 256) ** 2) * bright - own) * clamp((through - BELTS.gold) / 0.16);
      const red = gold + (GOES[c] * bright - gold) * clamp((through - BELTS.red + 0.06) / 0.14);
      const dull = red + (DULL[c] * bright - red) * clamp((through - BELTS.light + 0.04) / 0.1);
      return Math.min(255, Math.round(dull + (DUST[c] * bright - dull) * clamp((through - BELTS.was + 0.06) / 0.08)));
    };
    return of(0) | (of(1) << 8) | (of(2) << 16);
  });
};
/** How much of an ink a cell shows, by how many of its tones are filled (256ths); `light`: how much of the web there is at all. */
export const shadesAt = (light: number): Uint32Array => Uint32Array.from({ length: SCALE.tones + 1 }, (_, n) => Math.round((n / SCALE.tones) * clamp(light) * 256));

/**
 * ONE CELL, from what it has gathered to its colour; `round`: the units of the 25 cells about it, together. `many`: how many points there are for each one laid. (The kernel and the card have the same lines, in their own words.)
 */
export function inkOf(units: number, hot: number, deep: number, near: number, round: number, many: number, at: number, inks: Uint32Array, shades: Uint32Array, [r, g, b]: readonly number[]): number {
  const own = levelOf(Math.fround(Math.fround(units) * Math.fround(many))) * 4;
  const about = levelOf(Math.fround(Math.fround(round) * Math.fround(many * 0.04))) * 4;
  const fine = Math.max(0, Math.min(4096, ((LEVELS[own] - LEVELS[about]) * FINE) >> 2));
  const part = Math.min(4096, LEVELS[own + 1] + ((LEVELS[own + 2] * fine) >> 12));
  const shade = shades[Math.min(SCALE.tones, (part * SCALE.tones + BAYER[at]) >> 12)];
  const of = (sum: number): number => Math.floor(Math.fround(Math.min(255, Math.fround(Math.fround(Math.fround(sum) * 256) / Math.fround(units))) + 0.5));
  const scale = Math.floor((of(near) * (NEARS - 1) + 127) / 255);
  const ink = inks[scale * 257 + Math.max(0, Math.min(256, (LEVELS[own + 3] + ((WARM.heat * of(hot)) >> 8) - ((WARM.cold * of(deep)) >> 8) + 32) >> 6))];
  const [R, G, B] = [((ink & 255) * shade) >> 8, (((ink >>> 8) & 255) * shade) >> 8, (((ink >>> 16) & 255) * shade) >> 8];
  const bare = 255 - Math.max(R, G, B);
  const ground = (c: number): number => (c * bare * 257 + 32896) >>> 16;
  return (0xff000000 | ((B + ground(b)) << 16) | ((G + ground(g)) << 8) | (R + ground(r))) >>> 0;
}

/** A colour with a galaxy's dot over it. `r`, `g`, `b`: what the dots of a cell have gathered, 256 to one of an ink's own steps; a full one leaves `1 - DOTS / 256` of what was there. */
export const DOTS = 154;
export function dotOver(under: number, r: number, g: number, b: number): number {
  const most = Math.min(65280, Math.max(r, g, b));
  if (most === 0) return under;
  const keep = 65280 - ((most * DOTS) >>> 8);
  const of = (c: number, more: number): number => Math.min(255, Math.floor((((under >>> c) & 255) * keep + Math.min(65280, more) * 255) / 65280));
  return (0xff000000 | (of(16, b) << 16) | (of(8, g) << 8) | of(0, r)) >>> 0;
}
