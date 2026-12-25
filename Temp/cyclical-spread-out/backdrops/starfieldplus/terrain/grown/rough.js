"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DRY = exports.rangeOf = exports.STRONG = exports.ON_FLOOR = exports.SKY = exports.ownHeight = void 0;
exports.skyAt = skyAt;
exports.roughAt = roughAt;
exports.hillsAt = hillsAt;
/**
 * ROUGHNESS, and all that is read of the world's own land: what a coarser land could not show. Near the sea it is the world's own finer coast (so bays and
 * capes stay as they are), elsewhere a little unevenness; both fixed to the place on the ball.
 *
 * The world's own functions use a power, a sine and an arc or two, whose last digit may differ between browsers: so whatever is read of them here is
 * rounded to a step far wider than that (`even`), and a river never hangs on it.
 */
const grid_1 = require("./grid");
const biome_1 = require("../biome");
const noise_1 = require("../noise");
const planet_1 = require("../planet");
const seas_1 = require("./seas");
/** Rounded to a millionth, or so. */
const even = (v) => Math.floor(v * 1048576 + 0.5) / 1048576;
/** The world's own height at a place, seen with this footprint. */
const ownHeight = (w, x, y, z, fp) => even((0, planet_1.sampleBare)(w, x, y, z, fp, false));
exports.ownHeight = ownHeight;
/** The warmth at the sea's height (degrees) and the rain (0 to 1) at a place, into `SKY`. */
exports.SKY = new Float64Array(2);
function skyAt(w, x, y, z) {
    (0, biome_1.climateAt)(w, x, y, z, 0);
    exports.SKY[0] = even(biome_1.CLIMATE[0]);
    exports.SKY[1] = even(biome_1.CLIMATE[1]);
}
/** How near the sea's height a place must stand for the world's own coast to be asked for, at each fineness. */
const COAST = [0, 0.05, 0.07];
/** Straight after `roughAt`: how much the place is the floor of a sea that fell (0: none), and the world's own height there. (Such a floor lies wholly within COAST, so its own height was asked for.) */
exports.ON_FLOOR = new Float64Array(2);
/** HOW STRONG THE LAND IS: the one number for it (Luke judges it in the film). It is found by measuring (`Temp/land-by-rain/relief.cjs`): two thirds of the relief of the page it comes from (SECOND-CHAIN.md). Hills, and what the rock rises under the rain, go by it. */
exports.STRONG = 0.32;
/** The hills between two rivers: how high they may stand at each fineness, and how soon they begin away from the water (by the root of the height over it: a river's own bed has none, its first bank some). */
const HILLS = [0, 0.22, 0.17];
const SOON = [0, 0.16, 0.12];
/** RANGES (Luke's land has mountains; rain cuts valleys INTO them): how much of a mountain a place is, 0 to 1, by the height of the world's own land there as WORLD sees it. Hill country goes over into it evenly. A range stands at the world's own height, with the world's own peaks and ridge lines; the hill country's two thirds (`pieces.ts` STANDS) are not for it. */
const RANGE_FROM = 0.14;
const RANGE_FULL = 0.38;
const rangeOf = (own) => (0, grid_1.smooth)(RANGE_FROM, RANGE_FULL, own);
exports.rangeOf = rangeOf;
/** The hills between its rivers are so strong (`STRONG` elsewhere). */
const STRONG_RANGE = 1.1;
/** Land higher than this has its hills whole. */
const LOW = 0.12;
/** How long their waves are (samples), the longest first, and how high each is. */
const WAVES = [31, 14.5, 6.7];
const TALL = [1, 0.7, 0.4];
/** A steep side has ribs, and between them the gullies that its water makes its valleys of: so high for each sample of their length and each height that the side falls in a sample; more on a range. From so high over the water. */
const RIBS = 0.05;
const RIBS_RANGE = 0.15;
const RIBS_FROM = 0.05;
/** On a range they are cut into it as well: its height is the world's own already. (Half of what the noise gives in the middle: with all of it the peaks came out a tenth too low.) */
const SUNK = 0.14;
/** Land is never lower than this where the world has land: no hair of it is lost to a last digit. */
exports.DRY = 1e-4;
/**
 * What is to be added at a place whose parent's land stands at `g` there (and whose world, seen coarsely, at `coarse`; `shore`: the parent has both sea and land hard by): `l` the fineness, `s` and `was` its
 * samples' size and its parent's (radians), `up` how high over its water it stands, `range` how much of a mountain it is, `fall` how steep the parent's land is there (heights a sample), `before` the world's own height as the parent saw it.
 */
function roughAt(w, x, y, z, l, s, was, g, coarse, shore, up, range, fall, before) {
    exports.ON_FLOOR[0] = 0;
    const near = Math.min(g < 0 ? -g : g, coarse < 0 ? -coarse : coarse);
    const hills = hillsAt(w, x, y, z, l, s, g, up, exports.STRONG + (STRONG_RANGE - exports.STRONG) * range, fall * (RIBS + (RIBS_RANGE - RIBS) * range), SUNK * range);
    // (A range's own ridges and peaks, as fine as we can show them: what the coarser land had of them is in `g`. Less of it toward the water: a hollow of today's beside a river's bed would lead it aside.)
    if (near >= COAST[l] && !shore)
        return range <= 0 ? hills : Math.max(exports.DRY, g + hills + range * (0, grid_1.smooth)(0, RIBS_FROM, up) * ((0, exports.ownHeight)(w, x, y, z, s) - before())) - g;
    const own = (0, exports.ownHeight)(w, x, y, z, s);
    exports.ON_FLOOR[0] = (0, seas_1.floorShare)(w);
    exports.ON_FLOOR[1] = own;
    const to = g + own - (0, exports.ownHeight)(w, x, y, z, was);
    // (The last word on what is sea and what is land is the world's own. Hills only add: they turn no sea to land here, nor land to sea.)
    return (own <= 0 ? Math.min(to, own) : Math.max(to, exports.DRY) + hills) - g;
}
/** The hills at a place: creased, so that the ground between two of them is a valley that runs on and joins others. Low land has low ones, a shore none. */
function hillsAt(w, x, y, z, l, s, g, up, strong, ribs, sunk) {
    const most = strong * Math.min(HILLS[l], Math.sqrt(SOON[l] * up)) * (0, grid_1.smooth)(0.004, LOW, g);
    const side = ribs * (0, grid_1.smooth)(0.002, RIBS_FROM, up) * (0, grid_1.smooth)(0.004, LOW, g);
    if (most <= 1e-5 && side <= 1e-5)
        return 0;
    let v = 0;
    for (let k = 0; k < 3; k += 1) {
        const f = 1 / (s * WAVES[k]);
        const n = (0, noise_1.snoise)(w.hillNoise, x * f + k * 17.3, y * f, z * f);
        v += (most * TALL[k] + side * WAVES[k]) * ((n < 0 ? -n : n) - sunk);
    }
    return v;
}
