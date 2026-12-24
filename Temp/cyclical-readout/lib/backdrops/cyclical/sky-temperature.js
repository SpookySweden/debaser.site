"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKY_NOW_K = void 0;
exports.skyKelvinAtYears = skyKelvinAtYears;
exports.skyKelvinAt = skyKelvinAt;
exports.kelvinFigure = kelvinFigure;
exports.skyLine = skyLine;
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
 * Younger than a second (the hot soup's clock, from a millionth of one) there are still more kinds of particle sharing the heat, so it is
 * less hot than equal ratios alone would say: T = T(1 s) (t/1 s)^-½ (g*(1 s)/g*)^¼, with g* from 10.75 at a second to 61.75 at a
 * millionth of one, eased between (E. Kolb and M. Turner, The Early Universe, 1990, ch. 3).
 *
 * After THE TURN this universe draws in (`widthAt`), and the light warms as space closes up again: T(age at the turn) times how much
 * narrower it has become. That is CYCLICAL OMEGA's own story, not a measurement of ours.
 */
const cosmology_1 = require("./cosmology");
const time_scale_1 = require("../shared/time-scale");
exports.SKY_NOW_K = 2.7255;
const H0 = 67.66 / 3.0857e19; // per second
const OMEGA_R = 9.18e-5;
const OMEGA_M = 0.3111;
const OMEGA_L = 1 - OMEGA_M - OMEGA_R;
/** The youngest age anything is claimed of (the clock's own first): under it, `OVER` what it is then. */
const FIRST_S = 1e-6;
/** (10.75 / 61.75)^¼ at a millionth of a second, as a power of the age. */
const EARLY = Math.log((10.75 / 61.75) ** 0.25) / Math.log(FIRST_S);
const STEPS = 4000;
const LOG_FROM = Math.log(1e-12);
const LOG_TO = Math.log(1e3);
const STEP = (LOG_TO - LOG_FROM) / STEPS;
let table = null;
/** ln t (seconds) at STEPS + 1 sizes of space, equal in ln a (Simpson's rule, from the radiation age's own answer at the start). */
function ages() {
    if (table !== null)
        return table;
    const made = new Float64Array(STEPS + 1);
    const rate = (a) => (a * a) / Math.sqrt(OMEGA_R + OMEGA_M * a + OMEGA_L * a ** 4) / H0; // dt / d(ln a)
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
function sizeAt(seconds) {
    const made = ages();
    const want = Math.log(seconds);
    let lo = 0;
    let hi = STEPS;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (made[mid] <= want)
            lo = mid;
        else
            hi = mid;
    }
    return Math.exp(LOG_FROM + STEP * (lo + (want - made[lo]) / (made[hi] - made[lo])));
}
const fromOneSecond = (seconds) => (exports.SKY_NOW_K / sizeAt(seconds)) * Math.min(1, 0.75 * seconds ** 0.0625);
/** The sky's temperature in kelvin at an age in years (at a millionth of a second's, for any younger). */
function skyKelvinAtYears(years) {
    const seconds = Math.max(FIRST_S, years * time_scale_1.YEAR_S);
    return seconds >= 1 ? fromOneSecond(seconds) : fromOneSecond(1) * seconds ** (EARLY - 0.5);
}
/** ...at share `f` of the cycle: by the corner's own age up to THE TURN, and from it warmed by how much the universe has drawn in. */
function skyKelvinAt(f) {
    if (f <= cosmology_1.WIDTH.turn)
        return skyKelvinAtYears((0, cosmology_1.yearsAt)(f));
    return (skyKelvinAtYears((0, cosmology_1.yearsAt)(cosmology_1.WIDTH.turn)) * (0, cosmology_1.widthAt)(cosmology_1.WIDTH.turn)) / (0, cosmology_1.widthAt)(f);
}
/** Two figures: `6.1 TRILLION`, `10 BILLION`, `2.4 MILLION`, `73,000`, `84`, `2.7`, `0.75`. */
function kelvinFigure(k) {
    const two = (n) => Number(n.toPrecision(2));
    if (k >= 9.95e11)
        return `${two(k / 1e12)} TRILLION`;
    if (k >= 9.95e8)
        return `${two(k / 1e9)} BILLION`;
    if (k >= 9.95e5)
        return `${two(k / 1e6)} MILLION`;
    if (k >= 99.5)
        return two(k).toLocaleString('en-US');
    return k.toPrecision(2);
}
/** The corner's line: `SKY 2.7 K`; `SKY —` where the corner gives no age (`measuresAt`). */
function skyLine(f) {
    if (!(0, cosmology_1.measuresAt)(f).age)
        return `SKY ${cosmology_1.NO_MEASURE}`;
    // (A hair under, so that the clock's own millionth of a second is not said as `OVER`.)
    const under = f <= cosmology_1.WIDTH.turn && (0, cosmology_1.yearsAt)(f) * time_scale_1.YEAR_S < FIRST_S * 0.999;
    return `SKY ${under ? 'OVER ' : ''}${kelvinFigure(skyKelvinAt(f))} K`;
}
