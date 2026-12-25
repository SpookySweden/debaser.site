"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rockAt = exports.LAND = exports.WATER = void 0;
exports.landAt = landAt;
exports.heightOf = heightOf;
exports.inkOfBed = inkOfBed;
/**
 * THE ONE DOOR TO THE LAND (LANDS TOGETHER 2, docs/lanes/lands-together-2/): for a place on a world, looked at with samples so wide apart, its height, its water (which, how deep, how wide), its kind of ground, the bed of its
 * rock and its ice. All the lands' laws have had their say by then, each once and in the order of causes; which land a place has (the world's own, the grown one, a string's island) is settled behind this door.
 *
 * It is the tiles' own reading (`tiles.ts` `readPlace`, which bakes every sample the same way): so what is said here is what is drawn there. Whoever needs the land at a place, and not a whole tile of it, asks here and nowhere
 * else: NEW GROUND's `ROCK.bedAt` is `inkOfBed`, its kinds and its water are `LAND`'s. Nothing is grown by asking: the finest land that is in answers.
 */
const biome_1 = require("./biome");
const reefs_1 = require("./grown/reefs");
const planet_1 = require("./planet");
const tiles_1 = require("./tiles");
/** Which water: none; a sea; a lake that is paid for, or one that ice has left; a river or an arm of a delta; what is left of a sea that shrank. */
exports.WATER = { none: 0, sea: 1, lake: 2, river: 3, brine: 4 };
exports.LAND = { h: 0, slope: new Float64Array(3), steep: 0, kind: biome_1.BIOME.DEEP, water: 0, deep: 0, wide: 0, frozen: false, river: 9, ice: 0, tongue: 9, grown: false };
/** A lake is so deep this far in from its shore (`UNDER` 16, 0.5 and more in its middle), and a river so deep for each radian of its width: nobody carves either, but the picture's shallows go by it. */
const LAKE_FALLS = 0.12;
const RIVER_FALLS = 9;
/** The land at a unit point, looked at with samples `wide` radians apart, into `LAND` (or `to`). `net`: today's rivers, for a world whose land is not grown. */
function landAt(w, x, y, z, wide, net = null, to = exports.LAND) {
    tiles_1.RIVER_THERE.lake = tiles_1.RIVER_THERE.river = tiles_1.RIVER_THERE.width = 0;
    const t = (0, tiles_1.readPlace)(w, x, y, z, wide, net);
    const kind = t.biome[0];
    const h = t.height[0];
    for (let n = 0; n < 3; n += 1)
        to.slope[n] = t.slope[n];
    to.h = h;
    to.kind = kind;
    to.steep = t.biomeSlope[0] < 0 ? -t.biomeSlope[0] : t.biomeSlope[0];
    if (w.eight)
        to.steep /= 3;
    to.grown = tiles_1.landUnder.on;
    to.ice = to.grown ? tiles_1.UNDER[7] : 0;
    to.tongue = to.grown && tiles_1.UNDER[10] > 0 ? tiles_1.UNDER[11] : 9;
    to.river = to.grown ? tiles_1.UNDER[4] : 9;
    to.frozen = kind === biome_1.BIOME.SEA_ICE;
    to.water = exports.WATER.none;
    to.deep = 0;
    to.wide = 0;
    if (!(0, biome_1.isSea)(kind))
        return to;
    to.wide = 9;
    if (kind === biome_1.BIOME.BRINE || kind === biome_1.BIOME.BRINE_DEEP) {
        to.water = exports.WATER.brine;
        to.deep = h < 0 ? -h : 0;
    }
    else if (h < 0) {
        to.water = exports.WATER.sea;
        to.deep = -h;
    }
    else if (to.grown && tiles_1.UNDER[16] > 0) {
        to.water = exports.WATER.lake;
        to.deep = LAKE_FALLS * (tiles_1.UNDER[16] < 0.5 ? tiles_1.UNDER[16] * 2 : 1);
    }
    else if (to.grown && tiles_1.UNDER[9] > 0) {
        to.water = exports.WATER.lake;
        to.deep = tiles_1.UNDER[9] > tiles_1.UNDER[0] ? tiles_1.UNDER[9] - tiles_1.UNDER[0] : 0;
    }
    else if (to.grown) {
        // (No thinner than it is drawn.)
        to.water = exports.WATER.river;
        to.wide = 2 * Math.max(tiles_1.UNDER[5], wide * tiles_1.RIVER_LEAST);
        to.deep = RIVER_FALLS * tiles_1.UNDER[5];
    }
    else if (tiles_1.RIVER_THERE.lake > 0.5) {
        to.water = exports.WATER.lake;
        to.deep = LAKE_FALLS;
    }
    else {
        to.water = tiles_1.RIVER_THERE.river > 0 ? exports.WATER.river : exports.WATER.sea;
        if (to.water === exports.WATER.river) {
            to.wide = tiles_1.RIVER_THERE.width;
            to.deep = tiles_1.RIVER_THERE.carve;
        }
    }
    return to;
}
/** The height alone (no kind, no water): much cheaper, for whoever goes over many places. Its slope is left in `OUT`, where `sample` leaves it. */
function heightOf(w, x, y, z, wide, slope) {
    if (tiles_1.landUnder.read === null || !tiles_1.landUnder.read(w, x, y, z, wide))
        return (0, planet_1.sample)(w, x, y, z, wide, slope);
    // (A string's island keeps its own shape: tiles.ts `placeIn`.)
    if (w.reefs !== undefined && (0, reefs_1.nearIsle)(w.reefs, x, y, z)) {
        reefs_1.LAID[0] = 0;
        const own = (0, planet_1.sample)(w, x, y, z, wide, slope);
        if ((0, reefs_1.onIsle)(w))
            return own;
    }
    // (ICE: a lake's face is level, and as high as it stands.)
    const lake = tiles_1.UNDER[9] > 0 && tiles_1.UNDER[0] > 0 && tiles_1.UNDER[0] < tiles_1.UNDER[9];
    if (slope)
        for (let n = 1; n < 4; n += 1)
            planet_1.OUT[n] = lake ? 0 : tiles_1.UNDER[n];
    return lake ? tiles_1.UNDER[9] : tiles_1.UNDER[0];
}
/** The bed of the rock that comes to light at a place (CANYONS IN BEDS): one of four inks, hard or soft, how bare the rock lies, how far its beds stand out in the ground. Null: none there. */
const rockAt = (w, x, y, z, wide) => (tiles_1.landUnder.bed === null ? null : tiles_1.landUnder.bed(w, x, y, z, wide));
exports.rockAt = rockAt;
/** For NEW GROUND's `ROCK.bedAt` (`ground-great.ts`), as it asks today: which of its inks (0 soft, 1 the other soft one, 2 pale, 3 dark) a place of the rock has at a height, or -1, no bed there. The height is the one on the wall it draws. */
function inkOfBed(w, x, y, z, height) {
    const bed = tiles_1.landUnder.bed === null ? null : tiles_1.landUnder.bed(w, x, y, z, 0, height);
    return bed === null || bed.bare <= 0 ? -1 : (bed.hard ? 2 : 0) + (bed.ink & 1);
}
