"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blackAt = exports.discAcross = exports.dustShown = exports.forgetBand = exports.risenAt = exports.ENDS = exports.JOINED = exports.GOING = exports.BAND = void 0;
exports.bandAt = bandAt;
exports.goingOf = goingOf;
exports.strokeOf = strokeOf;
exports.goesOf = goesOf;
exports.leftAt = leftAt;
exports.holeThere = holeThere;
const cycle_1 = require("./cycle");
const cosmology_1 = require("./cosmology");
const drawing_in_1 = require("./drawing-in");
const places_1 = require("./places");
const rails_1 = require("./rails");
/**
 * THE DRAWING IN, how its edge looks (docs/lanes/drawing-in-fates/BRIEF.md, 2; the law: `drawing-in.ts`). The dark has no drawn rim: no ring,
 * no glow, no line. What the edge is coming for goes before it: a galaxy dims, cools a little, turns along the coast and is drawn out,
 * and for a moment past its date is a dotted stroke; the dust thins away. A hole the edge has reached goes with its ring, the heaviest last
 * of all, and from POINT B nothing is left to see (`blackAt`; Luke, 2026-12-23: the holes stay gone). The crunch's own lights come up out of
 * that black (`ENDS.rise`), and from there on every hole of the cycle is there as it always was: the crunch and the opening are the same.
 *
 * Pure: no clock, no random, nothing drawn. Everything here is nothing at all in a cycle that is not drawn in.
 */
/** Shares of the cycle: how long before its date a thing begins to go, how long after it a stroke is left; and each kind's lead against that. */
exports.BAND = { lead: 0.06, after: 0.005, kind: { dwarf: 0.75, spiral: 1, giant: 1.25 } };
/** At its date a galaxy has this much of its light, is this many of the ramp's 32 steps cooler, and this many times as long. */
exports.GOING = { light: 0.25, cooler: 3, long: 3 };
/** How long a hole's disc and ring take to go once the edge is there. */
exports.JOINED = { fade: 0.01 };
/**
 * THE BLACK ENDING: `rise`, where the crunch's lights start to come up out of the black (55:48 of the hour; Luke, 2026-12-23: "the lights should
 * start earlier at the start"). They stand as the universe is laid when the crunch begins, so none is a ring of the shrink. `slow`: how slowly
 * they begin (the power of how far the rise has come: a fifth of them by its middle). `still`: where the small universe's still picture is
 * back when it is calm (reduced motion, SANDBOX's fast time), which has no rise: before it the holes would be small rings.
 */
