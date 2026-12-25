/**
 * THE PAPER OF A WORLD WITHOUT WATER (docs/lanes/world-pasts/BRIEF.md, 3): six inks, all of the world's own colour at fixed steps of light, and one near black for a gorge; hard edges, three lights, and the shade the hand's own deep blue. There is no sea and no sheet of air to lead the
 * eye here: light and shade are the loudest thing, longest at the edge of night. Pure: numbers in, numbers out; whoever draws (the page's own drawer, the card, a bench) asks here.
 */
import { frostAt, lineAt, rayAt, sandAt, type Past } from '../past';

/** What lies there. */
export const DEAD = { DUST: 0, HIGH: 1, FLOOD: 2, RAY: 3, FROST: 4, ROCK: 5, GORGE: 6 } as const;
export type DeadKind = (typeof DEAD)[keyof typeof DEAD];
/** How light each ink is (of white's 1, as the eye weighs red, green and blue), and how much of the world's own colour it keeps. */
export const DEAD_LIGHT: readonly number[] = [0.54, 0.64, 0.31, 0.77, 0.79, 0.44, 0.06];
/** How light anything in full sun may be, of white's 1: as soft as snow near the ground (palette.ts `SOFT`). */
const SOFTEST = 0.82;
const DEAD_COLOUR: readonly number[] = [1, 0.92, 1, 0.6, 0.3, 0.9, 0.4];

/** The hand's deep blue for shade: paper.ts `LIGHTS.shade`, whose file asks this one's askers and so can't be asked from here (Temp/check-world-pasts.cjs holds the two together). */
export const SHADE: readonly number[] = [30, 36, 84];
/** High ground begins here (heights), and rock where the land is this steep (radii a radian, as `slopeOfOut`). */
const HIGH_FROM = 0.2;
const ROCK_FROM = 0.03;

/** The kind of ground at a place. `h` and `steep` as planet.ts found them there, `lava` whether a flood lies on top, `tear` a noise of the place (-1 to 1) that frays the edges. `cell`: how wide one sample is
 * (radians): told that, a gorge's floor is an ink of its own and a long scarp's wall is rock, neither narrower than a line one can follow; not told (0), neither is drawn. */
export function deadKind(p: Past, x: number, y: number, z: number, h: number, steep: number, lava: boolean, tear: number, cell = 0): DeadKind {
  if (cell > 0) {
    const line = lineAt(p, x, y, z, 0.75 * cell);
    if (line > 0) return line === 1 ? DEAD.GORGE : DEAD.ROCK;
  }
  if (frostAt(p, x, y, z, tear)) return DEAD.FROST;
  const ray = p.rays.length > 0 ? rayAt(p, x, y, z) : 0;
  if (steep > ROCK_FROM * (1 + 0.2 * tear) && ray !== 2) return DEAD.ROCK;
  if (ray > 0) return DEAD.RAY;
  // (Blown sand is as pale as the high ground it was ground from.)
  if (sandAt(p, x, y, z, h, tear) > 0) return DEAD.HIGH;
  if (lava) return DEAD.FLOOD;
  return h > HIGH_FROM + 0.05 * tear ? DEAD.HIGH : DEAD.DUST;
}

const luma = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;
/** A colour of light `l` as light as `want`, its hue kept: where a channel is full the rest of the way is toward white. */
function toLight(from: readonly number[], l: number, want: number): number[] {
  const c = from.map((v) => (v * want) / l);
  const top = Math.max(...c);
  if (top <= 250) return c;
  const full = c.map((v) => (v * 250) / top);
  const now = luma(full[0], full[1], full[2]);
  const by = Math.max(0, (want - now) / (255 - now));
  return full.map((v) => v + (255 - v) * by);
}
/** The inks of a world whose own colour is this (red, green, blue of 255), three numbers each. */
export function deadInks(r: number, g: number, b: number): Float64Array {
  const out = new Float64Array(DEAD_LIGHT.length * 3);
  const l = Math.max(1, luma(r, g, b));
  for (let k = 0; k < DEAD_LIGHT.length; k += 1) {
    const want = DEAD_LIGHT[k] * 255;
    const c = toLight([r, g, b].map((v) => l + (v - l) * DEAD_COLOUR[k]), l, want);
    for (let n = 0; n < 3; n += 1) out[k * 3 + n] = Math.min(255, c[n]);
  }
  return out;
}

/** THE THREE LIGHTS, as the map has them (paper.ts): 0 shade, 1 plain, 2 sunlit; by how much light the slope gets to what level ground gets there. */
export const lightOn = (slope: number, level: number): number => { const by = slope / Math.max(0.04, level); return by > 1.17 ? 2 : by < 0.68 ? 0 : 1; };
/** An ink in one of the three. */
export function inLight(ink: readonly [number, number, number], light: number): [number, number, number] {
  if (light === 2) {
    // (Never past SOFTEST: frost and young dust in full sun would else be the brightest thing on the screen, and hurt.)
    const l = Math.max(1, luma(ink[0], ink[1], ink[2]));
    const c = toLight(ink, l, Math.max(l, Math.min(SOFTEST * 255, l * 1.42)));
    return [c[0], c[1], c[2]];
  }
  if (light === 1) return [ink[0], ink[1], ink[2]];
  // SHADE IS AN INK OF ITS OWN: the hand's deep blue (`SHADE`), on every world the same; a little lighter on light ground, and a breath of the ground in it.
  const l = luma(ink[0], ink[1], ink[2]) / 255;
  if (l < 0.1) return [ink[0], ink[1], ink[2]]; // (What is as dark as that gets no darker: a gorge's floor.)
  const c = SHADE.map((v, n) => v * (0.85 + 0.4 * l) + ink[n] * 0.07);
  return [c[0], c[1], c[2]];
}
