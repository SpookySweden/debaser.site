"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NUDGE = exports.SLIDER_PLACES = void 0;
exports.sliderAt = sliderAt;
exports.sliderValue = sliderValue;
exports.nudged = nudged;
/**
 * BODY EDITOR F2 (OMEGA-STRUCTURE's BODY-EDITOR.md, "THE SMALLEST FIX"; Luke: "when editing the mass of an object you loose
 * track of it and its mass doesnt seem to even really change"): the EDIT card's slider and `[ - ]` / `[ + ]` keys for a row.
 * MASS ran on a straight slider from 0.05 to 1,000 suns, so a sun of 1 sat a thousandth of the way along and the least move
 * was about 5 suns, while a key press was 0.05: nothing or a catastrophe. A log row (`Row.log`: MASS and SIZE) slides by its
 * logarithm and a key press moves it a tenth of itself. Numbers only, no sky code, so the page's card can use it.
 */
/** A log row's slider runs over this many places, end to end (a world's MASS from 0.05 to 5,000 Earths: about 1% a place). */
exports.SLIDER_PLACES = 1000;
/** ...and one `[ - ]` or `[ + ]` on it divides or multiplies by this. */
exports.NUDGE = 1.1;
/** Where a row's slider stands for `value` (a log row: its place, 0 to `SLIDER_PLACES`; any other: the value itself). */
function sliderAt(row, value = row.value) {
    if (row.log !== true)
        return value;
    const v = Math.min(row.max, Math.max(row.min, value));
    return Math.round((exports.SLIDER_PLACES * Math.log(v / row.min)) / Math.log(row.max / row.min));
}
/** The value a row's slider at `at` sets (`sliderAt`'s other way). */
function sliderValue(row, at) {
    if (row.log !== true)
        return at;
    const share = Math.min(1, Math.max(0, at / exports.SLIDER_PLACES));
    return Math.min(row.max, Math.max(row.min, row.min * (row.max / row.min) ** share));
}
/** A row moved one key press down (`by` -1) or up (1): a log row by a tenth of itself, any other by its step (rounded to it). */
function nudged(row, by) {
    if (row.log === true)
        return Math.min(row.max, Math.max(row.min, by > 0 ? row.value * exports.NUDGE : row.value / exports.NUDGE));
    const next = Math.min(row.max, Math.max(row.min, row.value + by * row.step));
    return Math.round(next / row.step) * row.step;
}
