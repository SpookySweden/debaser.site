/**
 * SECOND SUNS, from the ground (Luke, 2026-12-12: "imagine tattoine with two suns"): the light of a world's other sun on its land, its sea,
 * its clouds and its air, for `globe.ts`. (A world of one sun asks nothing here.)
 *
 * What `globe.ts` draws goes by one height of the sun. With two that is the height of whichever is higher (`bothHigh`), a slope is lit by each from where it
 * stands (`bothLit`), and what the second gives in colour, and what is lost where only the dimmer one shines, is laid over the drawn ground after
 * (`side`, `level`, `light` a sample, then `TWO_INK` a cell), off the ground's own samples, so it lies as still on the land as the land does.
 */
import { pixel } from '../../engine';
import { levelStep, slopeStep, twoSteps } from './one-light';
import { DAY_FROM, DAY_TO, LEVEL_SUN, NIGHT_FROM, NIGHT_TO, RELIEF_SHADE, TELL, TELL_SNOW } from './globe';

/** One of the other suns where it stands on the screen and the way to it (as SecondSun's), its own colour, and how bright its light is (`litShare`, and as much of it as has come: `shows`). */
export type OtherSun = { x: number; y: number; r: number; dx: number; dy: number; dz: number; ink: number; lit: number; shows: number };
/** A world's second sun: the way to it (the frame `GlobeView.lx` is in), how bright each sun's side is, and its colour; both suns' heats (0 to 1), where suns have the colour of their heat; and every other sun's disc in the picture. */
export type SecondSun = { x: number; y: number; z: number; lit1: number; lit2: number; ink: number; heats?: readonly [number, number]; discs?: readonly OtherSun[]; suns?: readonly SunThere[] };
/** One of a world's other suns, in the picture or not: the way to it (the same frame), its colour, and how bright its light is there (`litShare`). */
export type SunThere = { x: number; y: number; z: number; ink: number; lit: number };

/** How much of a sun's own colour its light gives what it falls on: ground, and sky. */
const GROUND_TINT = 0.85;
const SKY_TINT = 1;
/** Steps of colour from the first sun's light to the second's, and of brightness: too small to be seen as lines across a plain. */
export const SIDES = 12;
export const LIGHTS = 64;
/** Under this brightness (`eyeOf`) a sun's day comes up out of the night, not at once. */
const WHOLE_LIT = 0.5;
const UNDER = -1;

/** How bright a day by a sun of `lit` is to somebody standing in it: the eye opens to a dim one, so its ground can be read; from nothing it comes evenly. */
export function eyeOf(lit: number): number {
  const t = lit <= 0 ? 0 : lit >= 0.1 ? 1 : lit / 0.1;
  return Math.max(0, lit) ** 0.35 * t * t * (3 - 2 * t);
}

let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; // toward each, in the planet's frame
let lx = 0, ly = 0, lz = 0, mx = 0, my = 0, mz = 0; // and in the facing one
let lit1 = 1, lit2 = 0;
let groundTint = GROUND_TINT;
/** The second sun's light against the first's, in red, green and blue: as bright, another colour. */
const HUE = new Float64Array(3);
/** Of 256, in red, green and blue: a drawn cell's colour in the light of a side (0 the first sun's to SIDES the second's) and a brightness (0 to LIGHTS). */
export const TWO_INK = new Uint16Array((SIDES + 1) * (LIGHTS + 1) * 3);

const luma = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;
/**
 * The light of a sun by its heat, in red, green and blue against our own sun's (heat 0.4): a glowing body's, with what the eye does not get used to (docs/lanes/new-ground/FITS.md, part 8, LIGHT; in linear light).
 * The hotter sun of two is always the bluer: by their dyes a yellow one's light over a red one's came out green, for the yellow dye has less blue in it than the red.
 */
const LIGHT_AT = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1];
const LIGHT_BY = [
  [1.57, 1.39, 1.21, 1.13, 1.1, 1.05, 1, 0.96, 0.93, 0.9, 0.88, 0.84],
  [0.87, 0.92, 0.97, 0.98, 0.99, 1, 1, 1, 1, 1.01, 1.01, 1.01],
  [0.61, 0.66, 0.71, 0.76, 0.81, 0.91, 1, 1.09, 1.16, 1.24, 1.3, 1.41],
];
export function lightOf(heat: number): [number, number, number] {
  const h = Math.max(0, Math.min(1, heat));
  let k = 0;
  while (k < LIGHT_AT.length - 2 && h > LIGHT_AT[k + 1]) k += 1;
  const t = (h - LIGHT_AT[k]) / (LIGHT_AT[k + 1] - LIGHT_AT[k]);
  const at = (row: readonly number[]): number => row[k] + (row[k + 1] - row[k]) * t;
  return [at(LIGHT_BY[0]), at(LIGHT_BY[1]), at(LIGHT_BY[2])];
}
/** What the second sun's light is times the first's, in the picture's own red, green and blue. */
function against(s: SecondSun, ink1: number): [number, number, number] {
  if (s.heats === undefined) {
    const of = (c: number, k: number): number => ((c >>> k) & 255) + 40;
    return [of(s.ink, 0) / of(ink1, 0), of(s.ink, 8) / of(ink1, 8), of(s.ink, 16) / of(ink1, 16)];
  }
  const [a, b] = [lightOf(s.heats[0]), lightOf(s.heats[1])];
  return [(b[0] / a[0]) ** (1 / 2.2), (b[1] / a[1]) ** (1 / 2.2), (b[2] / a[2]) ** (1 / 2.2)];
}

