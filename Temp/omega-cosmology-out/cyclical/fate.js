"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fateOf = exports.newPlace = exports.newFate = exports.SWALLOW_AT = exports.TAU_AT = exports.IGNITE_AT = exports.WORDS_MOST = exports.YEARS_PER_CYCLE = exports.TAU_LEAST = exports.ageOf = exports.burnAt = exports.leftAt = exports.gasAt = exports.GLOW = exports.FADING_TO = exports.BURNING_TO = exports.YOUNG_TO = exports.STAGES = void 0;
exports.fateAt = fateAt;
exports.stageInto = stageInto;
exports.stageIntoBuf = stageIntoBuf;
exports.yearsOf = yearsOf;
exports.stageWord = stageWord;
exports.wordsOf = wordsOf;
exports.stageOf = stageOf;
/** The stages in the order a dot lives them: a dot only ever moves forward through this list. */
exports.STAGES = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];
/** The age at which each stage ends: young, burning and fading; spent is the rest. */
exports.YOUNG_TO = 0.25;
exports.BURNING_TO = 0.6;
exports.FADING_TO = 1;
/**
 * THE LONG RED GLOW (Luke, 2026-12-22: "A long red glow"; and the same day: things "should be emergent"). What a galaxy has left is
 * worked out from what it is made of, in burn times (`tau`) since its first light:
 *   GAS turns into stars, a share of what is left of it at a time (`gasLong`), so births are thick at first and thin out by themselves;
 *   STARS are born in one mix always: big `blue` ones that burn out almost at once, ones like the sun, and small red ones that outlast
 *   the cycle (`part` of each birth, and how `long` they burn).
 * So a galaxy is blue while it has gas, gold when the gas is gone and the blue ones with it, then red: nothing paints its age, and none
 * goes dark by itself (a hole takes it first). Until then it was one fall, `exp(-x)`: most were ash before the universe turned.
 * One curve, read by the web's colour, the meters and the life inside (`ageOf`), so a galaxy has one age at every zoom.
 */
exports.GLOW = {
    gasLong: 0.8,
    stars: [
        { name: 'blue', part: 0.52, long: 0.1 },
        { name: 'sunlike', part: 0.28, long: 1.6 },
        { name: 'red', part: 0.2, long: 30 },
    ],
    /** What is left when the glow is all red (age 1). */
    redAt: 0.22,
};
/** The gas not yet turned into stars after `x` burn times, 1 at first light. */
const gasAt = (x) => (x > 0 ? Math.exp(-x / exports.GLOW.gasLong) : 1);
exports.gasAt = gasAt;
/** Of all that turned into stars, what stars that burn for `long` still have to burn (every birth so far, each as burnt as it is old). */
const unburnt = (x, long) => (long * (Math.exp(-x / long) - Math.exp(-x / exports.GLOW.gasLong))) / (long - exports.GLOW.gasLong);
/** The curve (gas and unburnt stars) and how fast it burns, worked out once: `GLOW_STEPS` a burn time, to `GLOW_MOST` of them. */
const GLOW_STEPS = 32;
const GLOW_MOST = 32;
const LEFT = new Float64Array(GLOW_STEPS * GLOW_MOST + 2);
const BURN = new Float64Array(GLOW_STEPS * GLOW_MOST + 2);
for (let k = 0; k < LEFT.length; k += 1) {
    const x = k / GLOW_STEPS;
    LEFT[k] = (0, exports.gasAt)(x);
    for (const sort of exports.GLOW.stars) {
        const still = sort.part * unburnt(x, sort.long);
        LEFT[k] += still;
        BURN[k] += still / sort.long;
    }
}
function onCurve(curve, x) {
    if (!(x > 0))
        return curve[0];
    const at = x >= GLOW_MOST ? GLOW_STEPS * GLOW_MOST : x * GLOW_STEPS;
    const k = at | 0;
    return curve[k] + (curve[k + 1] - curve[k]) * (at - k);
}
/** What is left (1 at first light) after `x` burn times, and how fast it burns then (a burn time's share). */
const leftAt = (x) => onCurve(LEFT, x);
exports.leftAt = leftAt;
const burnAt = (x) => onCurve(BURN, x);
exports.burnAt = burnAt;
/** The age (0 young, 1 the red glow) after `x` burn times: how far it has gone from whole to `GLOW.redAt`. */
const ageOf = (x) => Math.min(1, Math.max(0, (1 - (0, exports.leftAt)(x)) / (1 - exports.GLOW.redAt)));
exports.ageOf = ageOf;
/** The burn time read for a `tau` that is NaN or not above 0 (a share of the cycle): out in an instant. */
exports.TAU_LEAST = 1e-6;
/** How many years one whole cycle stands for: the one number, read by the words, the life inside a galaxy and the time-scale line
 * (the slow clock runs at it from dawn: `cosmology.ts` `rateAt`). A choice: long enough for suns to burn out and holes to swallow the rest (not 13.8 billion,
 * the age of the universe now: that is part way through a cycle). */
