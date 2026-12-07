/**
 * CYCLICAL OMEGA's time rate across the dive hand-over (SPEC-starfield-3 D7, push 3).
 *
 * PORTABLE: RATE. Pure numbers in, numbers out; imports only the shared time scale. Nothing is mutated.
 *
 * Rates are sim seconds per real second. The cosmos engine and the galaxy engine each have their own; the one the small dim
 * line shows (`1 S = 28 MILLION YEARS`) slides from one to the other through the hand-over. The two differ by many orders of
 * magnitude, so the slide is geometric (linear in the logarithm): every step of the fade multiplies the shown rate by the same
 * factor, so the line never jumps and never seems to stall at one end.
 *
 * Stated answers:
 *  - Each engine's own rate is its given rate, never 0 (D7: never frozen), in view or not. A rate that is not a finite number
 *    above 0 (NaN, 0, negative, infinite) is taken as FALLBACK_RATE (1 S = 1 S), never 0 and never NaN.
 *  - `fade` is held to 0..1; NaN counts as 0. An unknown rung counts as 'cosmos'.
 *  - 'in' at fade f and 'out' at fade 1 - f give the same rates; fade 0 of 'in' is the cosmos end, fade 1 of 'in' the galaxy end.
 *  - The shown rate is always between the two rates and monotone in fade (toward the galaxy on 'in', back on 'out').
 *  - In one step of fade `d` the shown rate moves by at most (larger / smaller) ^ d (see `stepFactor`).
 */
import { scaleWords } from '../shared/time-scale';

export type Rung = 'cosmos' | 'in' | 'galaxy' | 'out';

export interface RateAt {
  rung: Rung;
  /** How far through the hand-over 'in' or 'out' is, 0..1. Ignored at 'cosmos' and 'galaxy'. */
  fade: number;
  cosmosRate: number;
  galaxyRate: number;
}

export interface Rates {
  /** The cosmos engine's own rate. */
  cosmos: number;
  /** The galaxy engine's own rate. */
  galaxy: number;
  /** The rate the scale line shows. */
  shown: number;
}

/** What a rate that is not a finite number above 0 becomes: 1 sim second a real second. */
export const FALLBACK_RATE = 1;

function sane(rate: number): number {
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : FALLBACK_RATE;
}

/** How far toward the galaxy the view is, 0 (all cosmos) to 1 (all galaxy). */
function towardGalaxy(rung: Rung, fade: number): number {
  if (rung === 'galaxy') return 1;
  if (rung !== 'in' && rung !== 'out') return 0;
  const f = typeof fade === 'number' && !Number.isNaN(fade) ? Math.min(1, Math.max(0, fade)) : 0;
  return rung === 'in' ? f : 1 - f;
}

/** The rates across the hand-over: each engine's own, and the shown one blended geometrically between them. */
export function rateAcross(at: RateAt): Rates {
  const cosmos = sane(at?.cosmosRate);
  const galaxy = sane(at?.galaxyRate);
  const t = towardGalaxy(at?.rung, at?.fade);
  let shown: number;
  if (t <= 0) shown = cosmos;
  else if (t >= 1) shown = galaxy;
  else {
    const lc = Math.log(cosmos);
    shown = Math.exp(lc + t * (Math.log(galaxy) - lc));
    // Rounding must never carry it outside the two rates.
    shown = Math.min(Math.max(cosmos, galaxy), Math.max(Math.min(cosmos, galaxy), shown));
  }
  return { cosmos, galaxy, shown };
}

/** The most the shown rate can move (as a factor, 1 or more) when fade moves by `d`: (larger / smaller) ^ d. */
export function stepFactor(cosmosRate: number, galaxyRate: number, d: number): number {
  const c = sane(cosmosRate);
  const g = sane(galaxyRate);
  return Math.exp(Math.abs(Math.log(g) - Math.log(c)) * Math.min(1, Math.abs(Number.isFinite(d) ? d : 0)));
}

/** The words for the shown rate: the shared time scale's, as they are (`1 S = 28 MILLION YEARS`). */
export function wordsFor(shown: number): string {
  return scaleWords(shown);
}
