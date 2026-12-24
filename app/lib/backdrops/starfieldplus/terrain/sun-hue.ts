/**
 * THE NEW GROUND, piece E (docs/lanes/new-ground/FITS.md, part 8; from PAPER FITS' bench, light.cjs): WHAT A SUN'S LIGHT DOES TO EVERYTHING ONE SEES, from one number, its heat (0 to 1, as the site has it: 0.4 is our own).
 *  - LIGHT: a glowing body of its warmth measured against ours; under 3,900 K its own gases take a share of green and blue. The eye gets used to a third of the tint.
 *  - SKY: that light scattered by the air, blue five times as readily as red, paler toward the horizon.
 * At a heat of 0.4 all of it is 1. All colours here are shares of light (linear), red, green, blue.
 */
export type Three = readonly [number, number, number];
const LIN = Float64Array.from({ length: 256 }, (_, n) => { const x = n / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
/** A colour's number (0 to 255) as light, and light as such a number again (not rounded). */
export const lin = (v: number): number => { if (v <= 0) return 0; if (v >= 255) return 1; const n = v | 0; return LIN[n] + (LIN[n + 1] - LIN[n]) * (v - n); };
const UN = Float64Array.from({ length: 4098 }, (_, n) => { const v = Math.min(1, (n / 4096) ** 2); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
export const un = (v: number): number => { if (v <= 0) return 0; if (v >= 1) return 255; const x = Math.sqrt(v) * 4096, n = x | 0; return UN[n] + (UN[n + 1] - UN[n]) * (x - n); };
export const bright = (c: Three): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const OURS = 0.4;
const kelvin = (heat: number): number => 3200 * 4.4 ** heat;
const WAVE = [0.61, 0.55, 0.465];
function raw(heat: number): { light: Three; violet: number } {
  const k0 = kelvin(OURS), d = 14388 * (1 / (k0 * (kelvin(heat) / k0) ** 1.05) - 1 / k0), of = (w: number): number => Math.exp(-d / w), g = of(WAVE[1]);
  const gas = 1 - smooth(3900, 3150, kelvin(heat));
  return { light: [of(WAVE[0]) / g, 0.6 + 0.4 * gas, (of(WAVE[2]) / g) * (0.72 + 0.28 * gas)], violet: of(0.42) / g };
}
/** The light on the ground as the eye has it: a thing's own colour is multiplied by it. */
export function lightOfHeat(heat: number): Three {
  const l = raw(heat).light.map((v) => v ** (2 / 3)) as unknown as Three, y = bright(l);
  return [l[0] / y, l[1] / y, l[2] / y];
}
/** A colour's hue at so much light; what a channel can't give goes toward white. */
export function setBright(c: Three, y: number): Three {
  const k = y / Math.max(1e-6, bright(c)), v = [c[0] * k, c[1] * k, c[2] * k] as const, m = Math.max(...v);
  if (m <= 1) return v;
  const f = (m - 1) / (m - y);
  return [v[0] + (y - v[0]) * f, v[1] + (y - v[1]) * f, v[2] + (y - v[2]) * f];
}
const AIR = [0.661, 1, 1.957];
function scattered(heat: number): number[] {
  const { light, violet } = raw(heat), s = light.map((l, i) => l * (1 - Math.exp(-0.35 * AIR[i])));
  if (violet > 1) s[0] += 0.1 * (violet - 1);
  const m = Math.max(...s);
  return s.map((v, i) => (v / m) ** 1.65 / light[i] ** (1 / 3));
}
const brightOf = (heat: number): number => (heat < OURS ? 0.72 + 0.28 * smooth(-0.05, 0.13, heat) : 1 + 0.12 * smooth(OURS, 1, heat));
/** Today's day sky under another sun; `low` 0 overhead to 1 at the horizon. */
function skyUnder(base: Three, heat: number, low: number): Three {
  const a0 = scattered(heat), b0 = scattered(OURS), y = bright(base) * brightOf(heat) * (heat < OURS ? 1 - 0.3 * (1 - low) * (1 - smooth(0, 0.3, heat)) : 1);
  const own = base.map((v, i) => (v * a0[i]) / b0[i]) as unknown as Three, a = setBright(own, y), c = setBright(own, y * Math.max(1, Math.max(...base) / Math.max(...a)) ** 0.55);
  const white = setBright(raw(heat).light, bright(c)), k = (heat < OURS ? 0.6 : 0.3) * low * smooth(0, 0.3, Math.abs(heat - OURS));
  return [c[0] + (white[0] - c[0]) * k, c[1] + (white[1] - c[1]) * k, c[2] + (white[2] - c[2]) * k];
}
/** Today's sky over a mild world: what the table is worked out on. */
const TOP: Three = [lin(88), lin(115), lin(175)];
const LOW: Three = [lin(135), lin(170), lin(235)];
/** How far a sun is from ours, for a sky's hue: none under one like ours, all of it far from one. */
const farFrom = (heat: number): number => 1 - Math.exp(-(((heat - OURS) / 0.15) ** 2));
const inkOf = (c: Three): number => (0xff000000 | (Math.round(un(c[2])) << 16) | (Math.round(un(c[1])) << 8) | Math.round(un(c[0]))) >>> 0;
const lightsOf = (ink: number): Three => [lin(ink & 255), lin((ink >>> 8) & 255), lin((ink >>> 16) & 255)];
/** A world's own day air under its sun: ITS HUE TURNS to the table's, its lightness goes as the table's does. (Multiplied by the table's own factors a strong blue came out lavender under a red sun: tried on the bench.) */
export function dayAir(ink: number, heat: number): number {
  const own = lightsOf(ink), k = farFrom(heat), to = skyUnder(TOP, heat, 0.8), y = bright(own) * (bright(to) / bright(skyUnder(TOP, OURS, 0.8)));
  const hue = setBright(to, y), kept = setBright(own, y);
  return inkOf([kept[0] + (hue[0] - kept[0]) * k, kept[1] + (hue[1] - kept[1]) * k, kept[2] + (hue[2] - kept[2]) * k]);
}
/** What the horizon is whitened with: that sun's own white, ours under ours. */
export function whiteUnder(white: number, heat: number): number {
  const w = lightsOf(white), k = farFrom(heat), low = setBright(skyUnder(LOW, heat, 1), 0.62);
  return inkOf([w[0] + (low[0] - w[0]) * k, w[1] + (low[1] - w[1]) * k, w[2] + (low[2] - w[2]) * k]);
}
/** A thing's own colour in that sun's light (its lightness kept under white). */
export function inLight(ink: number, heat: number): number {
  const l = lightOfHeat(heat), c = lightsOf(ink), m = [c[0] * l[0], c[1] * l[1], c[2] * l[2]] as const;
  return inkOf(setBright(m, Math.min(0.86, bright(m))));
}
/** What a shade leans to: the sky's own colour, as dark as the navy it is under our sun (red, green, blue, 0 to 255). */
export function shadeUnder(ours: Three, light: number, heat: number): Three {
  const k = farFrom(heat), a = setBright(skyUnder(TOP, heat, 0), light);
  return [0, 1, 2].map((i) => ours[i] + (un(a[i]) - ours[i]) * k) as unknown as Three;
}
