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
import { airBin, type Air } from './atmosphere';
import { isSea, isSeaIce } from './biome';
import { BAYER4 } from './dither';
import { GLOWS, TONES, keepLight } from './palette';

/** The one switch. */
export const ONE_LIGHT = { on: false as boolean };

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
export const stepTone = (l: number): number => 0.5 + over(l, TURNED) + over(l, LATE) + over(l, DAY);
/** ...level ground's: never the night's own, which `globe.ts` lays along its own line. */
export const levelStep = (mu: number): number => Math.max(1.5, stepTone(mu));
/** ...a slope's, `lit` how squarely it faces the sun that stands `mu` high over level ground. */
export const slopeStep = (mu: number, lit: number): number => {
  const lean = (lit - mu) * LEANS;
  return stepTone(mu + Math.min(REACH, lean)) + (mu > LATE ? over(lean, BRIGHT) * over(mu, DAY) : 0);
};
/** Whether level ground is in one step all the way between two heights of the sun: then no dots. They lie on the great edges only: round every small hill they were crumbs. */
export const isSteady = (low: number, high: number): boolean => stepTone(low) === stepTone(high);
/** Two suns' steps together. */
export const twoSteps = (a: number, b: number): number => Math.max(a, b) + over(Math.min(a, b), 3) * (Math.min(a, b) >= 3 ? 1 : 0);

/** What a cell adds to its tone, as much of it as there is of this light: along an edge (the first 32) a checker, away from one nothing; each for ground whose tones were flat (16) and for ground whose tones were dotted (16). */
export const ONE_DOTS = new Float64Array(64);
export const STILL = 32;
const CHECK = 0.25;
export function dotsFrame(one: number): void {
  for (let n = 0; n < 16; n += 1) {
    const check = BAYER4[n] < 0.5 ? -CHECK : CHECK;
    ONE_DOTS[n] = check * one;
    ONE_DOTS[16 + n] = BAYER4[n] - 0.5 + (check - (BAYER4[n] - 0.5)) * one;
    ONE_DOTS[STILL + 16 + n] = (BAYER4[n] - 0.5) * (1 - one);
  }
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
export function cloudFrame(cloud: number, storm: number): void {
  const night = pixel(...CLOUD_NIGHT);
  for (let n = 0; n < 5; n += 1) {
    CLOUD_ONE[n] = mix(night, cloud, CLOUD_HAS[n]);
    CLOUD_ONE[5 + n] = mix(night, storm, CLOUD_HAS[n]);
  }
}
/** The step of a cloud over ground with the sun `mu` high: `dot` the cell's own (ONE_DOTS), `night` whether this cell is over the line into night. */
export const cloudStep = (mu: number, dot: number, night: boolean): number => (night ? 0 : (levelStep(mu) + dot) | 0);

/** THE AIR OUTSIDE THE EDGE: to so many of its widths, falling so fast; how many cells wide it is at the least; how far round into the night it is lit. */
export const AIR_REACH = 1.6;
const AIR_FALL = 2.2;
export const AIR_LEAST = 7;
const AIR_STEPS = 4;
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

/**
 * The air's colour at a cell outside the edge, over the black behind it; 0 where none shows. `h` how high, in its own widths; `mu` the sun's height over the edge there; `behind` the way
 * to the sun away from whoever looks (its sine: 1 straight behind the world); `bayer` the cell's.
 */
export function airInk(air: Air, h: number, mu: number, behind: number, bayer: number): number {
  if (h >= AIR_REACH) return 0;
  const c = behind > 0 ? behind : 0;
  const forward = c * c * FORWARD * 2;
  const g = FORWARD;
  const phase = c <= 0 ? 1 : Math.min(FORWARD_MOST, ((1 + g * g) / (1 + g * g - 2 * g * c)) ** 1.5);
  const lit = Math.min(1, Math.max(0, (mu + AIR_ROUND + forward) / (0.35 + AIR_ROUND + forward)));
  const ink = air.sky[airBin(mu > 0.1 ? mu : 0.1)];
  const glow = Math.min(1, Math.exp(-AIR_FALL * h) * strengthOf(air.thick, ink) * lit * phase) * AIR_STEPS;
  // (Every step is dots of itself and of the next, the first one too: a band of whole ink was a ring drawn round a ball.)
  const step = Math.min(AIR_STEPS, Math.floor(glow + (bayer < 0.5 ? 0 : glow < 1 ? 0.5 : 1)));
  if (step <= 0) return 0;
  return mix(pixel(0, 0, 0), ink, step / AIR_STEPS);
}
