"use strict";
/**
 * The time scale (Luke, 2026-12-06, to the coordinator: "time should be similar to universe sandbox 2, if you think its
 * appropriate then adjsut it when zoomed, but make this clear in a scale on the screen that is subtle still"): time runs at
 * a stated rate, the rate may ease slower as the view comes in close, and a small dim line says what one real second is
 * worth now, `1 S = 28 MILLION YEARS`.
 *
 * PORTABLE (SPEC-starfield-3 D10 (b)): plain numbers, no background's own imports, so STARFIELDPLUS takes it as CYCLICAL
 * OMEGA does. A background gives its base rate (sim seconds a real second, from its own clock and speed) and an ease
 * (1 far out, smaller near a surface: TERRAIN's `terrain/time.ts` gives the curve by the height above the ground in radii;
 * until it lands, `NO_EASE`); the words are made here only.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_EASE = exports.YEAR_S = void 0;
exports.easedRate = easedRate;
exports.smallWords = smallWords;
exports.scaleWords = scaleWords;
/** Seconds in a year (the Julian year, 365.25 days). */
exports.YEAR_S = 31557600;
/** No easing: the base rate everywhere (the cosmos, and every view until TERRAIN's curve lands). */
const NO_EASE = () => 1;
exports.NO_EASE = NO_EASE;
/** The rate shown: the base rate (sim seconds a real second) times the ease, the ease held to 0 to 1. */
function easedRate(base, ease) {
    const e = Number.isFinite(ease) ? Math.min(1, Math.max(0, ease)) : 1;
    return base * e;
}
/** The units, largest first: seconds each, and the word for one and for many. */
const UNITS = [
    { s: 1e12 * exports.YEAR_S, one: 'TRILLION YEARS', many: 'TRILLION YEARS' },
    { s: 1e9 * exports.YEAR_S, one: 'BILLION YEARS', many: 'BILLION YEARS' },
    { s: 1e6 * exports.YEAR_S, one: 'MILLION YEARS', many: 'MILLION YEARS' },
    { s: 1e3 * exports.YEAR_S, one: 'THOUSAND YEARS', many: 'THOUSAND YEARS' },
    { s: exports.YEAR_S, one: 'YEAR', many: 'YEARS' },
    { s: 86400, one: 'DAY', many: 'DAYS' },
    { s: 3600, one: 'HOUR', many: 'HOURS' },
    { s: 60, one: 'MIN', many: 'MIN' },
    { s: 1, one: 'S', many: 'S' },
];
/** A number under 1 in figures, its first one that counts, to a millionth: `0.5`, `0.00002`; under that `< 0.000001`, never a nought that says there is none. */
function smallWords(n) {
    if (n <= 0)
        return '0';
    if (n < 1e-6 * (1 - 1e-9))
        return '< 0.000001';
    const places = Math.min(6, Math.ceil(-Math.log10(n) - 1e-9));
    return (Math.floor(n * 10 ** places + 1e-6) / 10 ** places).toFixed(places);
}
/** A count in a unit: one decimal under 10 (`2.8`, `1`), whole above (`28`, `640`). */
function amount(n) {
    if (n > 0 && n < 0.05)
        return smallWords(n);
    if (n < 9.95) {
        const one = n.toFixed(1);
        return one.endsWith('.0') ? one.slice(0, -2) : one;
    }
    return String(Math.round(n));
}
/**
 * What one real second is worth at `perSecond` sim seconds a real second: `1 S = 1 DAY`, `1 S = 28 MILLION YEARS`;
 * `TIME STOPPED` at 0; `BACKWARDS · ` before it when time runs back (or `backWord`).
 */
function scaleWords(perSecond, backWord = 'BACKWARDS') {
    if (!Number.isFinite(perSecond) || perSecond === 0)
        return 'TIME STOPPED';
    const back = perSecond < 0 ? `${backWord} · ` : '';
    const s = Math.abs(perSecond);
    // A second a second (SANDBOX's slowest rung) says so.
    if (Math.abs(s - 1) < 0.005)
        return `${back}REAL TIME`;
    const unit = UNITS.find((each) => s >= each.s * 0.995) ?? UNITS[UNITS.length - 1];
    const n = s / unit.s;
    const words = amount(n);
    return `${back}1 S = ${words} ${words === '1' ? unit.one : unit.many}`;
}
