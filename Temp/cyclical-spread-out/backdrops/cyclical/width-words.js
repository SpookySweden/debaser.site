"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WIDTH = exports.distanceShare = exports.WIDEST_HALF = exports.POINT_B_LY = void 0;
exports.widthWord = widthWord;
exports.widthLy = widthLy;
exports.trueShare = trueShare;
exports.widthFigure = widthFigure;
exports.widthLine = widthLine;
exports.viewWidthLine = viewWidthLine;
const cycle_1 = require("./cycle");
const cosmology_1 = require("./cosmology");
Object.defineProperty(exports, "WIDTH", { enumerable: true, get: function () { return cosmology_1.WIDTH; } });
/**
 * GL6 words: the universe's true width, said in the corner readout's style (GALAXY-LIFE section 6.2, OUT AND BACK). Pure: no
 * clock, no random, nothing kept, nothing drawn; reads `widthAt` (1 at POINT B) and says it in light-years.
 *
 * The phases of the width, by share `f` of the cycle:
 *   0 to SPREAD_TO (0.08)        THE SPREAD       the new universe races out from a light-year to 1/16 of its size with the flight
 *                                                 out (to f 0.004), then grows to its POINT B size
 *   to WIDEST's near end (0.58)  SPREADING OUT    still widening, up to THE TURN
 *   0.58 to 0.62 (0.6 +- 0.02)   AT ITS WIDEST    within 0.02 of THE TURN, both ends in
 *   after 0.62 to STILL_FROM     DRAWING IN       coming back to its POINT B size
 *   STILL_FROM to RESCALE_FROM   POINT B          held
 *   RESCALE_FROM to 1            THE SHRINK       the zoom into the next cycle
 * The words change at those f's and nowhere else.
 *
 * Size: `POINT_B_LY` is the width AT POINT B, 31 billion light-years (the thinker's number, COSMOLOGY / GALAXY-LIFE 6.2);
 * widest it is `WIDTH.widest` times that, 93 billion. NOTE: `sim.ts`'s `UNIVERSE_LY` (93e9) is the box's size, the widest
 * the universe gets; the two are different numbers and this file keeps its own.
 */
exports.POINT_B_LY = 31e9;
/** Within this of THE TURN the universe is "AT ITS WIDEST" (Luke's spec: +-0.02 of 0.6). */
exports.WIDEST_HALF = 0.02;
const WIDEST_FROM = 0.58;
const WIDEST_TO = 0.62;
const clamp01 = (f) => (Number.isFinite(f) ? Math.min(1, Math.max(0, f)) : 0);
/** The width's phase in words at share `f` of the cycle. */
function widthWord(f) {
    const g = clamp01(f);
    if (g < cycle_1.SPREAD_TO)
        return 'THE SPREAD';
    if (g < WIDEST_FROM)
        return 'SPREADING OUT';
    if (g <= WIDEST_TO)
        return 'AT ITS WIDEST';
    if (g < cycle_1.STILL_FROM)
        return 'DRAWING IN';
    if (g < cycle_1.RESCALE_FROM)
        return 'POINT B';
    return 'THE SHRINK';
}
/**
 * The universe's width in light-years at share `f` (never NaN: a share that is not a number reads as 0). Through the flight out
 * it races from one light-year, by equal ratios, to where `widthAt` has it as the flight ends: the figure only (`widthAt` itself,
 * which the mergers read, is as it was). The light-year is only there to make the race readable: no claim.
 */
function widthLy(f) {
    const g = clamp01(f);
    return g < cosmology_1.FLIGHT_TO ? (exports.POINT_B_LY * (0, cosmology_1.widthAt)(cosmology_1.FLIGHT_TO)) ** (g / cosmology_1.FLIGHT_TO) : exports.POINT_B_LY * (0, cosmology_1.widthAt)(g);
}
/**
 * What the sky's cosmos distances (`view-ly`, `home-ly`) are multiplied by to be measured as WIDTH is: they come on a box that is
 * always as wide as at THE TURN, with the galaxies' drawn spread (`spreadAt`) left out of the view and put into the distance; the
 * box's true width is `widthLy`. So the whole universe on the screen reads the same as WIDTH.
 */
function trueShare(f) {
    const g = clamp01(f);
    return widthLy(g) / (exports.POINT_B_LY * cosmology_1.WIDTH.widest * (0, cosmology_1.spreadAt)(g));
}
/**
 * What a distance between galaxies is multiplied by to be measured at the moment, as WIDTH is: it comes on the box at the universe's
 * widest (`near-galaxy-ly`, the hover's), and everything in the box is as much nearer as the box is smaller.
 */
const distanceShare = (f) => widthLy(f) / (exports.POINT_B_LY * cosmology_1.WIDTH.widest);
exports.distanceShare = distanceShare;
/** `61 BILLION`, `4.0 MILLION`, `26,000`: whole from 10 up, one decimal under; two figures under a million (as `readout.ts`'s `lyWords`). */
function widthFigure(ly) {
    const one = (n) => (n >= 9.95 ? String(Math.round(n)) : n.toFixed(1));
    if (ly >= 1e9)
        return `${one(ly / 1e9)} BILLION`;
    if (ly >= 999500)
        return `${one(ly / 1e6)} MILLION`;
    const step = ly < 1000 ? 1 : 10 ** (Math.floor(Math.log10(ly)) - 1);
    return (Math.round(ly / step) * step).toLocaleString('en-US');
}
/** The corner line with no view to say (`viewWidthLine`): `WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT`; `WIDTH —` where there is nothing to measure against (`measuresAt`). */
function widthLine(f) {
    if (!(0, cosmology_1.measuresAt)(clamp01(f)).size)
        return `WIDTH ${cosmology_1.NO_MEASURE}`;
    const figure = widthFigure(widthLy(f));
    return `WIDTH ${figure} LIGHT-YEAR${figure === '1' ? '' : 'S'} · ${widthWord(f)}`;
}
/**
 * The corner's one line for how much of the universe is in view (`viewLy`: the `view-ly` reading), so no two widths stand on the
 * screen unexplained: `IN VIEW 31 OF 93 BILLION LIGHT-YEARS · AT ITS WIDEST`, `IN VIEW 640 MILLION OF 93 BILLION LIGHT-YEARS · ...`,
 * and `ALL 31 BILLION LIGHT-YEARS IN VIEW · POINT B`. Never more in view than there is.
 */
const ALL_FROM = 0.985;
function viewWidthLine(f, viewLy) {
    if (!(0, cosmology_1.measuresAt)(clamp01(f)).size)
        return widthLine(f);
    const all = widthFigure(widthLy(f));
    const seen = Math.min(widthLy(f), viewLy * trueShare(f));
    // (WHOLE's box is a cell out at most.)
    const view = seen >= ALL_FROM * widthLy(f) ? all : widthFigure(seen);
    const units = `LIGHT-YEAR${all === '1' ? '' : 'S'}`;
    if (view === all)
        return `ALL ${all} ${units} IN VIEW · ${widthWord(f)}`;
    const [figure, unit] = view.split(' ');
    return `IN VIEW ${unit === all.split(' ')[1] ? figure : view} OF ${all} ${units} · ${widthWord(f)}`;
}