/** The frame's two suns: `M` the facing frame to the planet's, `ink1` the first's colour, `tint` false where colours are not light (HEAT). */
export function twoFrame(M: ArrayLike<number>, l1: readonly [number, number, number], s: SecondSun, ink1: number, tint: boolean): void {
  [lx, ly, lz] = l1;
  const n = Math.hypot(s.x, s.y, s.z) || 1;
  [mx, my, mz] = [s.x / n, s.y / n, s.z / n];
  [ax, ay, az] = [M[0] * lx + M[1] * ly + M[2] * lz, M[3] * lx + M[4] * ly + M[5] * lz, M[6] * lx + M[7] * ly + M[8] * lz];
  [bx, by, bz] = [M[0] * mx + M[1] * my + M[2] * mz, M[3] * mx + M[4] * my + M[5] * mz, M[6] * mx + M[7] * my + M[8] * mz];
  [lit1, lit2] = [s.lit1, s.lit2];
  groundTint = tint ? GROUND_TINT : 0;
  const [r, g, b] = against(s, ink1);
  const k = tint ? 1 / luma(r, g, b) : 0;
  for (let i = 0; i < 3; i += 1) HUE[i] = tint ? Math.min(1.6, Math.max(0.35, [r, g, b][i] * k)) : 1;
  for (let side = 0; side <= SIDES; side += 1) for (let l = 0; l <= LIGHTS; l += 1) for (let i = 0; i < 3; i += 1) {
    TWO_INK[(side * (LIGHTS + 1) + l) * 3 + i] = Math.round(256 * (l / LIGHTS) * (1 + (HUE[i] - 1) * groundTint * (side / SIDES)));
  }
}
/** `c` in the second sun's light, `k` of it. */
export function inTwo(c: number, k: number, light = 1): number {
  const at = (v: number, i: number): number => Math.min(255, Math.round((v & 255) * light * (1 + (HUE[i] - 1) * k)));
  return pixel(at(c, 0), at(c >>> 8, 1), at(c >>> 16, 2));
}
/** A colour that is the second sun's own already, made ready for `TWO_INK` to lay `side` of that sun's light over it: what comes out is the colour itself. */
export function beforeTwo(c: number, side: number): number {
  const at = (n: number, i: number): number => Math.min(255, Math.round(((c >>> n) & 255) / (1 + (HUE[i] - 1) * groundTint * side)));
  return pixel(at(0, 0), at(8, 1), at(16, 2));
}
export const skyInTwo = (c: number, k: number): number => inTwo(c, k * SKY_TINT);
/**
 * TWO LIGHTS IN ONE AIR ARE ADDED (light, not paint): what each sun makes the sky is so strong as the eye has it (`e1`, `e2`, 0 to 1), and the eye's scale is no scale of light, so both are
 * turned into light, added there, and turned back. The sky of two suns is in no colour darker than either's alone; one far brighter than the other all but drowns it, as by day the moon.
 */
const LIGHT_POWER = 2.2;
const added = (e1: number, e2: number): number => (e1 ** LIGHT_POWER + e2 ** LIGHT_POWER) ** (1 / LIGHT_POWER);
// (Full day is the most two make; where one alone is over that already, it is as it was.)
export const bothStrong = (e1: number, e2: number): number => (e2 <= 0 ? e1 : e1 <= 0 ? e2 : Math.min(Math.max(1, e1, e2), added(e1, e2)));
/** The colour to draw at that strength (`bothStrong`): the one's `c1` as strong as `e1` and the other's `c2` as strong as `e2`, together. */
export function bothInk(c1: number, e1: number, c2: number, e2: number): number {
  // (By night neither gives any, and it is the night's own colour, the first's.)
  const [a, b] = [Math.max(0, e1) + 0.02, Math.max(0, e2)];
  if (b <= 0) return c1;
  const by = added(a, b);
  const of = (n: number): number => {
    const [u, v] = [((c1 >>> n) & 255) * a, ((c2 >>> n) & 255) * b];
    return Math.min(255, Math.round(added(u, v) / by));
  };
  return pixel(of(0), of(8), of(16));
}

