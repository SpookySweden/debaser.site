"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RIVERS_FROM = exports.PLACE = void 0;
exports.levelFor = levelFor;
exports.landAt = landAt;
/**
 * WHAT IS AT A PLACE of the grown land, looked at with a certain fineness: its height, its water, how much rain. The finest land that is kept there and that the
 * eye can use answers; where it is not in yet, the one before it does, and the whole world's coarse land always can. Nothing is grown by asking.
 *
 * It is the land as the rain left it, whose water and `up` go with it: the canyons' cuts and the beds in the rock (`strata.ts`) come after it, and are in what the tiles hold (`ground.ts`).
 *
 * Who lives there is asked afterwards (`grown/life.ts`): warmth, rain, the height over the water and how much water comes by are handed on for it.
 */
const ball_1 = require("./ball");
const grid_1 = require("./grid");
const pieces_1 = require("./pieces");
exports.PLACE = { h: 0, river: -1, water: 0, up: 0, rain: 0, heat: 0, level: 0 };
/** Seen with cells this much wider than its samples, a piece shows its great rivers only. */
const GREAT = 1.3;
/** (WORLD LADDER: the levels under COUNTRY are seen as it is, at so many of their own samples.) */
const LADDER = ball_1.SIZE.slice(ball_1.FINEST + 1);
/** The width of a cell (radians) at which each fineness begins to be seen, and from which on it is seen whole. COUNTRY early: a far range has its rock faces, ribs and snow gullies by it, and is a smooth cone without; earlier still and an ocean world's islands shimmer in a fall (flicker.cjs). */
const BEGINS = [0, 0.0139, 0.0036, ...LADDER.map((s) => s * 3.7)];
const WHOLE = [0, 0.0062, 0.0017, ...LADDER.map((s) => s * 1.75)];
/** The fineness a cell `wide` radians across wants: a whole number and how far it is on its way to it from the one before. `most`: the finest there is. */
function levelFor(wide, most = ball_1.FINEST) {
    for (let l = most; l > 0; l -= 1)
        if (wide < BEGINS[l])
            return wide <= WHOLE[l] ? l : l - 1 + (0, grid_1.smooth)(BEGINS[l], WHOLE[l], wide);
    return 0;
}
/** From this width of a cell down a fineness has its own rivers drawn (above it the one before has them: as lines they are wider there). */
exports.RIVERS_FROM = [0, 0.01, 0.0019];
const one = { h: 0, river: 0, water: 0, up: 0, rain: 0, heat: 0 };
/** One fineness read at a place, into `one`; false where its own piece is not kept. (A neighbour's that is not in yet leaves its say to the place's own.) */
function readAt(land, l, x, y, z, wide) {
    const { world, kept } = land;
    if (l === 0) {
        if (world === null)
            return false;
        (0, ball_1.netAt)(x, y, z);
        one.h = (0, ball_1.onNet)(world.h) + (world.ice === undefined ? 0 : (0, ball_1.onNet)(world.ice));
        one.up = (0, ball_1.onNet)(world.up);
        one.rain = (0, ball_1.onNet)(world.wet);
        one.heat = (0, ball_1.onNet)(world.heat);
        one.water = (0, ball_1.onNet)(world.area);
        one.river = -ball_1.SIZE[0];
        return true;
    }
    const n = (0, ball_1.whoAt)(l, x, y, z);
    let all = 0;
    one.h = one.river = one.water = one.up = one.rain = one.heat = 0;
    for (let k = 0; k < n; k += 1) {
        const p = kept.get(ball_1.WHO.name[k]);
        if (p === undefined) {
            if (k === 0)
                return false;
            continue;
        }
        const share = ball_1.WHO.k[k];
        const [u, v] = [ball_1.WHO.x[k], ball_1.WHO.y[k]];
        all += share;
        one.h += share * (0, grid_1.read)(p.top ?? p.h, ball_1.KEEPS, u, v);
        one.up += (share * (0, grid_1.read)(p.up, ball_1.KEEPS, u, v)) / pieces_1.UPS;
        const river = (0, grid_1.read)(l < ball_1.FINEST && wide > ball_1.SIZE[l] * GREAT ? p.great : p.line, ball_1.KEEPS, u, v);
        one.river += (share * river * ball_1.SIZE[l]) / pieces_1.LINES;
        one.water += share * most(p, u, v, river > 0 ? BED : 0);
        one.rain += share * (0, grid_1.read)(p.wet, pieces_1.SKIES, u / pieces_1.EVERY, v / pieces_1.EVERY);
        one.heat += share * (0, grid_1.read)(p.heat, pieces_1.SKIES, u / pieces_1.EVERY, v / pieces_1.EVERY);
    }
    one.h /= all;
    one.up /= all;
    one.river /= all;
    one.water /= all;
    one.rain /= all;
    one.heat /= all;
    return true;
}
/** A river's line is eased and bent, and up to ten samples wide: its water's own way lies within so many of any place in it. */
const BED = 8;
/** The most water of the four samples round a place (the water's way is a sample wide), and of those `r` farther: in a river, the river's own. */
function most(p, u, v, r) {
    const i = Math.floor(u);
    const j = Math.floor(v);
    let sum = 0;
    for (let y = (0, grid_1.clamp)(j - r, 0, ball_1.KEEPS - 1); y <= (0, grid_1.clamp)(j + 1 + r, 0, ball_1.KEEPS - 1); y += 1)
        for (let x = (0, grid_1.clamp)(i - r, 0, ball_1.KEEPS - 1); x <= (0, grid_1.clamp)(i + 1 + r, 0, ball_1.KEEPS - 1); x += 1)
            if (p.area[y * ball_1.KEEPS + x] > sum)
                sum = p.area[y * ball_1.KEEPS + x];
    return sum;
}
/** The grown land at a unit point, seen with cells `wide` radians across, into `to` (`PLACE`); false where there is none (its world step not in, or a world that keeps today's land). */
function landAt(land, x, y, z, wide, to = exports.PLACE) {
    const want = levelFor(wide);
    let l = Math.ceil(want);
    while (l >= 0 && !readAt(land, l, x, y, z, wide))
        l -= 1;
    if (l < 0)
        return false;
    const t = l < want || l === 0 ? 1 : 1 - (l - want);
    Object.assign(to, one);
    to.level = l < want ? l : want;
    if (t < 1 && readAt(land, l - 1, x, y, z, wide)) {
        to.h = one.h + (to.h - one.h) * t;
        to.up = one.up + (to.up - one.up) * t;
        to.rain = one.rain + (to.rain - one.rain) * t;
        to.heat = one.heat + (to.heat - one.heat) * t;
        if (wide > exports.RIVERS_FROM[l] && l > 1) {
            to.river = one.river;
            to.water = one.water;
        }
    }
    return true;
}
