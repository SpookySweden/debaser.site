/**
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): a galaxy's own suns as single dots on HEARTH's disc: the light that isn't glow. How misty it is is `../cyclical/glow.ts`'s to say.
 *
 *   once a galaxy:   `dotsOf`: its grains that show from far outside, the brightest first, where they stand. That order is for good: as the glow goes the next ones come, each fading in by itself
 *   once a dress:    `sow`: each dot's ink, and how much of it comes through the dust before and behind the disc's middle
 *   every picture:   `drawDots`: numbers in rows and nothing made, for there are thousands of them
 */
import { mix, type Palette, dye } from '../engine';
import type { Dress } from './hearth';
import type { PortraitGrains } from './portrait';
import type { Camera } from './universe';

export const DOTS = {
  /** So many at full glow (as HEARTH had them), and with none left. */
  least: 700,
  most: 9500,
  /** A dot fades in over so much of the glow; and over this share of the most the window has room for, as one comes nearer. */
  fades: 0.05,
  edge: 0.1,
  /** How many there is room for, by the galaxy's radius on the screen squared: at full glow, and with none left. */
  room: [0.06, 0.42] as readonly [number, number],
  /** How much brighter the dots are than at full glow, with none left. */
  gain: 1,
  /** What an age of 1 takes of a sun's heat: the galaxy's body's own (`draw-behind.ts` ARMS.cool). */
  cool: 0.5,
};
export type Dots = { readonly n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly heat: Float32Array; readonly luck: Float32Array };
/** What each dot wears with a dress: its ink, and how much of it there is on this side of the disc and beyond it (0 to 255). */
export type Sown = { readonly ink: Uint32Array; readonly near: Uint8Array; readonly past: Uint8Array };
export const newSown = (n: number): Sown => ({ ink: new Uint32Array(n), near: new Uint8Array(n), past: new Uint8Array(n) });

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const luckOf = (n: number): number => ((Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255) / 255;

export function dotsOf(grains: PortraitGrains & { readonly far?: Uint8Array }, unit: number): Dots {
  const { far, light } = grains;
  const [many, of] = [new Int32Array(257), new Int32Array(grains.n)];
  let all = 0;
  // (The brightest first; their own order among equals is a seeded shuffle.)
  for (let i = 0; i < grains.n; i += 1) if (far === undefined || far[i] > 0) { many[256 - light[i]] += 1; all += 1; }
  for (let l = 1; l <= 256; l += 1) many[l] += many[l - 1];
  for (let i = 0; i < grains.n; i += 1) if (far === undefined || far[i] > 0) of[many[255 - light[i]]++] = i;
  const n = Math.min(all, DOTS.most);
  const row = (at: (i: number) => number): Float32Array => Float32Array.from({ length: n }, (_, k) => at(of[k]));
  return { n, x: row((i) => grains.x[i] / unit), y: row((i) => grains.y[i] / unit), z: row((i) => grains.z[i] / unit), heat: row((i) => grains.heat[i] / 255), luck: row(luckOf) };
}

/** The suns' inks by their heat, in so many steps, from the coolest. */
const HEATS = 64;
const SCALE = ['light-red', 'tangerine', 'vellum', 'white', 'light-blue'] as const;
export function sunInks(palette: Palette): Uint32Array {
  const out = new Uint32Array(HEATS);
  for (let i = 0; i < HEATS; i += 1) {
    const at = (i / (HEATS - 1)) * (SCALE.length - 1);
    const c = Math.min(SCALE.length - 2, Math.floor(at));
    out[i] = mix(dye(palette, SCALE[c]), dye(palette, SCALE[c + 1]), at - c);
  }
  return out;
}
/** ...and in WHAT IS LEFT: a cool one is spent, a hot one full (`left`: that way's own ramp, three numbers a step). */
export function leftInks(left: Float32Array): Uint32Array {
  const out = new Uint32Array(HEATS);
  for (let i = 0; i < HEATS; i += 1) {
    const at = Math.round((0.12 + (0.88 * i) / (HEATS - 1)) * (left.length / 3 - 1)) * 3;
    out[i] = (0xff000000 | (Math.min(255, 255 * left[at + 2]) << 16) | (Math.min(255, 255 * left[at + 1]) << 8) | Math.min(255, 255 * left[at])) >>> 0;
  }
  return out;
}

/** Each dot's ink and how much of it comes, for a dress, an age and a glow, into `out`. (`dwarf`: with its glow it thins out, and so do its suns.) */
export function sow(dots: Dots, d: Dress, box: number, inks: Uint32Array, age: number, glow: number, dwarf: boolean, out: Sown): void {
  const { cells, n: side } = d;
  const k = side / box;
  const cools = (1 - DOTS.cool * clamp01(age)) * (HEATS - 1);
  const gain = 1 + (DOTS.gain - 1) * (1 - glow);
  for (let n = 0; n < dots.n; n += 1) {
    const u = Math.round(dots.x[n] * k + side / 2 - 0.5);
    const v = Math.round(dots.z[n] * k + side / 2 - 0.5);
    const c = u < 0 || v < 0 || u >= side || v >= side ? 0xff000000 : cells[v * side + u];
    // (Behind the dust it is dimmed by it; before it, hardly.)
    const comes = Math.max(0, ((c >>> 24) / 255 - 0.5) * 2);
    const luck = dots.luck[n];
    // The less glow, the fewer sorts of dot: a few great suns, some bright ones, and the rest.
    const soft = 0.32 + 0.6 * luck * luck * luck;
    const bold = luck > 0.985 ? 1 : luck > 0.85 ? 0.85 : luck > 0.5 ? 0.6 : 0.4;
    const thins = dwarf ? 1 - glow * (1 - Math.min(1, Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) / 40)) : 1;
    const much = 255 * Math.min(1, gain * thins * (soft + (bold - soft) * (1 - glow)));
    out.ink[n] = inks[(dots.heat[n] * cools + 0.5) | 0];
    out.near[n] = much * (0.5 + 0.5 * comes);
    out.past[n] = much * comes;
  }
}
/** Between two of them, `t` of the way (their inks go over half way: the two differ by a step of the age at most). */
export function sownBetween(a: Sown, b: Sown, t: number, out: Sown): void {
  out.ink.set(t < 0.5 ? a.ink : b.ink);
  for (let n = 0; n < out.near.length; n += 1) {
    out.near[n] = a.near[n] + (b.near[n] - a.near[n]) * t;
    out.past[n] = a.past[n] + (b.past[n] - a.past[n]) * t;
  }
}