/** A sun's height as the drawing takes it: its own, and lower the less of a dim one's light there is. */
const upOf = (mu: number, lit: number): number => (lit >= WHOLE_LIT || mu <= UNDER ? mu : UNDER + ((mu - UNDER) * lit) / WHOLE_LIT);
const higher = (m1: number, m2: number): number => {
  const a = upOf(m1, lit1);
  const b = upOf(m2, lit2);
  return a > b ? a : b;
};
/** Each sun's height over the way (x, y, z) in the facing frame, and the height the drawing goes by. */
export const firstHigh = (x: number, y: number, z: number): number => x * lx + y * ly + z * lz;
export const secondHigh = (x: number, y: number, z: number): number => x * mx + y * my + z * mz;
/** How bright the second is, as the eye has it. */
export const secondLit = (): number => lit2;
export const bothHigh = (x: number, y: number, z: number): number => higher(firstHigh(x, y, z), secondHigh(x, y, z));

/** How much of the night has gone out of the ground (`globe.ts` nightOn's own line). */
const dawnOf = (mu: number): number => (mu <= NIGHT_TO ? 0 : mu >= NIGHT_FROM ? 1 : (mu - NIGHT_TO) / (NIGHT_FROM - NIGHT_TO));
/** The dimmest day there is. */
const LEAST_DAY = 0.4;
const dayOf = (mu: number): number => (mu > DAY_FROM ? 1 : mu < DAY_TO ? 0 : (mu - DAY_TO) / (DAY_FROM - DAY_TO));
/** How much of a sun's light has come over the edge of the world: slower than the ground's own day, so its colour comes and goes with no line. */
const comeOf = (mu: number): number => {
  const t = (mu - NIGHT_TO) / 0.2;
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
/** `globe.ts`'s own light on a slope (a sun `mu` high, `lit` how squarely the slope faces it), once for each sun. */
const slope = (mu: number, lit: number, cold: boolean): number =>
  mu > LEVEL_SUN ? LEVEL_SUN + (mu - LEVEL_SUN) * (cold ? 1 : 0.15) + (lit - mu) * RELIEF_SHADE * (1 + (mu - LEVEL_SUN) * (cold ? TELL_SNOW : TELL)) : mu + (lit - mu) * RELIEF_SHADE;

/** What the last ground asked about has: how much of its colour is the second sun's light (its slope's, and level ground's there), and how bright it is. */
export const LIT = { side: 0, level: 0, light: 1 };
/** The place `levelLit` was last asked about: each sun's height there, the one the drawing takes it at, and its light (`bothLit` is asked about the same place after: once worked out, not twice). */
const HERE = { m1: 0.5, m2: 0.5, u1: 0.5, u2: 0.5, g1: 0.5, g2: 0.5 };
const sideOf = (g1: number, g2: number, f1: number, f2: number): number => {
  const a = g1 * (0.12 + 0.88 * (f1 > 0 ? f1 : 0));
  const b = g2 * (0.12 + 0.88 * (f2 > 0 ? f2 : 0));
  return b / (a + b + 0.02);
};
/** The light on level ground at the way (x, y, z) of the facing frame, into LIT; the height the drawing goes by. */
export function levelLit(x: number, y: number, z: number): number {
  const m1 = (HERE.m1 = x * lx + y * ly + z * lz);
  const m2 = (HERE.m2 = x * mx + y * my + z * mz);
  // (By the height the drawing takes each at: one that has hardly come yet leaves the night as dark as it is.)
  const u1 = (HERE.u1 = upOf(m1, lit1));
  const u2 = (HERE.u2 = upOf(m2, lit2));
  const g1 = (HERE.g1 = comeOf(u1) * lit1);
  const g2 = (HERE.g2 = comeOf(u2) * lit2);
  LIT.level = LIT.side = sideOf(g1, g2, m1, m2);
  // (Where only the dimmer one shines it is a dimmer day, never a darker one than the night; none of it by night, which is as dark as it was: it goes with the night's own colours.)
  const d1 = dawnOf(u1);
  const d2 = dawnOf(u2);
  const l1 = lit1 > LEAST_DAY ? lit1 : LEAST_DAY;
  const l2 = lit2 > LEAST_DAY ? lit2 : LEAST_DAY;
  // (As the brighter one goes down beside the other, its brightness goes as slowly as its colour: gone in a third of a degree, all the land grew darker from one picture to the next.)
  const c1 = lit1 > 0 ? g1 / lit1 : 0;
  const c2 = lit2 > 0 ? g2 / lit2 : 0;
  const most = l1 >= l2 ? l2 + (l1 - l2) * (c1 > 1 - c2 ? c1 : 1 - c2) : l1 + (l2 - l1) * (c2 > 1 - c1 ? c2 : 1 - c1);
  const day = d1 > d2 ? d1 : d2;
  LIT.light = 1 - day + day * most;
  return u1 > u2 ? u1 : u2;
}
/**
 * The light on a slope (its normal n, in the planet's frame) at the place `levelLit` was asked about: as `globe.ts` has it for one sun, over the day `day` there; LIT.side its colour.
 * (`levelLit` of the same place first.)
 */
export function bothLit(nx: number, ny: number, nz: number, cold: boolean, day: number): number {
  const { m1, m2, u1, u2 } = HERE;
  const f1 = nx * ax + ny * ay + nz * az;
  const f2 = nx * bx + ny * by + nz * bz;
  LIT.side = sideOf(HERE.g1, HERE.g2, f1, f2);
  if (day <= 0) return slope(m1, f1, cold);
  const s1 = slope(u1, u1 + f1 - m1, cold);
  const s2 = slope(u2, u2 + f2 - m2, cold);
  // (Each against the brightness laid over the ground after, LIT.light: so a dim sun's day has the same tones, only dimmer.)
  const w1 = dayOf(u1) * Math.min(1, lit1 / LIT.light);
  const w2 = dayOf(u2) * Math.min(1, lit2 / LIT.light);
  const a = s1 > 0 ? s1 * w1 : 0;
  const b = s2 > 0 ? s2 * w2 : 0;
  // (Turned from both: how far, by each as it has light there.)
  if (a <= 0 && b <= 0) return (s1 * w1 + s2 * w2) / (w1 + w2 + 1e-9);
  // (Not their sum: two suns either side would leave no slope darker than another.)
  return ((a > b ? a : b) + 0.2 * (a < b ? a : b)) / day;
}
/** ONE LIGHT (one-light.ts): the step level ground has at the place `levelLit` was asked about, by both suns; and a slope's (its normal n, in the planet's frame). */
export const levelTwo = (): number => twoSteps(levelStep(HERE.u1), levelStep(HERE.u2));
export const slopeTwo = (nx: number, ny: number, nz: number): number =>
  twoSteps(slopeStep(HERE.u1, HERE.u1 + nx * ax + ny * ay + nz * az - HERE.m1), slopeStep(HERE.u2, HERE.u2 + nx * bx + ny * by + nz * bz - HERE.m2));
/** `bothLit` of level ground there (q, its way in the planet's frame), leaving LIT as it is. */
export function levelTone(qx: number, qy: number, qz: number, cold: boolean, day: number): number {
  const side = LIT.side;
  const lit = bothLit(qx, qy, qz, cold, day);
  LIT.side = side;
  return lit;
}
/** The sky toward (x, y, z), a way in the facing frame, as `globe.ts` reads one sun's glow: how near it is to whichever sun is low (`T1`, `T2`: each one's twilight). */
export function glowWay(x: number, y: number, z: number, T1: number, T2: number): number {
  const a = firstHigh(x, y, z);
  const b = secondHigh(x, y, z);
  const most = T1 > T2 ? T1 : T2;
  if (most <= 0) return a;
  const k = ((a > 0 ? a * a : 0) * T1 + (b > 0 ? b * b : 0) * T2) / most;
  return k >= 1 ? 1 : Math.sqrt(k);
}
/** Which way the brighter sun is, for the clouds' shadows; how much of one it throws (`mu` its height): none as the two change places, so none jumps (within some 6% of each other's light: `lit1` and `lit2` are what the eye makes of it). */
export const mainSun = (): readonly [number, number, number] => (lit1 >= lit2 ? [ax, ay, az] : [bx, by, bz]);
/**
 * THE SHADOW'S COLOUR: a cloud before the brighter of two suns takes that one's light from the ground under it, and what is left there is the other's (and the sky's). `side` the second's share
 * of the light in the open, `shade` how deep the shadow is, 0 to 1: its share in the shadow. Under one sun, or with the other down, the light is of one colour in it and out of it.
 */
const SHADOW_TAKES = 0.75;
export function shadedSide(side: number, shade: number): number {
  const left = 1 - SHADOW_TAKES * shade * mainShare();
  const [a, b] = lit1 >= lit2 ? [(1 - side) * left, side] : [1 - side, side * left];
  return b / (a + b + 1e-9);
}
export const mainShare = (): number => Math.min(1, Math.abs(lit1 - lit2) / 0.005);
