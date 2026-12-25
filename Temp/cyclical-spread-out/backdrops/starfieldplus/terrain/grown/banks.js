"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.banksAt = banksAt;
/**
 * WHO LIVES WHERE, its water on LAND GROWN BY RAIN: what `water.ts` `waterAt` says of today's rivers, said of the grown ones. A wood stands by a river because the river
 * waters its low banks: so what is asked is which river runs by, how far off, how high over ITS water the place stands, and how much rain fell on all the land it comes from.
 *
 * Which river and how far off: the very line the tile draws (`ground.ts` `groundAt`, just before: `UNDER`, `RUNS`), so at no height can a wood and its river part company. How high
 * over it: the water's own way is followed from the place down to the river. What feeds it: all the rain on all the land above it, from the whole world's coarse land (`WorldLand.fed`);
 * a brook too small for that land to know has the rain that falls round it. Nothing is grown by asking.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const grid_1 = require("./grid");
const ground_1 = require("./ground");
const life_1 = require("./life");
const water_1 = require("./water");
/** The water's way is followed so many samples at the most (farther than any river waters), to where there is as much water as a river needs to be drawn, at each fineness. */
const STEPS = 24;
const LEAST = [0, 7 * ground_1.UNIT, 2.5 * ground_1.UNIT];
/** A river's line is known from its spring, a hair wide: it waters all it can from this half width (radians). */
const WHOLE_FROM = 0.0003;
/** Where a small one runs nearer than a great one, the great one still waters the place: half its width is no less than this (samples). */
const GREAT = 1.9;
/** REED: a great river in flood stands over its low, level banks, and there water is still. From this half width (radians), wholly from that; no higher over the river than this (heights); on this share of the ground it waters. */
const FLOODS = 0.00055;
const FLOODS_FULL = 0.001;
const FLOODS_UP = 0.012;
const FLOODS_TO = 0.5;
let run = 1;
const HERE = { stream: 0, lake: 0, sea: 0, up: 1, run: () => run, fp: 1 };
const P = new Float64Array(3);
/** Where of the whole net there is sea, once a world. */
const seas = new WeakMap();
function seaOf(world) {
    let had = seas.get(world);
    if (had === undefined) {
        had = Uint8Array.from(world.h, (h) => (h <= 0 ? 1 : 0));
        seas.set(world, had);
    }
    return had;
}
/** How well fed a river is that has this much water at this place: of the coarse land's rivers hard by, the one nearest it in size says so; and as far as none is like it, the rain here. */
function fedAt(world, x, y, z, water) {
    (0, ball_1.netAt)(x, y, z);
    const own = (0, life_1.smooth)(water_1.FED_NONE, water_1.FED_FULL, (0, ball_1.onNet)(world.wet));
    let best = 1e9;
    let fed = own;
    for (let k = 0; k < 8; k += 1) {
        const c = k < 4 ? ball_1.FOUR[k] : world.rec[ball_1.FOUR[k - 4]];
        if (c < 0 || world.area[c] <= 0)
            continue;
        const unlike = world.area[c] > water ? world.area[c] / water : water / world.area[c];
        if (unlike >= best)
            continue;
        best = unlike;
        fed = (0, life_1.smooth)(water_1.FED_NONE, water_1.FED_FULL, world.fed[c]);
    }
    return fed + (own - fed) * (0, life_1.smooth)(2, 6, best);
}
/** The same for a sample of a piece, worked out once. */
const FEDS = new WeakMap();
function fedOf(world, p, k) {
    let its = FEDS.get(p);
    if (its === undefined)
        FEDS.set(p, (its = new Map()));
    let fed = its.get(k);
    if (fed === undefined) {
        const o = (0, ball_1.whereIs)(p.name);
        (0, tiles_1.facePoint)(o.f, o.a0 + (((k % ball_1.KEEPS) - ball_1.EDGE) / ball_1.CORE) * o.side, o.b0 + ((Math.floor(k / ball_1.KEEPS) - ball_1.EDGE) / ball_1.CORE) * o.side, P);
        its.set(k, (fed = fedAt(world, P[0], P[1], P[2], p.area[k])));
    }
    return fed;
}
/** The water of a place of height `h` on the grown land, looked at `fp` radians fine: asked straight after `groundAt` there. Null: the place is under the sea. */
function banksAt(land, x, y, z, h, fp) {
    const { world, kept } = land;
    if (world === null || h < 0)
        return null;
    const off = tiles_1.UNDER[4];
    const half = ground_1.RUNS.broad > 0 ? ground_1.RUNS.broad : tiles_1.UNDER[5];
    HERE.stream = 0;
    HERE.lake = 0;
    HERE.up = h;
    HERE.fp = fp;
    run = half > 0 ? off - tiles_1.UNDER[5] : 1;
    (0, ball_1.netAt)(x, y, z);
    const sea = seaOf(world);
    HERE.sea = (0, life_1.smooth)(0.05, 0.5, sea[ball_1.FOUR[0]] * ball_1.SHARE[0] + sea[ball_1.FOUR[1]] * ball_1.SHARE[1] + sea[ball_1.FOUR[2]] * ball_1.SHARE[2] + sea[ball_1.FOUR[3]] * ball_1.SHARE[3]);
    if (half <= 0 || off >= water_1.REACH_MOST)
        return HERE;
    // The river this place's water runs to: how high it lies, and how it is fed.
    let level;
    let fed;
    const p = ground_1.RUNS.l === 0 ? undefined : kept.get(ground_1.RUNS.at);
    if (p === undefined) {
        level = Math.max(0, world.h[ground_1.RUNS.at]);
        fed = (0, life_1.smooth)(water_1.FED_NONE, water_1.FED_FULL, world.fed[ground_1.RUNS.at]);
    }
    else {
        let i = Math.round(ground_1.RUNS.u);
        let j = Math.round(ground_1.RUNS.v);
        let k = j * ball_1.KEEPS + i;
        for (let n = 0; n < STEPS && p.area[k] < LEAST[ground_1.RUNS.l]; n += 1) {
            const d = p.rec[k];
            if (d === 8)
                break;
            i += grid_1.DX[d];
            j += grid_1.DY[d];
            if (i < 0 || j < 0 || i >= ball_1.KEEPS || j >= ball_1.KEEPS)
                break;
            k = j * ball_1.KEEPS + i;
        }
        level = Math.max(0, p.h[k]);
        fed = fedOf(world, p, k);
    }
    if (fed <= 0)
        return HERE;
    HERE.up = h > level ? h - level : 0;
    waters(off, half, fed, fp);
    if (p !== undefined) {
        const inside = ground_1.RUNS.great;
        if (inside > -14)
            waters(Math.max(0, GREAT - inside) * ball_1.SIZE[ground_1.RUNS.l], GREAT * ground_1.PER[ground_1.RUNS.l], fed, fp);
    }
    return HERE;
}
/** What a river does for a place so far from its middle: its stream, and where it floods the still water of its low banks. */
function waters(off, half, fed, fp) {
    const reach = Math.min(water_1.REACH_MOST, water_1.REACH + water_1.REACH_WIDTHS * 2 * half) * (0.4 + 0.6 * fed);
    const far = (off + water_1.RISE * HERE.up) / reach;
    if (far >= 1)
        return;
    // (A ribbon narrower than two samples would be a line of dots: it is left out from so far.)
    const seen = fed * (0, life_1.smooth)(0, WHOLE_FROM, half) * (1 - (0, life_1.smooth)(reach * 0.65, reach * 1.3, fp));
    const near = seen * (0, water_1.across)(far);
    if (near > HERE.stream)
        HERE.stream = near;
    const still = seen * (0, life_1.smooth)(FLOODS, FLOODS_FULL, half) * (1 - (0, life_1.smooth)(FLOODS_UP / 3, FLOODS_UP, HERE.up)) * (1 - (0, life_1.smooth)(FLOODS_TO * 0.7, FLOODS_TO, far));
    if (still > HERE.lake)
        HERE.lake = still;
}
