/**
 * ONE LIGHT (Luke, 2026-12-26: "continue with everything else, the lessons from the other project"; brief and report: docs/lanes/one-light/). A world seen from space is lit by one light: day
 * falls to night in a few wide, flat steps that run across land, sea and cloud alike, so the ball reads as one round thing; and its air is a few soft dotted steps outside its edge.
 *
 *  - THE STEP: the sine of the sun's height over the ground says which of four: full day, two between, night. A checker takes each edge over. A slope is leaned first and then takes the same
 *    step. A cloud's edges lie where the ground's do; it is only paler in each.
 *  - THE INKS: a kind's own daylight colour, as it was; its night a sixth of that and a breath of blue; the two between lie evenly.
 *  - TWO SUNS: each gives its own step and the brighter one is drawn; where both are at full day it is a step lighter than one alone. (Their colours are laid over after, as before.)
 *  - THE AIR: outside the edge it falls off by its height in four flat steps, by day and a little round into the night, and brighter with the sun behind the world.
 *
 * From space only: coming down it gives way evenly to the ground's own light (`oneShare`). `globe.ts` draws with it. Off: every picture is as it was, cell for cell (Temp/check-terrain-one-light.cjs).
 */
import { mix, pixel } from '../../engine';
import { AIR_BINS, airBin, type Air } from './atmosphere';
import { isSea, isSeaIce } from './biome';
import { BAYER4 } from './dither';
import { GLOWS, TONES, keepLight } from './palette';

/** The one switch. */
export const ONE_LIGHT = { on: true as boolean }; // For everybody since 2026-12-27 (Luke, shown the film: "Yes, put it live").