exports.ENDS = { rise: 0.93, slow: 2.32, still: 0.968 };
/** The share of the crunch's lights that is up at `f`, 0 to 1, when the crunch begins at `full`. */
const risenAt = (f, full) => Math.min(1, Math.max(0, (f - exports.ENDS.rise) / (full - exports.ENDS.rise))) ** exports.ENDS.slow;
exports.risenAt = risenAt;
/** A thing's lead: never from before the turn, so nothing dims while the universe still spreads. */
const leadOf = (date, lead) => Math.min(lead, date - cosmology_1.WIDTH.turn);
const BANDS = new WeakMap();
/** A cut of THE BLOCK filled anew (`block-cut.ts`): its band is worked out again. */
const forgetBand = (cycle) => void BANDS.delete(cycle);
exports.forgetBand = forgetBand;
/** The band of a cycle's galaxies at `f`, or null: there is none now. */
function bandAt(cycle, f) {
    if (!(f > cosmology_1.WIDTH.turn) || f >= cycle_1.STILL_FROM)
        return null;
    let band = BANDS.get(cycle);
    if (band !== undefined)
        return band;
    band = null;
    const { by, swallow, matter } = cycle;
    if (by.includes(drawing_in_1.BY_EDGE)) {
        const { kind } = (0, places_1.placesOf)(cycle);
        band = { from: new Float32Array(matter.n).fill(Infinity), until: new Float32Array(matter.n).fill(-Infinity) };
        for (let i = 0; i < matter.n; i += 1)
            if (by[i] === drawing_in_1.BY_EDGE) {
                band.from[i] = swallow[i] - leadOf(swallow[i], exports.BAND.lead * exports.BAND.kind[places_1.KIND_IDS[kind[(0, places_1.patchIndexOf)(matter.qx[i], matter.qy[i])]]]);
                band.until[i] = swallow[i] + exports.BAND.after;
            }
    }
    BANDS.set(cycle, band);
    return band;
}
const WHOLE = { shown: 1, light: 1, left: 1 };
function goingOf(cycle, band, i, f) {
    if (band === null || !(f > band.from[i]))
        return WHOLE;
    const date = cycle.swallow[i];
    const shown = (0, drawing_in_1.shownAt)(date, date - band.from[i], f);
    const left = (0, drawing_in_1.shownAt)(band.until[i], band.until[i] - date, f);
    return { shown, light: (exports.GOING.light + (1 - exports.GOING.light) * shown) * left, left };
}
function strokeOf(cycle, x, y, { shown, light }) {
    const out = (0, cycle_1.ease)(1 - shown);
    const [cx, cy] = (0, drawing_in_1.coastWay)((0, drawing_in_1.drawnIn)(cycle).coast, x, y);
    const lean = Math.atan2(cy, cx);
    return { out, long: 1 + (exports.GOING.long - 1) * out, lean: lean < 0 ? lean + Math.PI : lean, light };
}
/** How much of dust dot `i` counts at `f`: less and less as the edge comes, so the dust has no cut along it. */
const dustShown = (cycle, i, f) => cycle.gooBy[i] === drawing_in_1.BY_EDGE && f > cosmology_1.WIDTH.turn ? (0, drawing_in_1.shownAt)(cycle.gooSwallow[i], leadOf(cycle.gooSwallow[i], exports.BAND.lead), f) : 1;
exports.dustShown = dustShown;
/** A hole's disc across the map, half of it, by its mass, while space is at its first width. */
const discAcross = (mass) => (0.8 + 1.1 * Math.sqrt(mass)) / 512;
exports.discAcross = discAcross;
/**
 * When each hole of a cycle goes from the picture: as the edge reaches it. Never the heaviest, whose dark it is; nor its twin, a hole that
 * ends within their two discs of it: that is drawn with it. Null: none goes. (By patches, so the same at every DETAIL: the galaxies are
 * 15 in 100 of what a hole takes.)
 */
const GOES = new WeakMap();
function goesOf(cycle) {
    let goes = GOES.get(cycle);
    if (goes !== undefined)
        return goes;
    goes = null;
    const { drawn, owner, unit } = (0, rails_1.patchRailsOf)(cycle);
    if (drawn !== null) {
        const { coast, heaviest } = drawn;
        const mass = Float64Array.from(cycle.holes, (hole) => hole.mass0);
        for (const h of owner)
            mass[h] += unit / 0.15;
        goes = drawn.joins.map((at, h) => {
            const away = (0, drawing_in_1.apart)(coast.x[h], coast.y[h], coast.x[heaviest], coast.y[heaviest]);
            return away <= (0, exports.discAcross)(mass[h]) + (0, exports.discAcross)(mass[heaviest]) ? Infinity : at;
        });
    }
    GOES.set(cycle, goes);
    return goes;
}
/** How much of what is left is still to be seen at `f`, 1 to 0: it goes between the last galaxy's end and POINT B, and is back at `ENDS.rise`, for the crunch's picture. Always 1 in a cycle that is not drawn in. */
function leftAt(cycle, f) {
    if (f < rails_1.LAST_SWALLOW || f >= exports.ENDS.rise || goesOf(cycle) === null)
        return 1;
    return 1 - (0, cycle_1.ease)((f - rails_1.LAST_SWALLOW) / (cycle_1.STILL_FROM - rails_1.LAST_SWALLOW));
}
/** Whether nothing at all is to be seen: from POINT B until the lights rise. */
const blackAt = (cycle, f) => leftAt(cycle, f) === 0;
exports.blackAt = blackAt;
/** How much of hole `k` is drawn at `f`, 1 to 0: all of it until the edge is there; the heaviest and its twins go last, with `leftAt`. */
function holeThere(cycle, f, k) {
    if (!(f > cosmology_1.WIDTH.turn) || f >= exports.ENDS.rise)
        return 1;
    const goes = goesOf(cycle);
    if (goes === null)
        return 1;
    // (One the edge reached at the very last is let go by the same end.)
    const left = leftAt(cycle, f);
    return f < goes[k] ? left : Math.min(left, Math.max(0, 1 - (f - goes[k]) / exports.JOINED.fade));
}