/** The dots over the picture so far, `by` of them. `glow`: as it is now (not a dress's step of it): so many of them are there, and the next are on their way in. */
export function drawDots(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, dots: Dots, sown: Sown, glow: number, by: number, ground: number): void {
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const wide = focal / Math.max(1e-6, Math.sqrt(ox * ox + oy * oy + oz * oz));
  const [bare, clear] = [1 - glow, DOTS.fades];
  // (A small galaxy has fewer suns to begin with: the same share of them.)
  const least = Math.min(DOTS.least, dots.n);
  const more = dots.n - least;
  /** Dot `least + q * more` is due when `bare` is `q (1 - clear)`, whole `clear` later. */
  const whole = bare >= 1 ? more : more * clamp01((bare - clear) / (1 - clear));
  const ends = more * clamp01(bare / (1 - clear));
  const room = wide * wide * (DOTS.room[0] + (DOTS.room[1] - DOTS.room[0]) * bare);
  const last = Math.min(dots.n, Math.ceil(least + ends), Math.ceil(room));
  const fadeFrom = Math.min(least + whole, room * (1 - DOTS.edge));
  const { x: X, y: Y, z: Z } = dots;
  const { ink, near, past } = sown;
  const part = Math.round(by * 256);
  for (let n = 0; n < last; n += 1) {
    const x = X[n] - ox;
    const y = Y[n] - oy;
    const z = Z[n] - oz;
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.01) continue;
    const k = focal / depth;
    const sx = w / 2 + (x * rx + y * ry + z * rz) * k;
    const sy = h / 2 - (x * ux + y * uy + z * uz) * k;
    if (!(sx >= 0 && sy >= 0 && sx < w && sy < h)) continue;
    let much = (Y[n] * oy > 0 ? near[n] : past[n]) * part;
    if (n > fadeFrom) {
      const comes = Math.min(1, (bare - ((n - least) / Math.max(1, more)) * (1 - clear)) / clear, (room - n) / (room * DOTS.edge));
      if (comes <= 0 && n >= least) continue;
      much = (much * (n < least ? clamp01((room - n) / (room * DOTS.edge)) : comes)) | 0;
    }
    if (much < 256) continue;
    const i = (sy | 0) * w + (sx | 0);
    const under = pixels[i] === 0 ? ground : pixels[i];
    const c = ink[n];
    // (The brighter of the two in each channel: a sun never darkens the light it stands before.)
    const r = under & 255;
    const g = (under >>> 8) & 255;
    const b = (under >>> 16) & 255;
    const R = (c & 255) - r;
    const G = ((c >>> 8) & 255) - g;
    const B = ((c >>> 16) & 255) - b;
    pixels[i] = (0xff000000 | ((b + (B > 0 ? (B * much) >> 16 : 0)) << 16) | ((g + (G > 0 ? (G * much) >> 16 : 0)) << 8) | (r + (R > 0 ? (R * much) >> 16 : 0))) >>> 0;
  }
}