exports.YEARS_PER_CYCLE = 100e9;
/** The words never read more than this many years (keeps the label within WORDS_MOST characters for any `f`). */
const YEARS_MOST = 99.9e9;
/** The longest `words` is. */
exports.WORDS_MOST = 33;
exports.IGNITE_AT = 0;
exports.TAU_AT = 1;
exports.SWALLOW_AT = 2;
/** A fresh buffer to pass to `fateAt` again and again. */
const newFate = () => Float64Array.of(Infinity, exports.TAU_LEAST, Infinity);
exports.newFate = newFate;
/** A fresh `Place` for `stageInto`. */
const newPlace = () => ({ stage: 'unlit', age: 0, years: 0 });
exports.newPlace = newPlace;
/**
 * Dot `i`'s fate from the columns, written into `out` (returned: nothing is allocated). The columns are read as they are,
 * Float32 rounding and all; junk is answered by `stageInto`, not here.
 */
function fateAt(columns, i, out) {
    out[exports.IGNITE_AT] = columns.ignite[i];
    out[exports.TAU_AT] = columns.tau[i];
    out[exports.SWALLOW_AT] = columns.swallow[i];
    return out;
}
/** The same fate as the plain object `stageOf` takes (allocates the object; for the odd one-off, not the hot path). */
const fateOf = (buf) => ({ ignite: buf[exports.IGNITE_AT], tau: buf[exports.TAU_AT], swallow: buf[exports.SWALLOW_AT] });
exports.fateOf = fateOf;
/**
 * Where the dot is in its life at `f`, written into `out` (returned): the stage, its age 0..1, and `years` (how long since it
 * ignited, in the words' years: 0 before; for a swallowed dot the years at the moment it was swallowed, 0 if it never lit).
 * Writes numbers into `out`'s fields (the check measures what that costs; it is not claimed free).
 */
function stageInto(out, fate, f) {
    return placeOf(out, fate.ignite, fate.tau, fate.swallow, f);
}
/** `stageInto` for a fate in a buffer (what `fateAt` writes). */
function stageIntoBuf(out, fate, f) {
    return placeOf(out, fate[exports.IGNITE_AT], fate[exports.TAU_AT], fate[exports.SWALLOW_AT], f);
}
function placeOf(out, ignite0, tau0, swallow0, f) {
    const at = f !== f ? 0 : f;
    const ignite = ignite0 !== ignite0 || ignite0 === Infinity ? Infinity : ignite0;
    const swallow = swallow0 !== swallow0 ? Infinity : swallow0;
    const tau = tau0 > 0 ? tau0 : exports.TAU_LEAST; // NaN > 0 is false: TAU_LEAST too
    // The moment the story stops: the swallowing, or never.
    const taken = swallow !== Infinity && at >= swallow;
    const end = taken ? swallow : at;
    const lit = ignite !== Infinity && end >= ignite;
    const gone = lit ? end - ignite : 0;
    const since = gone >= 0 ? gone : 0; // Infinity minus Infinity (both ends unbounded) is no time at all
    const share = since / tau;
    const age = lit ? (share === share ? (0, exports.ageOf)(share) : 1) : 0; // Infinity / Infinity (an unending burn at the far end) reads as 1
    out.age = age;
    out.years = since * exports.YEARS_PER_CYCLE;
    if (taken)
        out.stage = 'swallowed';
    else if (!lit)
        out.stage = 'unlit';
    else if (age < exports.YOUNG_TO)
        out.stage = 'young';
    else if (age < exports.BURNING_TO)
        out.stage = 'burning';
    else if (age < exports.FADING_TO)
        out.stage = 'fading';
    else
        out.stage = 'spent';
    return out;
}
/** `2.1 BILLION YEARS`, `340 MILLION YEARS`, `12,000 YEARS`: one decimal, and from 10 up a whole number says no `.0` (as `cosmology.ts`'s `tenths`, which reads this file). */
function yearsOf(years) {
    const y = years !== years || years < 0 ? 0 : Math.min(YEARS_MOST, years);
    const tenths = (n) => n.toFixed(1).replace(/^(\d\d+)\.0$/, '$1');
    if (y >= 999.95e6)
        return `${tenths(y / 1e9)} BILLION YEARS`;
    if (y >= 1e6)
        return `${tenths(y / 1e6)} MILLION YEARS`;
    return `${(Math.round(y / 1000) * 1000).toLocaleString('en-US')} YEARS`;
}
/** The word for a stage, everywhere it is said: the label under the pointer (`sim.ts`) and the corner's (`wordsOf`). */
function stageWord(stage) {
    return stage === 'spent' ? 'RED GLOW' : stage.toUpperCase();
}
/** The readout's label for a place: the stage word first, then how far in (`BURNING · 2.1 BILLION YEARS IN`). */
function wordsOf(place) {
    const stage = stageWord(place.stage);
    if (place.stage === 'unlit' || place.stage === 'swallowed')
        return stage;
    return `${stage} · ${yearsOf(place.years)} IN`;
}
/** The whole answer for one fate at `f`: stage, age and the readout's words (allocates the answer; the hot path uses `stageInto`). */
function stageOf(fate, f) {
    const place = stageInto((0, exports.newPlace)(), fate, f);
    return { stage: place.stage, age: place.age, words: wordsOf(place) };
}
