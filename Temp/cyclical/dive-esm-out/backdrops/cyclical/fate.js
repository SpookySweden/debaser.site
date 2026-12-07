/** The stages in the order a dot lives them: a dot only ever moves forward through this list. */
export const STAGES = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];
/** Where each stage ends, as a share of `tau` since ignition (age units): young, burning and fading; spent is the rest. */
export const YOUNG_TO = 0.25;
export const BURNING_TO = 0.6;
export const FADING_TO = 1;
/** The burn time read for a `tau` that is NaN or not above 0 (a share of the cycle): out in an instant. */
export const TAU_LEAST = 1e-6;
/** How many years one whole cycle stands for, in the words (the real universe's 13.8 billion; a choice, change it here). */
export const YEARS_PER_CYCLE = 13.8e9;
/** The words never read more than this many years (keeps the label within WORDS_MOST characters for any `f`). */
const YEARS_MOST = 99.9e9;
/** The longest `words` is. */
export const WORDS_MOST = 32;
export const IGNITE_AT = 0;
export const TAU_AT = 1;
export const SWALLOW_AT = 2;
/** A fresh buffer to pass to `fateAt` again and again. */
export const newFate = () => Float64Array.of(Infinity, TAU_LEAST, Infinity);
/** A fresh `Place` for `stageInto`. */
export const newPlace = () => ({ stage: 'unlit', age: 0, years: 0 });
/**
 * Dot `i`'s fate from the columns, written into `out` (returned: nothing is allocated). The columns are read as they are,
 * Float32 rounding and all; junk is answered by `stageInto`, not here.
 */
export function fateAt(columns, i, out) {
    out[IGNITE_AT] = columns.ignite[i];
    out[TAU_AT] = columns.tau[i];
    out[SWALLOW_AT] = columns.swallow[i];
    return out;
}
/** The same fate as the plain object `stageOf` takes (allocates the object; for the odd one-off, not the hot path). */
export const fateOf = (buf) => ({ ignite: buf[IGNITE_AT], tau: buf[TAU_AT], swallow: buf[SWALLOW_AT] });
/**
 * Where the dot is in its life at `f`, written into `out` (returned): the stage, its age 0..1, and `years` (how long since it
 * ignited, in the words' years: 0 before; for a swallowed dot the years at the moment it was swallowed, 0 if it never lit).
 * Writes numbers into `out`'s fields (the check measures what that costs; it is not claimed free).
 */
export function stageInto(out, fate, f) {
    return placeOf(out, fate.ignite, fate.tau, fate.swallow, f);
}
/** `stageInto` for a fate in a buffer (what `fateAt` writes). */
export function stageIntoBuf(out, fate, f) {
    return placeOf(out, fate[IGNITE_AT], fate[TAU_AT], fate[SWALLOW_AT], f);
}
function placeOf(out, ignite0, tau0, swallow0, f) {
    const at = f !== f ? 0 : f;
    const ignite = ignite0 !== ignite0 || ignite0 === Infinity ? Infinity : ignite0;
    const swallow = swallow0 !== swallow0 ? Infinity : swallow0;
    const tau = tau0 > 0 ? tau0 : TAU_LEAST; // NaN > 0 is false: TAU_LEAST too
    // The moment the story stops: the swallowing, or never.
    const taken = swallow !== Infinity && at >= swallow;
    const end = taken ? swallow : at;
    const lit = ignite !== Infinity && end >= ignite;
    const gone = lit ? end - ignite : 0;
    const since = gone >= 0 ? gone : 0; // Infinity minus Infinity (both ends unbounded) is no time at all
    const share = since / tau;
    const age = lit ? (share < 1 ? share : 1) : 0; // Infinity / Infinity (an unending burn at the far end) reads as 1
    out.age = age;
    out.years = since * YEARS_PER_CYCLE;
    if (taken)
        out.stage = 'swallowed';
    else if (!lit)
        out.stage = 'unlit';
    else if (age < YOUNG_TO)
        out.stage = 'young';
    else if (age < BURNING_TO)
        out.stage = 'burning';
    else if (age < FADING_TO)
        out.stage = 'fading';
    else
        out.stage = 'spent';
    return out;
}
/** `2.1 BILLION YEARS`, `340.0 MILLION YEARS`, `12,000 YEARS`: the site's own style (as `sunsOf`). */
export function yearsOf(years) {
    const y = years !== years || years < 0 ? 0 : Math.min(YEARS_MOST, years);
    if (y >= 1e9)
        return `${(y / 1e9).toFixed(1)} BILLION YEARS`;
    if (y >= 1e6)
        return `${(y / 1e6).toFixed(1)} MILLION YEARS`;
    return `${(Math.round(y / 1000) * 1000).toLocaleString('en-US')} YEARS`;
}
/** The readout's label for a place: the stage word first, then how far in (`BURNING · 2.1 BILLION YEARS IN`). */
export function wordsOf(place) {
    const stage = place.stage.toUpperCase();
    if (place.stage === 'unlit' || place.stage === 'swallowed')
        return stage;
    return `${stage} · ${yearsOf(place.years)} IN`;
}
/** The whole answer for one fate at `f`: stage, age and the readout's words (allocates the answer; the hot path uses `stageInto`). */
export function stageOf(fate, f) {
    const place = stageInto(newPlace(), fate, f);
    return { stage: place.stage, age: place.age, words: wordsOf(place) };
}
