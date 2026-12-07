/**
 * PORTABLE: RECIPE. A galaxy's recipe from its dot (CYCLICAL OMEGA push 2b, SPEC-starfield-3 R1/R3): which galaxy the dive
 * into a dot of the cosmos opens. Pure: no DOM, no engine imports, no Math.random, inputs never mutated; the same dot and
 * cycle give the same recipe on every machine.
 *
 * A dot is { i, mass, cycle, phase }:
 *   i      its number in the cosmos; with `cycle` it alone decides the seed (a new cycle is a new galaxy);
 *   mass   in the cosmos's own units (black-hole masses run about 0.3 to 40, `sunsOf`): the heavier the dot, the more systems
 *          (and holes) its galaxy has. Taken on a log scale between MASS_LO and MASS_HI, clamped; NaN counts as MASS_LO
 *          (the smallest galaxy), +Infinity as MASS_HI;
 *   cycle  which cycle of the realm it is in (a whole number; anything else is cut to one);
 *   phase  how far through the cycle, 0 (young) to 1 (spent), clamped; NaN counts as 0.
 *
 * The recipe is { seed, systems, holes, age }, for STARFIELDPLUS's `StarWorld` (made by the wiring): `systems` at most
 * MOST_SYSTEMS (320, as `starfieldplus/universe.ts`), `holes` 0 to MOST_HOLES_HERE (24), `age` 0 to 1 for `ageStars`.
 *
 * opts (all optional; the defaults are the behaviour above):
 *   fewest  the least systems of the smallest galaxy (default 24);
 *   most    the most systems of the heaviest (default 320; never more than 320);
 *   salt    a whole number mixed into the seed, to get another set of galaxies (default 0).
 */

export type Dot = { i: number; mass: number; cycle: number; phase: number };
export type Recipe = { seed: number; systems: number; holes: number; age: number };
export type RecipeOpts = { fewest?: number; most?: number; salt?: number };

/** STARFIELDPLUS's cap on systems (`MOST_SYSTEMS` in starfieldplus/universe.ts: 320), kept here so this file imports nothing. */
export const SYSTEMS_CAP = 320;
export const FEWEST_SYSTEMS = 24;
export const MOST_HOLES_HERE = 24;
export const MASS_LO = 0.3;
export const MASS_HI = 40;

const TWO32 = 4294967296;

/** A number cut to a 32-bit whole number (NaN and infinities: 0). */
const low = (x: number): number => (Number.isFinite(x) ? Math.trunc(x) >>> 0 : 0);
/** The part of a number above 32 bits, so two big numbers that agree below 2^32 still differ. */
const high = (x: number): number => (Number.isFinite(x) ? Math.floor(Math.trunc(x) / TWO32) >>> 0 : 0);

/** A murmur-style finishing mix of a 32-bit state. */
function fmix(h: number): number {
  let x = h >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

/** Mixes one more 32-bit word into a state. */
const mix = (h: number, w: number): number => fmix((Math.imul(h ^ w, 0x9e3779b1) + 0x7f4a7c15) >>> 0);

/** 0 or more, less than 1, from a state and a stream number. */
const unit = (seed: number, stream: number): number => mix(seed, stream) / TWO32;

const clamp01 = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);

export function galaxyRecipe(dot: Readonly<Dot>, opts: Readonly<RecipeOpts> = {}): Recipe {
  // Bijective in the low 32 bits of i (for the rest fixed) and in the low 32 bits of cycle, so a run of dots in one cycle never
  // shares a seed, and neither does one dot over a run of cycles.
  const rest = mix(mix(mix(0x2545f491, high(dot.i)), high(dot.cycle)), low(opts.salt ?? 0));
  const seed = fmix((low(dot.i) + mix(rest, low(dot.cycle))) >>> 0);

  const most = Math.min(SYSTEMS_CAP, Math.max(1, Math.round(Number.isFinite(opts.most) ? (opts.most as number) : SYSTEMS_CAP)));
  const fewest = Math.min(most, Math.max(1, Math.round(Number.isFinite(opts.fewest) ? (opts.fewest as number) : FEWEST_SYSTEMS)));

  // Mass on a log scale, 0 (MASS_LO) to 1 (MASS_HI); NaN and anything not above the low end are the smallest.
  const m = dot.mass;
  const t = m > MASS_LO ? clamp01(Math.log(m / MASS_LO) / Math.log(MASS_HI / MASS_LO)) : 0;

  // Systems: from fewest to most with mass, a tenth of the span either way from the dot's own draw (so two dots of one mass differ).
  const span = most - fewest;
  const systems = Math.min(most, Math.max(fewest, Math.round(fewest + span * clamp01(t + (unit(seed, 1) - 0.5) * 0.1))));

  // Holes: more in a heavier galaxy, 0 to 24.
  const holes = Math.min(MOST_HOLES_HERE, Math.max(0, Math.round(MOST_HOLES_HERE * clamp01(0.1 + 0.8 * t + (unit(seed, 2) - 0.5) * 0.2))));

  // Age: the phase through the cycle, a tenth of jitter, so phase 0 is young (under 0.1) and phase 1 spent (over 0.9).
  const p = dot.phase > 0 ? clamp01(dot.phase) : 0;
  const age = clamp01(p * 0.9 + 0.05 + (unit(seed, 3) - 0.5) * 0.1);

  return { seed, systems, holes, age };
}