/** How high over the ground (radii) all of it is still there, and from where down none is. */
const FROM = 0.75;
const NONE = 0.18;
/** How much of it there is `high` radii up: 1 from space, 0 near the ground, evenly by how many times nearer one is. */
export function oneShare(high: number): number {
  if (high >= FROM) return 1;
  if (high <= NONE) return 0;
  const t = Math.log(high / NONE) / Math.log(FROM / NONE);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** The sun's height (a sine) at which a step ends: full day, the first between, and (for a slope turned away) the last. Level ground goes into night along the line it always did (globe.ts NIGHT_FROM to NIGHT_TO). */
const DAY = 0.5;
const LATE = 0.18;
const TURNED = -0.13;
/** Half the way one step takes to the next; the checker shows on the middle half of it. */
const SOFT = 0.05;
/** A slope is lit by its lean, but by no more than this over the level ground there: past dusk only the steepest still catch the sun. */
const REACH = 0.35;
/** How much more than it does a slope leans (small hills are told from the plain by it), and from what lean on by full day it is a step lighter still. */
const LEANS = 1.3;
const BRIGHT = 0.24;
const over = (l: number, edge: number): number => {
  const t = (l - edge) / (2 * SOFT) + 0.5;
  return t <= 0 ? 0 : t >= 1 ? 1 : t;
};
/** The tone (0.5 night, 1.5, 2.5, 3.5 full day: the middle of each) of ground lit by a sun `l` high over it. */
const stepTone = (l: number): number => 0.5 + over(l, TURNED) + over(l, LATE) + over(l, DAY);
/** ...level ground's: never the night's own, which `globe.ts` lays along its own line. */
const levelStep = (mu: number): number => Math.max(1.5, stepTone(mu));
/** ...and a step lighter by full day for a slope that leans far to the sun (`globe.ts` has both written out). */
const slopeBright = (mu: number, lean: number, step: number): number => step + over(lean, BRIGHT) * over(mu, DAY);

/**
 * The same looked up, for the drawer's rows, by the sun's height in `STEP_FINE`ths from -1 (`((l + 1) * STEP_FINE) | 0`): the tone (`STEP_BY`), level ground's (`LEVEL_BY`), and which stretch of the day it is
 * (`REACH_BY`: even in the middle of a step, odd over an edge; 0 for all the night and its line). Four samples in one even stretch: no dots between them. They lie on the great edges only: round
 * every small hill they were crumbs.
 */
export const STEP_FINE = 1024;
const STEPS_LONG = 2 * STEP_FINE + 2;
const heightOf = (n: number): number => (n + 0.5) / STEP_FINE - 1;
export const STEP_BY = Float32Array.from({ length: STEPS_LONG }, (_, n) => stepTone(heightOf(n)));
export const LEVEL_BY = Float32Array.from({ length: STEPS_LONG }, (_, n) => levelStep(heightOf(n)));
const NIGHT_ENDS = 0.02;
export const REACH_BY = Uint8Array.from({ length: STEPS_LONG }, (_, n) => {
  const l = heightOf(n);
  return l <= NIGHT_ENDS ? 0 : l <= LATE - SOFT ? 2 : l < LATE + SOFT ? 3 : l <= DAY - SOFT ? 4 : l < DAY + SOFT ? 5 : 6;
});
/** How far a slope leans the light, for what looks it up. */
export const SLOPES = { reach: REACH, leans: LEANS, bright: BRIGHT - SOFT, from: DAY - SOFT, per: 1 / (2 * SOFT) } as const;

/** ...and both as functions, looked up (each of two suns asks for its own). */
export const levelAt = (mu: number): number => LEVEL_BY[(((mu < 1 ? mu : 1) + 1) * STEP_FINE) | 0];
export const slopeAt = (mu: number, lit: number): number => {
  const lean = (lit - mu) * LEANS;
  const l = mu + (lean < REACH ? lean : REACH);
  const step = l <= -1 ? 0.5 : STEP_BY[((l < 1 ? l + 1 : 2) * STEP_FINE) | 0];
  return lean > SLOPES.bright && mu > SLOPES.from ? slopeBright(mu, lean, step) : step;
};

/** Two suns' steps together. */
export const twoSteps = (a: number, b: number): number => Math.max(a, b) + Math.max(0, Math.min(a, b) - 2.5);

/**
 * What a cell adds to its tone, for every picture, with this light or without (none of it: the dots there always were, to the last digit; so the drawer asks one table and never whether the light is on).
 * As much of the light as there is: along an edge (the first 32) a checker, away from one nothing; each for ground whose tones were flat (16) and for ground whose tones were dotted (16).
 */
export const ONE_DOTS = new Float64Array(64);
/** ...the same and a half, for what rounds down. */
export const DOTS_UP = new Float64Array(64);
export const STILL = 32;
const CHECK = 0.25;
/** (`flat`: the readable ground, TERRAIN READABLE: nothing on it is dotted against the screen, so neither are this light's edges there: they swam over the ground as one dragged it.) */
export function dotsFrame(one: number, flat: boolean): void {
  for (let n = 0; n < 16; n += 1) {
    const check = flat ? 0 : BAYER4[n] < 0.5 ? -CHECK : CHECK;
    ONE_DOTS[n] = check * one;
    const was = flat ? 0 : BAYER4[n] - 0.5;
    ONE_DOTS[16 + n] = was + (check - was) * one;
    ONE_DOTS[STILL + 16 + n] = was * (1 - one);
  }
  for (let n = 0; n < 64; n += 1) DOTS_UP[n] = ONE_DOTS[n] + 0.5;
}

/** The night's part of a colour, and what blue the night adds (of 255). */
const DARK = 0.16;
const NIGHT_BLUE = [5, 6, 15] as const;
const LIFT = 1.06;
const darkOf = (c: number): number => pixel(...([0, 8, 16].map((k, n) => Math.min(255, Math.round(((c >>> k) & 255) * DARK + NIGHT_BLUE[n]))) as [number, number, number]));
const litOf = (c: number): number => pixel(...([0, 8, 16].map((k) => Math.min(255, Math.round(((c >>> k) & 255) * LIFT))) as [number, number, number]));

type OneInks = { of: Uint32Array; soft: number; one: number; pal: Uint32Array; nightPal: Uint32Array };
const kept = new WeakMap<Uint32Array, OneInks>();
/** A world's inks in this light, `one` of the way over from its own (`pal`, `nightPal`); `soft`: at which softness of its snow. Made again only when one of these changes. */
export function oneInks(pal: Uint32Array, nightPal: Uint32Array, soft: number, one: number): { pal: Uint32Array; nightPal: Uint32Array } {
  let k = kept.get(pal);
  if (k !== undefined && k.of === nightPal && k.soft === soft && k.one === one) return k;
  k ??= { of: nightPal, soft, one, pal: new Uint32Array(pal.length), nightPal: new Uint32Array(nightPal.length) };
  Object.assign(k, { of: nightPal, soft, one });
  kept.set(pal, k);
  for (let b = 0; b < nightPal.length; b += 1) {
    const row = b * TONES;
    const glows = GLOWS.has(b % (nightPal.length / 2));
    // (Its colour by day: its own, not half of the way to the lit tone, which its sun has tinted, and hardly lighter than its plain one: dark ground stays dark beside light ground, basalt beside ash; open water its own alone: a lit sea went grey.)
    const kind = b % (nightPal.length / 2);
    const day = isSea(kind) && !isSeaIce(kind) ? pal[row + 2] : keepLight(mix(pal[row + 2], pal[row + 3], 0.45), mix(pal[row + 2], pal[row + 3], 0.22));
    const lit = litOf(day);
    const dark = darkOf(day);
    const tones = [dark, mix(dark, lit, 1 / 3), mix(dark, lit, 2 / 3), lit, mix(lit, pal[row + 4], 0.75)];
    for (let n = 0; n < TONES; n += 1) k.pal[row + n] = glows ? pal[row + n] : mix(pal[row + n], tones[n], one);
    k.nightPal[b] = glows ? nightPal[b] : mix(nightPal[b], dark, one);
  }
  return k;
}

/** A cloud's inks and a storm's, by the ground's own steps: night, the two between, day (and two suns' day). */
export const CLOUD_ONE = new Uint32Array(10);
/** How much of its day a cloud has at each. */
const CLOUD_HAS = [0.08, 0.52, 0.8, 1, 1] as const;
/** What it goes off into: the night's blue, not black, or its shaded side is a dirty grey. */
const CLOUD_NIGHT = [17, 22, 42] as const;
/** ...and laid over what each cloud's ink is without this light, as much as there is of it (none: that ink itself): three to a step (the cloud's own, its thin edge's, a storm's). */
export const CLOUD_DAY = new Uint32Array(18);
/** (...and the last three by night, from what a cloud is there without this light: `dark`.) */
export const CLOUD_DEEP = 15;
export function cloudFrame(cloud: number, thin: number, storm: number, dark: number, one: number): void {
  const night = pixel(...CLOUD_NIGHT);
  for (let n = 0; n < 5; n += 1) {
    CLOUD_ONE[n] = mix(night, cloud, CLOUD_HAS[n]);
    CLOUD_ONE[5 + n] = mix(night, storm, CLOUD_HAS[n]);
    CLOUD_DAY[n * 3] = one > 0 ? mix(cloud, CLOUD_ONE[n], one) : cloud;
    CLOUD_DAY[n * 3 + 1] = one > 0 ? mix(thin, CLOUD_ONE[n], one) : thin;
    CLOUD_DAY[n * 3 + 2] = one > 0 ? mix(storm, CLOUD_ONE[5 + n], one) : storm;
  }
  CLOUD_DAY[CLOUD_DEEP] = CLOUD_DAY[CLOUD_DEEP + 1] = one > 0 ? mix(dark, CLOUD_ONE[0], one) : dark;
  CLOUD_DAY[CLOUD_DEEP + 2] = one > 0 ? mix(dark, CLOUD_ONE[5], one) : dark;
}
/** The step of a cloud over ground with the sun `mu` high: `dot` the cell's own (ONE_DOTS), `night` whether this cell is over the line into night. */
export const cloudStep = (mu: number, dot: number, night: boolean): number => (night ? 0 : (levelAt(mu) + dot) | 0);

/** THE AIR OUTSIDE THE EDGE: to so many of its widths, falling so fast; how many cells wide it is at the least; how far round into the night it is lit. */
const AIR_REACH = 1.6;
const AIR_FALL = 2.2;
const AIR_LEAST = 7;
/** ...on a ball `r` cells in radius: a small one's comes out from as wide as its lit edge always was, or it had a halo all at once. */
export const airLeast = (r: number): number => 2 + (AIR_LEAST - 2) * Math.min(1, Math.max(0, (r - 12) / 18));
const AIR_STEPS = 4;
/** The brightest it gets, in steps: between the last two, so that even with the sun straight behind the world it is dots of both, never a ring of whole ink. */
const AIR_TOP = AIR_STEPS - 0.5;
const AIR_ROUND = 0.12;
/** With the sun behind the world its light comes on through the air: so many times brighter at the most. */
const FORWARD_MOST = 3.5;
const FORWARD = 0.35;
/** How much of the full light an air has: by how thick it is, and less where its colour glares (red and green are what the eye calls bright: a yellow air or a white one shouted where a blue one is soft). */
const GLARES = 125;
const strengthOf = (thick: number, ink: number): number => {
  const glare = ((ink & 255) + ((ink >>> 8) & 255)) / 2;
  return Math.min(0.74, 0.06 + 1.45 * thick) * (glare <= GLARES ? 1 : Math.max(0.5, (GLARES / glare) ** 2.5));
};

/** What the picture's air is made of, worked out once (`airTables`): each bin's strength at the edge, in steps, and its ink at each step; how fast it falls, by height. */
const AIR_FULL = new Float64Array(AIR_BINS);
const AIR_INKS = new Uint32Array(AIR_BINS * (AIR_STEPS + 1));
const FALL_FINE = 160;
const FALLS = Float64Array.from({ length: AIR_REACH * FALL_FINE + 2 }, (_, n) => Math.exp((-AIR_FALL * n) / FALL_FINE));
let airOf: Air | null = null;
let airBehind = NaN;
let litFrom = 0;
let litSpan = 1;
let airEnds = 0;
/**
 * For the air of this picture, the sun `behind` the world: how far its way leads away from whoever looks (a sine: 1 straight behind). Gives how high it still shows, in its widths: where even the
 * strongest of it has no dot left, nobody need look.
 */
export function airTables(air: Air, behind: number): number {
  if (airOf === air && airBehind === behind) return airEnds;
  [airOf, airBehind] = [air, behind];
  const c = behind > 0 ? behind : 0;
  const g = FORWARD;
  const phase = c <= 0 ? 1 : Math.min(FORWARD_MOST, ((1 + g * g) / (1 + g * g - 2 * g * c)) ** 1.5);
  litFrom = AIR_ROUND + c * c * FORWARD * 2;
  litSpan = 1 / (0.35 + litFrom);
  for (let bin = 0; bin < AIR_BINS; bin += 1) {
    AIR_FULL[bin] = strengthOf(air.thick, air.sky[bin]) * phase * AIR_STEPS;
    for (let n = 0; n <= AIR_STEPS; n += 1) AIR_INKS[bin * (AIR_STEPS + 1) + n] = mix(pixel(0, 0, 0), air.sky[bin], n / AIR_STEPS);
  }
  airEnds = Math.min(AIR_REACH, Math.max(0, Math.log(Math.max(...AIR_FULL) / 0.5) / AIR_FALL) + 1 / FALL_FINE);
  return airEnds;
}
/**
 * The air's colour at a cell outside the edge, over the black behind it; 0 where none shows. `h` how high, in its own widths; `mu` the sun's height over the edge there; `bayer` the cell's.
 * (`airTables` first.)
 */
export function airInk(h: number, mu: number, bayer: number): number {
  if (h >= airEnds) return 0;
  const by = (mu + litFrom) * litSpan;
  if (by <= 0) return 0;
  const bin = airBin(mu > 0.1 ? mu : 0.1);
  const full = FALLS[h > 0 ? (h * FALL_FINE) | 0 : 0] * AIR_FULL[bin] * (by < 1 ? by : 1);
  const glow = full < AIR_TOP ? full : AIR_TOP;
  // (Every step is dots of itself and of the next, the first one too: a band of whole ink was a ring drawn round a ball.)
  const step = (glow + (bayer < 0.5 ? 0 : glow < 1 ? 0.5 : 1)) | 0;
  return step <= 0 ? 0 : AIR_INKS[bin * (AIR_STEPS + 1) + (step < AIR_STEPS ? step : AIR_STEPS)];
}
