/**
 * THE TEMPERATURE OF THE SKY (the corner's `SKY 2.7 K`), worked out from the age the corner already shows. Pure: no clock, nothing kept
 * but one table.
 *
 * ONE FORMULA: T = 2.7255 K / a(t), the light left over from the start cooling as space stretches, where a(t) is how big space is
 * against now at age t, from the Friedmann equation of a flat universe, t(a) = (1/H0) ∫ a da / √(Ωr + Ωm a + ΩΛ a⁴).
 * Source: D. J. Fixsen 2009, ApJ 707, 916 (the 2.7255 K); Planck Collaboration 2018 results VI, A&A 641, A6 (H0 = 67.66 km/s/Mpc,
 * Ωm = 0.3111, Ωr from its photons and neutrinos); S. Weinberg, Cosmology (2008), ch. 3, for the one correction: before the electrons
 * and positrons annihilate (the first seconds) their heat is not yet in the light, which is (4/11)^⅓ to a plain 0.75 of what the
 * formula gives at one second (10 billion K), eased to 1 over the next minutes.
 *
 * After THE TURN this universe draws in (`widthAt`), and the light warms as space closes up again: T(age at the turn) times how much
 * narrower it has become. That is CYCLICAL OMEGA's own story, not a measurement of ours.
 */
import { measuresAt, NO_MEASURE, WIDTH, widthAt, yearsAt } from './cosmology';
import { YEAR_S } from '../shared/time-scale';

export const SKY_NOW_K = 2.7255;
const H0 = 67.66 / 3.0857e19; // per second
const OMEGA_R = 9.18e-5;
const OMEGA_M = 0.3111;
const OMEGA_L = 1 - OMEGA_M - OMEGA_R;
/** Under this age the formula has no floor to stand on: said as `OVER` what it is at one second. */
const FIRST_S = 1;

const STEPS = 4000;
const LOG_FROM = Math.log(1e-12);
const LOG_TO = Math.log(1e3);
const STEP = (LOG_TO - LOG_FROM) / STEPS;
let table: Float64Array | null = null;

/** ln t (seconds) at STEPS + 1 sizes of space, equal in ln a (Simpson's rule, from the radiation age's own answer at the start). */
function ages(): Float64Array {
  if (table !== null) return table;
  const made = new Float64Array(STEPS + 1);
  const rate = (a: number): number => (a * a) / Math.sqrt(OMEGA_R + OMEGA_M * a + OMEGA_L * a ** 4) / H0; // dt / d(ln a)
  const first = Math.exp(LOG_FROM);
  let t = (first * first) / (2 * H0 * Math.sqrt(OMEGA_R));
  made[0] = Math.log(t);
  for (let i = 1; i <= STEPS; i += 1) {
    const from = LOG_FROM + (i - 1) * STEP;
    t += (STEP / 6) * (rate(Math.exp(from)) + 4 * rate(Math.exp(from + STEP / 2)) + rate(Math.exp(from + STEP)));
    made[i] = Math.log(t);
  }
  table = made;
  return made;
}

/** How big space is against now at `seconds` of age (the table read backwards). */
function sizeAt(seconds: number): number {
  const made = ages();
  const want = Math.log(seconds);
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (made[mid] <= want) lo = mid;
    else hi = mid;
  }
  return Math.exp(LOG_FROM + STEP * (lo + (want - made[lo]) / (made[hi] - made[lo])));
}

/** The sky's temperature in kelvin at an age in years (at one second's, for any younger). */
export function skyKelvinAtYears(years: number): number {
  const seconds = Math.max(FIRST_S, years * YEAR_S);
  return (SKY_NOW_K / sizeAt(seconds)) * Math.min(1, 0.75 * seconds ** 0.0625);
}

/** ...at share `f` of the cycle: by the corner's own age up to THE TURN, and from it warmed by how much the universe has drawn in. */
export function skyKelvinAt(f: number): number {
  if (f <= WIDTH.turn) return skyKelvinAtYears(yearsAt(f));
  return (skyKelvinAtYears(yearsAt(WIDTH.turn)) * widthAt(WIDTH.turn)) / widthAt(f);
}

/** Two figures: `10 BILLION`, `2.4 MILLION`, `73,000`, `84`, `2.7`, `0.75`. */
export function kelvinFigure(k: number): string {
  const two = (n: number): number => Number(n.toPrecision(2));
  if (k >= 9.95e8) return `${two(k / 1e9)} BILLION`;
  if (k >= 9.95e5) return `${two(k / 1e6)} MILLION`;
  if (k >= 99.5) return two(k).toLocaleString('en-US');
  return k.toPrecision(2);
}

/** The corner's line: `SKY 2.7 K`; `SKY —` where the corner gives no age (`measuresAt`). */
export function skyLine(f: number): string {
  if (!measuresAt(f).age) return `SKY ${NO_MEASURE}`;
  const under = f <= WIDTH.turn && yearsAt(f) * YEAR_S < FIRST_S;
  return `SKY ${under ? 'OVER ' : ''}${kelvinFigure(skyKelvinAt(f))} K`;
}
