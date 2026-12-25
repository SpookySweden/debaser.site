"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeLand = exports.bytesOf = exports.ICE_BYTES = exports.PIECE_BYTES = exports.BROADS = exports.LINES = exports.UPS = exports.SKIES = exports.EVERY = exports.isGrown = void 0;
exports.worldSteps = worldSteps;
exports.parentsOf = parentsOf;
exports.pieceSteps = pieceSteps;
exports.whole = whole;
/**
 * LAND GROWN BY RAIN, IN PIECES (`docs/lanes/land-by-rain/DESIGN.md`): WORLD once, coarse, all of it; then REGION and COUNTRY pieces where one
 * looks, each begun from its parent's land, given the water that its parent says runs in over its rim, sharpened by a few rounds of the same rain, and blended
 * with its neighbours over a narrow band. A piece reads its parents, its place and the world, and nothing else: the same whoever asks, in whatever order.
 *
 * Everything is a row of short steps (a generator), so a helper can bake a tile between two of them, or leave a piece unfinished: nothing of it is
 * anywhere but in its own work until its last step.
 */
const tiles_1 = require("../tiles");
const grid_1 = require("./grid");
const ball_1 = require("./ball");
const bedded_1 = require("./bedded");
const beds_1 = require("./beds");
const canyon_1 = require("./canyon");
const coarse_1 = require("./coarse");
const deltas_make_1 = require("./deltas-make");
const doors_1 = require("./doors");
const lakes_1 = require("./lakes");
const ice_1 = require("./ice");
const lines_1 = require("./lines");
const rain_1 = require("./rain");
const seas_1 = require("./seas");
const rough_1 = require("./rough");
const strata_1 = require("./strata");
const way_1 = require("./way");
/** Which worlds have grown land: the green and the dry ones, and a sea's islands. The others (eye, volcanic, metal, airless; and ice worlds while `GROWN.ice` is off) keep today's. */
const KINDS = new Set(['temperate', 'ocean', 'desert']);
const isGrown = (w) => (KINDS.has(w.kind) || (w.kind === 'ice' && ice_1.GROWN.ice)) && w.hasSea;
exports.isGrown = isGrown;
/** How often the rain is solved for at each fineness, and how many of its rounds one solve is worth. */
const SOLVES = [8, 2, 2];
const WORTH = [6, 9, 9];
/** The samples the laws' numbers were found at (radians). */
const FINE = 2.35e-4;
/** What a round lifts the rock by where the world's own land is of middling height; and how much of it is left to the finer pieces. */
const LIFT = 0.0125;
/** Rain solved to its end leaves a world lower than it was, some to less than half: so its land is made taller again, all by one number (no water runs another way for that), till it stands on the whole at two thirds of its own height. */
const STANDS = 0.66;
const TALLEST = 2.4;
const LIFT_ON = 0.18;
/** Land higher than this is asked for crests narrower than a cell: at four places in it, seen so finely (radians). */
const CRESTS_FROM = 0.05;
const CREST_FINE = 0.006;
/** For water it counts so many times. */
const ROUND_IT = 2;
/** In a range: from so much water (cells of full rain) a river of the whole world's land begins to lie in a valley of its own, and with so much it lies as deep as the rain has cut it. */
const GORGE_FROM = 2;
const GORGE_FULL = 18;
/** A shore is hard by where the parent's land has both sea and land within so many of our samples: about one of its own. (A steep coast, where no height is near the sea's.) */
const HARD_BY = 5;
/** The least rain anywhere: a desert has its rivers too. */
const DEW = 0.08;
/** THE SEAS THAT SHRINK: on the floor of a sea that fell no rock rises, rain only cuts: it stands no higher than the world's own by more than this, and beside it, where that floor gives way to the old shore, by so much more. */
const FLOOR_OVER = 0.0006;
const SHORE_OVER = 0.2;
/** Ground that ice lies on so thick, or has let down so far (heights), shows none of its beds. */
const ICE_TOUCHES = 0.012;
/** A lake's shore stands over it by this at the least. */
const SHORE = 0.0015;
/** Warmth and rain change slowly: every eighth sample is asked. */
exports.EVERY = 8;
exports.SKIES = ball_1.KEEPS / exports.EVERY + 1;
exports.UPS = 16384;
exports.LINES = 8;
/** Half a river's width is kept in so many steps to a sample (`broad`). */
exports.BROADS = 32;
exports.PIECE_BYTES = ball_1.KEEPS * ball_1.KEEPS * (4 + 4 + 2 + 1 + 1 + 1 + 1) + exports.SKIES * exports.SKIES * 8;
/** What ICE adds to one, REGION and COUNTRY alike at the most. */
exports.ICE_BYTES = ball_1.KEEPS * ball_1.KEEPS * 4 * 4;
const bytesOf = (land) => exports.PIECE_BYTES + (land.world?.tilt === undefined ? 0 : ball_1.KEEPS * ball_1.KEEPS * 8) + (land.world?.sky === undefined ? 0 : exports.ICE_BYTES);
exports.bytesOf = bytesOf;
const makeLand = (w) => ({ w, world: null, kept: new Map(), spare: [] });
exports.makeLand = makeLand;
let net = null;
function netOf() {
    if (net !== null)
        return net;
    const cells = 6 * ball_1.NET * ball_1.NET;
    const at = new Float32Array(cells * 3);
    const next = new Int32Array(cells * 8);
    const far = new Float32Array(cells * 8);
    const size = new Float32Array(cells);
    const P = new Float64Array(3);
    const place = (f, i, j) => (0, tiles_1.facePoint)(f, ((i + 0.5) / ball_1.NET) * 2 - 1, ((j + 0.5) / ball_1.NET) * 2 - 1, P);
    for (let c = 0; c < cells; c += 1) {
        const i = c % ball_1.NET;
        const j = Math.floor(c / ball_1.NET) % ball_1.NET;
        place(Math.floor(c / (ball_1.NET * ball_1.NET)), i, j);
        at.set(P, c * 3);
        const a = ((i + 0.5) / ball_1.NET) * 2 - 1;
        const b = ((j + 0.5) / ball_1.NET) * 2 - 1;
        const m = 1 + a * a + b * b;
        size[c] = 1 / (m * Math.sqrt(m));
    }
    for (let c = 0; c < cells; c += 1) {
        for (let d = 0; d < 8; d += 1) {
            place(Math.floor(c / (ball_1.NET * ball_1.NET)), (c % ball_1.NET) + grid_1.DX[d], (Math.floor(c / ball_1.NET) % ball_1.NET) + grid_1.DY[d]);
            const k = (0, ball_1.cellAt)(P[0], P[1], P[2]);
            const [x, y, z] = [at[c * 3] - at[k * 3], at[c * 3 + 1] - at[k * 3 + 1], at[c * 3 + 2] - at[k * 3 + 2]];
            next[c * 8 + d] = k === c ? -1 : k;
            far[c * 8 + d] = k === c ? 1 : Math.sqrt(x * x + y * y + z * z) / ball_1.SIZE[0];
        }
    }
    net = { at, next, far, size };
    return net;
}
/** The WORLD step: about a second in a helper, once a world. */
function* worldSteps(w) {
    const cells = 6 * ball_1.NET * ball_1.NET;
    const { at, next, far, size } = netOf();
    yield;
    const own = new Float32Array(cells);
    const crest = new Float32Array(cells);
    const over = new Float32Array(cells);
    const P = new Float64Array(3);
    const heat = new Float32Array(cells);
    const wet = new Float32Array(cells);
    const rain = new Float32Array(cells);
    const lift = new Float32Array(cells);
    const h = new Float32Array(cells);
    const floor = new Float32Array(cells);
    // (Where the last of each sunken sea lies: its lowest place on the net.)
    const lowest = new Int32Array(w.seas === undefined ? 0 : w.seas.each.length / seas_1.EACH).fill(-1);
    for (let c = 0; c < cells; c += 1) {
        const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
        own[c] = (0, rough_1.ownHeight)(w, x, y, z, ball_1.SIZE[0]);
        crest[c] = own[c];
        floor[c] = (0, seas_1.floorShare)(w);
        const sea = floor[c] > 0.5 ? seas_1.FALLEN[10] : -1;
        if (sea >= 0 && (lowest[sea] < 0 || own[c] < own[lowest[sea]]))
            lowest[sea] = c;
        if (own[c] > CRESTS_FROM) {
            let top = own[c];
            for (let k = 0; k < 4; k += 1) {
                (0, tiles_1.facePoint)(Math.floor(c / (ball_1.NET * ball_1.NET)), (((c % ball_1.NET) + 0.25 + 0.5 * (k & 1)) / ball_1.NET) * 2 - 1, (((Math.floor(c / ball_1.NET) % ball_1.NET) + 0.25 + 0.5 * (k >> 1)) / ball_1.NET) * 2 - 1, P);
                top = Math.max(top, (0, rough_1.ownHeight)(w, P[0], P[1], P[2], CREST_FINE));
            }
            crest[c] += (top - own[c]) / 2;
        }
        (0, rough_1.skyAt)(w, x, y, z);
        heat[c] = rough_1.SKY[0];
        wet[c] = rough_1.SKY[1];
        rain[c] = size[c] * (DEW + wet[c]);
        lift[c] = LIFT * (0, grid_1.clamp)(own[c] / 0.36, 0.12, 2) * (1 - floor[c]);
        h[c] = own[c];
        if ((c & 511) === 511)
            yield;
    }
    // (Water that is less than a cell wide, or a pan with none left, is still where all that comes down to it ends.)
    for (let n = 0; n < lowest.length; n += 1)
        if (lowest[n] >= 0 && w.seas !== undefined && w.seas.each[n * seas_1.EACH + seas_1.IS.FELL] > 0 && own[lowest[n]] > 0)
            own[lowest[n]] = crest[lowest[n]] = h[lowest[n]] = 0;
    const way = (0, way_1.makeWay)(0, cells);
    for (let c = 0; c < cells; c += 1)
        way.id[c] = Math.imul(c + 1, 73856093);
    (0, way_1.likesRound)(way, next);
    yield;
    // (Which hollows are lakes is told by the world's own land, before the rain: they hold through it.)
    const found = (0, lakes_1.lakesIn)(w, h, heat, wet, size, next, far, rain, way);
    const held = found === null ? null : found.held;
    if (held !== null)
        for (let c = 0; c < cells; c += 1)
            if (held.level[c] > 0)
                h[c] = held.level[c];
    yield;
    const dx = ball_1.SIZE[0] / FINE;
    const old = new Float32Array(cells);
    const { filled, rec, order, area } = way;
    // (Water goes round a crest that its cell is too wide to show, from the first round on: a bed once cut there would stay.)
    const round = () => {
        for (let c = 0; c < cells; c += 1)
            over[c] = h[c] > 0 && (held === null || held.level[c] === 0) ? h[c] + ROUND_IT * (crest[c] - own[c]) : h[c];
        (0, way_1.wayRound)(way, over, next, far, rain);
    };
    for (let r = 0; r < SOLVES[0]; r += 1) {
        round();
        yield;
        for (let k = 0; k < way.count; k += 1) {
            const c = order[k];
            const j = rec[c];
            if (j < 0 || (held !== null && held.level[c] > 0))
                continue;
            const cut = (WORTH[0] * rain_1.RAIN.cut * Math.sqrt(Math.max(0, area[c] * dx * dx - rain_1.RAIN.least))) / dx;
            h[c] = (Math.max(h[c], Math.min(filled[c] - over[c] + h[c], h[c] + rain_1.SILT)) + WORTH[0] * lift[c] + cut * Math.max(0, h[j])) / (1 + cut);
        }
        old.set(h);
        for (let c = 0; c < cells; c += 1) {
            if (h[c] <= 0 || (held !== null && held.level[c] > 0))
                continue;
            let sum = 0;
            let n = 0;
            for (let d = 0; d < 8; d += 2) {
                const k = next[c * 8 + d];
                if (k < 0)
                    continue;
                sum += Math.max(0, old[k]);
                n += 1;
            }
            h[c] += 0.12 * (sum / n - old[c]);
        }
        yield;
    }
    let was = 0;
    let is = 0;
    for (let c = 0; c < cells; c += 1) {
        if (own[c] <= 0)
            continue;
        was += own[c] * size[c];
        is += h[c] * size[c];
    }
    const tall = (0, grid_1.clamp)((STANDS * was) / Math.max(1e-9, is), 1, TALLEST);
    for (let c = 0; c < cells; c += 1) {
        if (h[c] <= 0)
            continue;
        h[c] *= 1 + (tall - 1) * (1 - floor[c]);
        if (floor[c] > 0)
            h[c] = Math.min(h[c], own[c] + FLOOR_OVER + SHORE_OVER * (1 - floor[c]));
        // (A range keeps the world's own height; what the rain has cut stays cut where water comes together.)
        const range = Math.max((0, rough_1.rangeOf)(crest[c]), held === null ? 0 : held.keeps[c]);
        if (range <= 0)
            continue;
        const bed = (0, grid_1.smooth)(GORGE_FROM, GORGE_FULL, area[c]) * (held === null ? 1 : 1 - held.keeps[c]);
        h[c] += range * (own[c] + bed * (Math.min(own[c], h[c]) - own[c]) - h[c]);
    }
    if (held !== null)
        for (let c = 0; c < cells; c += 1)
            if (held.level[c] > 0)
                h[c] = over[c] = held.level[c];
    round();
    (0, way_1.downhill)(way, h);
    // How far a place stands over its water: what the finer pieces take at their rims.
    const up = new Float32Array(cells);
    const to = new Float32Array(cells);
    for (let k = 0; k < way.count; k += 1) {
        const c = order[k];
        to[c] = rec[c] < 0 || area[c] > 5 ? Math.max(0, h[c]) : to[rec[c]];
        up[c] = Math.max(0, h[c] - to[c]);
    }
    // (`order` has the lowest first: so from its end every cell has all its land before it hands it on.)
    const all = to.fill(0);
    for (let k = way.count - 1; k >= 0; k -= 1) {
        const c = order[k];
        all[c] += size[c];
        if (rec[c] >= 0)
            all[rec[c]] += all[c];
    }
    const fed = Float32Array.from(area, (v, c) => (all[c] > 0 ? Math.max(0, v / all[c] - DEW) : 0));
    const s2 = ball_1.SIZE[0] * ball_1.SIZE[0];
    const water = Float32Array.from(area, (v) => v * s2);
    let mouths = null;
    if (w.deltas !== undefined) {
        yield;
        mouths = (0, deltas_make_1.mouthsIn)(own, h, water, rec, wet, heat, at, size, next, order, way.count, held === null ? null : held.level);
    }
    const land = { h, own, crest, up, lift, heat, wet, area: water, fed, rec: rec.slice(), at, lakes: found === null ? null : found.lakes, mouths, ...(bedded_1.GROWN.beds ? (0, strata_1.rocksOf)(w, h, crest, wet, heat, at) : {}) };
    if ((0, ice_1.isIced)(w))
        yield* (0, ice_1.worldIce)(w, land, order, way.count, size, next, far);
    return land;
}
const makeWork = () => {
    const f = () => new Float32Array(ball_1.GROWS * ball_1.GROWS);
    return { at: new Float64Array(ball_1.GROWS * ball_1.GROWS * 3), h: f(), g: f(), first: f(), old: f(), by: f(), lift: f(), rain: f(), rimUp: f(), half: new Float32Array(HALF * HALF), top: new Float32Array(HALF * HALF), range: f(), seen: new Float32Array(WAS * WAS), fall: f(), inflow: new Float64Array(ball_1.GROWS * ball_1.GROWS), out: new Uint8Array(ball_1.GROWS * ball_1.GROWS), to: f(), way: (0, way_1.makeWay)(ball_1.GROWS), lines: (0, lines_1.makeLines)(ball_1.GROWS * ball_1.GROWS) };
};
const HALF = ball_1.GROWS / 2 + 1;
/** The world's own land as the coarser one saw it changes slowly: asked for at every fourth sample. */
const WAS = ball_1.GROWS / 4 + 1;
const WIDE = ball_1.GROWS / exports.EVERY + 1;
const PARENTS = new Map();
const NONE = [];
/** The pieces of the fineness before that a piece is made from: every one that has a say anywhere in it or its margin. */
function parentsOf(name) {
    const had = PARENTS.get(name);
    if (had !== undefined)
        return had;
    const { l, f, a0, b0, side } = (0, ball_1.whereIs)(name);
    if (l < 2)
        return NONE;
    const found = new Set();
    const P = new Float64Array(3);
    // (Every place where a joint can be crossed is met at this step: it is under half a blend of the parent's.)
    for (let y = 0; y <= ball_1.GROWS; y += 12) {
        for (let x = 0; x <= ball_1.GROWS; x += 12) {
            (0, tiles_1.facePoint)(f, a0 + ((Math.min(x, ball_1.GROWS - 1) - ball_1.PAD) / ball_1.CORE) * side, b0 + ((Math.min(y, ball_1.GROWS - 1) - ball_1.PAD) / ball_1.CORE) * side, P);
            const n = (0, ball_1.whoAt)(l - 1, P[0], P[1], P[2]);
            for (let k = 0; k < n; k += 1)
                found.add(ball_1.WHO.name[k]);
        }
    }
    if (PARENTS.size > 2000)
        PARENTS.clear();
    const all = [...found];
    PARENTS.set(name, all);
    return all;
}
/** A piece grown (its parents first, if they are not kept): it is put in `land.kept` by its last step and not before. */
function* pieceSteps(land, name) {
    const had = land.kept.get(name);
    if (had !== undefined)
        return had;
    const { w, kept } = land;
    if (land.world === null)
        land.world = yield* worldSteps(w);
    const world = land.world;
    const here = (0, ball_1.whereIs)(name);
    const { l, f, i, j, a0, b0, side } = here;
    const parents = parentsOf(name);
    for (const p of parents)
        if (!kept.has(p))
            yield* pieceSteps(land, p);
    const work = land.spare.pop() ?? makeWork();
    const { at, h, g, first, old, by, lift, rain, rimUp, half, top, range, seen, fall, inflow, out, to, way, lines } = work;
    const s = ball_1.SIZE[l];
    const dx = s / FINE;
    const P = new Float64Array(3);
    /* 1. the parent's land, read smoothly */
    (0, tiles_1.facePoint)(f, a0 + side / 2, b0 + side / 2, P);
    const over = l === 1 ? undefined : kept.get((0, ball_1.pieceAt)(l - 1, P[0], P[1], P[2]));
    const overAt = l === 1 ? here : (0, ball_1.whereIs)(over?.name ?? 0);
    const inOver = ball_1.CORE / overAt.side;
    const low = ball_1.EDGE + ball_1.BAND;
    const high = ball_1.EDGE + ball_1.CORE - ball_1.BAND;
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        const b = b0 + ((y - ball_1.PAD) / ball_1.CORE) * side;
        const v = (b - overAt.b0) * inOver + ball_1.EDGE;
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const c = y * ball_1.GROWS + x;
            const a = a0 + ((x - ball_1.PAD) / ball_1.CORE) * side;
            (0, tiles_1.facePoint)(f, a, b, P);
            at[c * 3] = P[0];
            at[c * 3 + 1] = P[1];
            at[c * 3 + 2] = P[2];
            if (over === undefined) {
                (0, ball_1.netAt)(P[0], P[1], P[2]);
                h[c] = (0, ball_1.onNet)(world.h);
                rimUp[c] = (0, ball_1.onNet)(world.up);
                continue;
            }
            // (Where no joint of the parent's is near, its samples lie in straight rows under ours: read so, without asking who has a say.)
            const u = (a - overAt.a0) * inOver + ball_1.EDGE;
            if (u > low && v > low && u < high && v < high) {
                h[c] = (0, grid_1.read)(over.h, ball_1.KEEPS, u, v);
                rimUp[c] = (0, grid_1.read)(over.up, ball_1.KEEPS, u, v) / exports.UPS;
                continue;
            }
            let n = (0, ball_1.whoAt)(l - 1, P[0], P[1], P[2]);
            for (let k = 0; k < n; k += 1) {
                if (kept.has(ball_1.WHO.name[k]))
                    continue;
                // (A parent `parentsOf` missed: grown now, so that the land never hangs on what was there.)
                yield* pieceSteps(land, ball_1.WHO.name[k]);
                n = (0, ball_1.whoAt)(l - 1, P[0], P[1], P[2]);
            }
            let sum = 0;
            let sumUp = 0;
            for (let k = 0; k < n; k += 1) {
                const o = kept.get(ball_1.WHO.name[k]);
                sum += ball_1.WHO.k[k] * (0, grid_1.read)(o.h, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                sumUp += ball_1.WHO.k[k] * (0, grid_1.read)(o.up, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
            }
            h[c] = sum;
            rimUp[c] = sumUp / exports.UPS;
        }
        if ((y & 31) === 31)
            yield;
    }
    /* 2. the sky over it, and how its rock rises */
    const cHeat = new Float32Array(WIDE * WIDE);
    const cWet = new Float32Array(WIDE * WIDE);
    const cLift = new Float32Array(WIDE * WIDE);
    const cOwn = new Float32Array(WIDE * WIDE);
    const cCrest = new Float32Array(WIDE * WIDE);
    const cBare = new Float32Array(WIDE * WIDE);
    const cTilt = new Float32Array(WIDE * WIDE);
    for (let y = 0; y < WIDE; y += 1) {
        for (let x = 0; x < WIDE; x += 1) {
            (0, tiles_1.facePoint)(f, a0 + ((x * exports.EVERY - ball_1.PAD) / ball_1.CORE) * side, b0 + ((y * exports.EVERY - ball_1.PAD) / ball_1.CORE) * side, P);
            const c = y * WIDE + x;
            (0, rough_1.skyAt)(w, P[0], P[1], P[2]);
            cHeat[c] = rough_1.SKY[0];
            cWet[c] = rough_1.SKY[1];
            (0, ball_1.netAt)(P[0], P[1], P[2]);
            cLift[c] = LIFT_ON * rough_1.STRONG * (0, ball_1.onNet)(world.lift);
            cOwn[c] = (0, ball_1.onNet)(world.own);
            cCrest[c] = (0, ball_1.onNet)(world.crest);
            if (world.tilt === undefined)
                continue;
            cBare[c] = 1;
            cTilt[c] = (0, ball_1.onNet)(world.tilt);
        }
    }
    // (A sample toward a face's corner is less ground than one at its middle, and catches less rain: so a river's water is one amount in every piece.)
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        const b = b0 + ((y - ball_1.PAD) / ball_1.CORE) * side;
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const c = y * ball_1.GROWS + x;
            const a = a0 + ((x - ball_1.PAD) / ball_1.CORE) * side;
            const m = 1 + a * a + b * b;
            rain[c] = (DEW + (0, grid_1.read)(cWet, WIDE, x / exports.EVERY, y / exports.EVERY)) / (m * Math.sqrt(m));
            range[c] = (0, rough_1.rangeOf)((0, grid_1.read)(cCrest, WIDE, x / exports.EVERY, y / exports.EVERY));
            // (A range has its height already: no rock rises under it.)
            lift[c] = (0, grid_1.read)(cLift, WIDE, x / exports.EVERY, y / exports.EVERY) * (1 - range[c]);
        }
    }
    (0, grid_1.calm)(h, g, by, ball_1.GROWS);
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        const [y0, y1] = [Math.max(0, y - 3) * ball_1.GROWS, Math.min(ball_1.GROWS - 1, y + 3) * ball_1.GROWS];
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const ex = g[y * ball_1.GROWS + Math.min(ball_1.GROWS - 1, x + 3)] - g[y * ball_1.GROWS + Math.max(0, x - 3)];
            const ey = g[y1 + x] - g[y0 + x];
            fall[y * ball_1.GROWS + x] = Math.sqrt(ex * ex + ey * ey) / 6;
        }
    }
    yield;
    /* 3. what the coarser land could not show: asked for at every second sample, and read smoothly between */
    seen.fill(NaN);
    const seenAt = (i, j) => {
        const k = j * WAS + i;
        if (Number.isNaN(seen[k])) {
            (0, tiles_1.facePoint)(f, a0 + ((i * 4 - ball_1.PAD) / ball_1.CORE) * side, b0 + ((j * 4 - ball_1.PAD) / ball_1.CORE) * side, P);
            seen[k] = (0, rough_1.ownHeight)(w, P[0], P[1], P[2], ball_1.SIZE[l - 1]);
        }
        return seen[k];
    };
    let floors = false;
    /** How much of each second sample is the floor of a sea that fell. */
    const floorOf = new Float32Array(w.seas === undefined ? 0 : HALF * HALF);
    const { lakes } = world;
    const levels = new Float32Array(lakes === null ? 0 : ball_1.GROWS * ball_1.GROWS);
    /** No floor of a shrunken sea stands higher than it lay. */
    const heldDown = () => {
        if (!floors)
            return;
        for (let y = 0; y < ball_1.GROWS; y += 1)
            for (let x = 0; x < ball_1.GROWS; x += 1) {
                const most = (0, grid_1.read)(top, HALF, x / 2, y / 2);
                if (g[y * ball_1.GROWS + x] > most)
                    g[y * ball_1.GROWS + x] = most;
            }
    };
    for (let v = 0; v < HALF; v += 1) {
        const y = Math.min(ball_1.GROWS - 1, v * 2);
        const [y0, y1] = [Math.max(0, y - HARD_BY) * ball_1.GROWS, Math.min(ball_1.GROWS - 1, y + HARD_BY) * ball_1.GROWS];
        for (let u = 0; u < HALF; u += 1) {
            const x = Math.min(ball_1.GROWS - 1, u * 2);
            const c = y * ball_1.GROWS + x;
            const [x0, x1] = [Math.max(0, x - HARD_BY), Math.min(ball_1.GROWS - 1, x + HARD_BY)];
            const wetter = g[c] <= 0;
            const shore = g[y0 + x0] <= 0 !== wetter || g[y0 + x1] <= 0 !== wetter || g[y1 + x0] <= 0 !== wetter || g[y1 + x1] <= 0 !== wetter;
            half[v * HALF + u] = (0, rough_1.roughAt)(w, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], l, s, ball_1.SIZE[l - 1], g[c], (0, grid_1.read)(cOwn, WIDE, (u * 2) / exports.EVERY, (v * 2) / exports.EVERY), shore, rimUp[c], range[c], fall[c], () => {
                // (Read smoothly between its samples.)
                const [i, j] = [u >> 1, v >> 1];
                const [p, q] = [(u & 1) / 2, (v & 1) / 2];
                const low = seenAt(i, j) * (1 - p) + (p === 0 ? 0 : seenAt(i + 1, j) * p);
                return q === 0 ? low : low * (1 - q) + (seenAt(i, j + 1) * (1 - p) + (p === 0 ? 0 : seenAt(i + 1, j + 1) * p)) * q;
            });
            top[v * HALF + u] = rough_1.ON_FLOOR[0] > 0 ? rough_1.ON_FLOOR[1] + FLOOR_OVER + SHORE_OVER * (1 - rough_1.ON_FLOOR[0]) : 9;
            if (rough_1.ON_FLOOR[0] > 0) {
                floors = true;
                floorOf[v * HALF + u] = rough_1.ON_FLOOR[0];
            }
        }
        if ((v & 15) === 15)
            yield;
    }
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1)
            g[y * ball_1.GROWS + x] += (0, grid_1.read)(half, HALF, x / 2, y / 2);
    heldDown();
    /** A lake's surface is a floor nothing cuts under; beside it the ground comes down to its shore, and is never lower. (`shore`: before the rain, when that ground is laid.) */
    const still = lakes === null ? null : new Float32Array(ball_1.GROWS * ball_1.GROWS).fill(-1);
    let surface = 0;
    if (lakes !== null && still !== null)
        for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
            if ((0, lakes_1.lakeAt)(w, lakes, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], s)) {
                still[c] = lakes_1.LAKE[0];
                surface = 1;
                levels[c] = lakes_1.LAKE[1];
                if (lakes_1.LAKE[0] > -0.45)
                    lift[c] = 0;
            }
    const atLakes = (shore) => {
        if (still === null || surface === 0)
            return;
        for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1) {
            const v = still[c];
            if (v <= -0.499)
                continue;
            const level = levels[c];
            if (v > 0)
                g[c] = level;
            else if (shore)
                g[c] = level + SHORE + Math.max(0, g[c] - level) * (0, grid_1.smooth)(0, 0.45, -v);
            else if (g[c] < level + rough_1.DRY)
                g[c] = level + rough_1.DRY;
        }
    };
    /** (Rivers run in at its level and out at it, whatever bed the coarser land gave them.) */
    const inLakes = () => {
        if (still !== null)
            for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
                if (still[c] > 0)
                    g[c] = levels[c];
    };
    atLakes(true);
    /* 4. the old rivers' beds, its doors, and rain */
    // (Every sample's own number, the same in every piece of this face that holds it.)
    const { id, rec, order, area } = way;
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1)
            id[y * ball_1.GROWS + x] = Math.imul(i * ball_1.CORE + x + 4096, 73856093) ^ Math.imul(j * ball_1.CORE + y + 4096, 19349663) ^ (f * 7 + l);
    const cell = s * s;
    const before = (0, coarse_1.coarseOf)(here, world, kept, parents);
    (0, tiles_1.facePoint)(f, a0 + side / 2, b0 + side / 2, P);
    const rim = (0, doors_1.makeRim)();
    const beds = (0, beds_1.bedsIn)(g, here, w, before, dx, P, rim);
    yield;
    (0, beds_1.bankIn)(g, beds, here, dx, range, fall);
    heldDown();
    yield;
    if (surface > 0)
        inLakes();
    first.set(g);
    // (The sea is what is sea to the whole world's land. A pool that only the finer coast has is a pond: its river runs on.)
    const { used: sea } = lines;
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const c = y * ball_1.GROWS + x;
            // (And the last water of a sea that shrank, however little it is.)
            sea[c] = g[c] <= 0 && ((0, grid_1.read)(cOwn, WIDE, x / exports.EVERY, y / exports.EVERY) <= 0 || (w.seas !== undefined && (0, seas_1.fallAt)(w.seas, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], false) && seas_1.FALLEN[1] > 0.5)) ? 1 : 0;
        }
    // (LANDS TOGETHER 2: and a water that has no part in the coarser land's sea is a pond too. Told by each piece for itself, a great river seen from above ended in one, a step farther down.)
    if (l > 1)
        onlySea(sea, before, at, old);
    const doors = (0, doors_1.openDoors)(rim, before, cell, inflow, out, sea);
    // (Over a lake that lies across the rim its water would run out anywhere: it leaves where its river does; and where a river comes in over the rim upon a lake and doesn't leave it there, its way out lies in the piece.)
    if (surface > 0 && still !== null) {
        const ways = rim.left.filter((k) => out[k] === 1 && still[k] > -0.499);
        const comes = rim.doors.some((d) => d.river && still[d.at] > 0);
        if (ways.length > 0 || comes)
            for (let k = 0; k < ball_1.GROWS; k += 1)
                for (const c of [k, (ball_1.GROWS - 1) * ball_1.GROWS + k, k * ball_1.GROWS, k * ball_1.GROWS + ball_1.GROWS - 1])
                    if (still[c] > 0 && sea[c] === 0)
                        out[c] = 0;
        for (const k of ways)
            out[k] = 1;
    }
    yield;
    yield* (0, rain_1.rainOn)(g, way, SOLVES[l], WORTH[l], dx, lift, range, fall, out, rain, inflow, old, () => {
        atLakes(false);
        (0, beds_1.heldIn)(g, beds);
        heldDown();
        if (surface > 0)
            inLakes();
    });
    // (Its shape: what the rain cut is eased, held to so much, and its beds opened into valleys. The old beds have the last word each time.)
    (0, rain_1.easeOver)(g, ball_1.GROWS, 2, old);
    (0, rain_1.heldTo)(g, first, l, range);
    (0, beds_1.heldIn)(g, beds);
    yield;
    (0, way_1.wayOver)(way, g, out, rain, inflow);
    (0, rain_1.fillUp)(way, g, l);
    (0, way_1.downhill)(way, g);
    yield;
    (0, way_1.share)(way, rain, inflow);
    yield;
    (0, rain_1.openValleys)(g, way, l, old, range, fall);
    (0, rain_1.heldTo)(g, first, l, range);
    (0, rain_1.easeOver)(g, ball_1.GROWS, 2, old);
    atLakes(false);
    (0, beds_1.heldIn)(g, beds, true);
    if (surface > 0)
        inLakes();
    yield;
    /* 5. its water, and how high each place stands over it */
    (0, way_1.wayOver)(way, g, out, rain, inflow);
    (0, rain_1.fillUp)(way, g, l);
    heldDown();
    (0, way_1.downhill)(way, g);
    yield;
    const stream = Math.max(6, (390 / dx / dx) * (l === 1 ? 3 : 1));
    const tall = old;
    for (let k = 0; k < way.count; k += 1) {
        const c = order[k];
        const r = rec[c];
        // (The rim is no water unless the parent says so.)
        to[c] = g[c] <= 0 ? 0 : area[c] >= stream ? g[c] : r < 0 ? g[c] - rimUp[c] : to[r];
        tall[c] = Math.max(0, g[c] - to[c]);
    }
    if (world.bare !== undefined)
        dryAll(cBare, cWet, w, cHeat, cCrest);
    const course = cBare.some((v) => v > 0) ? [] : null;
    (0, lines_1.linesOf)(lines, w, way, g, ([0, 7, 2.5][l] * 1300) / dx / dx, 2.6, at, s, ball_1.PAD - ball_1.BAND, course);
    yield;
    /* 5b. what is done to the finished land and read by no rain */
    // (No rock lies bare in a lake or by its shore, or its river would run out under it; nor in the mud of a dried sea: a river's cut ends at the old shore.)
    const bare = (x, y) => {
        const dry = (0, grid_1.read)(cBare, WIDE, x / exports.EVERY, y / exports.EVERY);
        if (dry <= 0)
            return dry;
        return dry * (surface > 0 && still !== null ? (0, grid_1.smooth)(0, 0.45, -still[y * ball_1.GROWS + x]) : 1) * (floors ? 1 - (0, grid_1.read)(floorOf, HALF, x / 2, y / 2) : 1);
    };
    const cutBy = course === null ? null : (0, canyon_1.cutIn)(g, way, cell, s, bare, course);
    yield;
    const shown = course === null || l < ball_1.FINEST ? null : (0, strata_1.shownIn)(w, g, cutBy, way, s, bare, (x, y) => (0, grid_1.read)(cTilt, WIDE, x / exports.EVERY, y / exports.EVERY));
    yield;
    /* 6. kept: its own ground and a little round it */
    const K2 = ball_1.KEEPS * ball_1.KEEPS;
    const p = { name, h: new Float32Array(K2), area: new Float32Array(K2), up: new Uint16Array(K2), rec: new Uint8Array(K2), line: new Int8Array(K2), great: new Int8Array(K2), broad: new Uint8Array(K2), heat: new Float32Array(exports.SKIES * exports.SKIES), wet: new Float32Array(exports.SKIES * exports.SKIES), doors, ...(cutBy === null ? {} : { cut: new Float32Array(K2) }), ...(shown === null ? {} : { shown: new Float32Array(K2) }) };
    const cut = ball_1.PAD - ball_1.EDGE;
    for (let y = 0; y < ball_1.KEEPS; y += 1) {
        for (let x = 0; x < ball_1.KEEPS; x += 1) {
            const c = (y + cut) * ball_1.GROWS + x + cut;
            const k = y * ball_1.KEEPS + x;
            p.h[k] = g[c];
            if (p.cut !== undefined && cutBy !== null)
                p.cut[k] = cutBy[c];
            if (p.shown !== undefined && shown !== null)
                p.shown[k] = shown[c];
            p.area[k] = area[c] * cell;
            p.up[k] = Math.min(65535, Math.floor(tall[c] * exports.UPS + 0.5));
            p.rec[k] = wayOut(rec[c] - c);
            p.line[k] = Math.floor((0, grid_1.clamp)(lines.all[c], -lines_1.REACH, 15) * exports.LINES + 0.5);
            p.broad[k] = Math.floor((0, grid_1.clamp)(lines.broad[c], 0, 7.9) * exports.BROADS + 0.5);
            p.great[k] = Math.floor((0, grid_1.clamp)(lines.great[c], -lines_1.REACH, 15) * exports.LINES + 0.5);
        }
    }
    const from = cut / exports.EVERY;
    for (let y = 0; y < exports.SKIES; y += 1) {
        for (let x = 0; x < exports.SKIES; x += 1) {
            p.heat[y * exports.SKIES + x] = cHeat[(y + from) * WIDE + x + from];
            p.wet[y * exports.SKIES + x] = cWet[(y + from) * WIDE + x + from];
        }
    }
    if (world.sky !== undefined)
        yield* (0, ice_1.iceOn)(w, p, here, world, kept, g, way, inflow, cHeat, WIDE, exports.EVERY);
    // (ICE comes after the beds and the cuts: where it lies, or has carved, no ledge is left, nor a river's narrow cut.)
    if (p.top !== undefined && (p.cut !== undefined || p.shown !== undefined))
        for (let k = 0; k < K2; k += 1) {
            const by = p.top[k] - p.h[k];
            const left = (0, grid_1.smooth)(ICE_TOUCHES, 0, by < 0 ? -by : by);
            if (p.cut !== undefined)
                p.cut[k] *= left;
            if (p.shown !== undefined)
                p.shown[k] *= left;
        }
    land.spare.push(work);
    kept.set(name, p);
    return p;
}
const TODO = new Int32Array(ball_1.GROWS * ball_1.GROWS);
/** Of what a piece takes for the sea, the waters no sample of which the coarser land has in its own: put out. `met` lent. */
function onlySea(sea, before, at, met) {
    met.fill(0);
    for (let s = 0; s < ball_1.GROWS * ball_1.GROWS; s += 1) {
        if (sea[s] === 0 || met[s] !== 0)
            continue;
        let is = false;
        let n = 1;
        TODO[0] = s;
        met[s] = 1;
        for (let k = 0; k < n; k += 1) {
            const c = TODO[k];
            if (!is && before.sea(before.of(at[c * 3], at[c * 3 + 1], at[c * 3 + 2])))
                is = true;
            const x = c % ball_1.GROWS;
            const y = (c - x) / ball_1.GROWS;
            for (let d = 0; d < 8; d += 1) {
                const [a, b] = [x + grid_1.DX[d], y + grid_1.DY[d]];
                if (a < 0 || b < 0 || a >= ball_1.GROWS || b >= ball_1.GROWS)
                    continue;
                const j = b * ball_1.GROWS + a;
                if (sea[j] === 0 || met[j] !== 0)
                    continue;
                met[j] = 1;
                TODO[n] = j;
                n += 1;
            }
        }
        if (!is)
            for (let k = 0; k < n; k += 1)
                sea[TODO[k]] = 0;
    }
}
/** How bare the rock lies at every eighth sample, by the wettest of it and those round it: rain between them is not missed. (`cBare`: 0 where there are no beds at all.) */
function dryAll(bare, wet, w, heat, crest) {
    for (let c = 0; c < bare.length; c += 1) {
        if (bare[c] <= 0)
            continue;
        const x = c % WIDE;
        const y = (c - x) / WIDE;
        let most = wet[c];
        for (let b = Math.max(0, y - 1); b <= Math.min(WIDE - 1, y + 1); b += 1)
            for (let a = Math.max(0, x - 1); a <= Math.min(WIDE - 1, x + 1); a += 1)
                if (wet[b * WIDE + a] > most)
                    most = wet[b * WIDE + a];
        bare[c] = (0, strata_1.bareAt)(w, most, heat[c], crest[c]);
    }
}
const wayOut = (step) => {
    for (let d = 0; d < 8; d += 1)
        if (step === grid_1.DX[d] + grid_1.DY[d] * ball_1.GROWS)
            return d;
    return 8;
};
/** All of a row of steps at once. */
function whole(steps) {
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
