"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WALLS_FROM = exports.strawOf = exports.whiteWithin = exports.cutWithin = exports.BESIDE = exports.hangsWithin = exports.digsAt = exports.SOIL_BESIDE = exports.WALL_SLOPE = exports.soilWithin = exports.steepWithin = exports.WATERS = exports.smooth = exports.RAST = exports.HALO = void 0;
exports.cutOf = cutOf;
exports.leadsOf = leadsOf;
exports.wetnessOf = wetnessOf;
exports.wallsOf = wallsOf;
/**
 * THE LAND'S RECORD: the causes. For every sample of a square, how far each kind of ground leads there, told by the land itself (how steep, how cold, a hollow or a rib, sun or shade, a river's flat); `shares.ts` deals the parent's shares out by it.
 *
 * Two sorts of lead. ROCK, SCREE and SNOW are told outright, as odds: how much of such a sample is steeper than soil can lie on once it is grown (`steep-table.ts`, measured), how much of it stays white. All others only say where in the parent's sample a kind
 * would rather be; whether there is wood or grass at all was said by the coarsest level, once, and nobody below asks again.
 */
const shares_1 = require("./shares");
const steep_table_1 = require("./steep-table");
/** Samples of land known past the square: the shares' own reach, and four more to see a hollow by. */
exports.HALO = shares_1.REACH + 4;
exports.RAST = 128 + 2 * exports.HALO;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
exports.smooth = smooth;
/** Which row of the table a sample reads: no river of note in it, one that drains 40 square kilometres, one that drains a thousand. */
exports.WATERS = [0, 4e7, 1e9];
const within = (T, l, g, cut) => {
    const R = T[clamp(l, 2, 7) - 2][cut], x = clamp(((Math.log(Math.max(1e-6, g)) - Math.log(steep_table_1.STEEP_FROM)) / (Math.log(steep_table_1.STEEP_TO) - Math.log(steep_table_1.STEEP_FROM))) * (steep_table_1.STEEP_BINS - 1), 0, steep_table_1.STEEP_BINS - 1.0001), a = Math.floor(x);
    return R[a] + (R[a + 1] - R[a]) * (x - a);
};
/** How much of a sample of level `l`, slope `g` and water `cut` (0 to 2) is bare rock, and how much bare soil, once it is grown to the finest. */
const steepWithin = (l, g, cut = 0) => within(steep_table_1.ROCKS, l, g, cut);
exports.steepWithin = steepWithin;
const soilWithin = (l, g, cut = 0) => within(steep_table_1.SOILS, l, g, cut);
exports.soilWithin = soilWithin;
/** How steep the walls of a cut stand, metres to a metre. */
exports.WALL_SLOPE = 0.62;
/** For a part of rock beside a river, how much bare soil. */
exports.SOIL_BESIDE = 0.7;
/** THE LEVEL THAT DIGS A RIVER: the first whose samples have it as a line (thirty of them drain into it). What a river's cut is like is told there, once, and every level under it says the same. */
const digsAt = (water, stepOf) => { for (let l = 2; l < 7; l += 1)
    if (water >= 30 * stepOf(l) ** 2)
        return l; return 7; };
exports.digsAt = digsAt;
/** How much of it is too steep to be grazed or to burn: wood hangs there under a grassland's climate as well, a little more where it is turned from the sun (`shade`, over nought). */
const hangsWithin = (l, g, cut = 0, shade = 0) => within(steep_table_1.HANGS, l, g * (1 + 0.25 * Math.max(0, shade)), cut);
exports.hangsWithin = hangsWithin;
const dug = (T, l, g) => {
    const x = Math.log(clamp(g, steep_table_1.DUG_SLOPES[0], steep_table_1.DUG_SLOPES[steep_table_1.DUG_SLOPES.length - 1]));
    let k = 0;
    while (k < steep_table_1.DUG_SLOPES.length - 2 && x > Math.log(steep_table_1.DUG_SLOPES[k + 1]))
        k += 1;
    const a = Math.log(steep_table_1.DUG_SLOPES[k]), t = (x - a) / (Math.log(steep_table_1.DUG_SLOPES[k + 1]) - a), R = T[clamp(l, 2, 4) - 2];
    return R[k] + (R[k + 1] - R[k]) * t;
};
/** A river's cut, by the level `l` that digs it and that land's slope `g` there (measured: `DUG`): how deep it lies under the land beside it once all is grown, how wide its cut is from rim to rim (metres), and how much of the ground within `BESIDE` of it is bare rock. */
exports.BESIDE = 200;
function cutOf(l, g) { const deep = dug(steep_table_1.DUG, l, g); return { deep, wide: (2 * deep) / exports.WALL_SLOPE, bare: dug(steep_table_1.DUG_BARE, l, g) }; }
/** How deep the deepest cut in a sample goes under its mean, metres; nought from level 6 on, where cuts are heights. */
const cutWithin = (l, g, cut = 0) => (l > 5 ? 0 : within(steep_table_1.CUTS, l, g, cut));
exports.cutWithin = cutWithin;
/** How much of it stays white the year round: `colder` degrees under the line where snow stays. The finer land in it stands higher and lower than its mean: some, and more on a slope. */
const whiteWithin = (colder, g, step) => 1 / (1 + Math.exp(clamp(-colder / (0.45 + 0.0065 * 0.35 * Math.min(1, g) * Math.min(step, 7000)), -30, 30)));
exports.whiteWithin = whiteWithin;
/**
 * GREEN OR YELLOW GOES BY WATER, NOT BY WARMTH: how much of a grassland is straw, 0 to 1. `falls`: rain against what this warmth could drink; two thirds of that is the usual border of the dry lands on a map, and grass turns to straw
 * within some twentieth of it. Asked in one place only, by the first level to say who lives there; the ball is its sum and all others are dealt from it.
 */
const strawOf = (rain, degrees) => { const falls = (2.9 * rain) / (0.3 + 0.05 * clamp(degrees, 3, 30)), water = falls / (1 + falls); return 1 - (0, exports.smooth)(0.35, 0.45, water); };
exports.strawOf = strawOf;
const odds = (p) => Math.log((p + 1e-5) / (1 - p + 1e-5));
/** A lead that can't run away: near nought itself, never over `most`. */
const held = (v, most) => most * Math.tanh(v / most);
/** `where`: only there (`mixed`). */
function leadsOf(o, where = null) {
    const { l, step, h, up } = o, out = new Float32Array(shares_1.WIDE * shares_1.WIDE * shares_1.LAND_KINDS), wants = new Float32Array(shares_1.WIDE * shares_1.WIDE);
    for (let y = 0; y < shares_1.WIDE; y += 1)
        for (let x = 0; x < shares_1.WIDE; x += 1) {
            const w = y * shares_1.WIDE + x, c = (y + 4) * exports.RAST + x + 4, k = w * shares_1.LAND_KINDS;
            if (where !== null && where[w] === 0)
                continue;
            const gx = (h[c + 1] - h[c - 1]) / (2 * step), gy = (h[c + exports.RAST] - h[c - exports.RAST]) / (2 * step), g = Math.sqrt(gx * gx + gy * gy);
            const round = (h[c + 3] + h[c - 3] + h[c + 3 * exports.RAST] + h[c - 3 * exports.RAST]) / 4 - h[c], dip = Math.tanh(round / (step * 0.18)), shade = clamp(-(gx * (o.pole[0] + o.pole[2] * (x - shares_1.REACH) + o.pole[4] * (y - shares_1.REACH)) + gy * (o.pole[1] + o.pole[3] * (x - shares_1.REACH) + o.pole[5] * (y - shares_1.REACH))) * 4, -1, 1), low = 1 - (0, exports.smooth)(1, 26, up[c]), flat = o.flat[w], heat = o.heat[w];
            const white = (0, exports.whiteWithin)(-9 - heat + 1.5 * shade * (0, exports.smooth)(0.03, 0.2, g), g, step), rock = Math.min(0.9, (0, exports.steepWithin)(l, g, o.cut[w]) + o.gorge[w]) * (1 - 0.7 * white), soil = Math.min(0.9, (0, exports.soilWithin)(l, g, o.cut[w]) + exports.SOIL_BESIDE * o.gorge[w]) * (1 - white);
            out[k + shares_1.K.ROCK] = odds(clamp(rock - 0.25 * Math.max(0, dip) * rock, 0, 0.999));
            out[k + shares_1.K.SCREE] = out[k + shares_1.K.ROCK] - 0.7;
            out[k + shares_1.K.SOIL] = odds(clamp(soil, 0, 0.999));
            out[k + shares_1.K.SNOW] = odds(white);
            out[k + shares_1.K.ICE] = 0;
            // A wood keeps to slopes, hollows and shade, off the river's flat, and where the soil is better or no fire was; the more a level can hold, the plainer.
            wants[w] = 0.5 * (0, exports.smooth)(0.05, 0.4, g) + 0.12 * low * (1 - (0, exports.smooth)(0.02, 0.1, g)) - 0.75 * (1 - (0, exports.smooth)(0.55, 1.05, flat)) + 0.12 * dip + 0.07 * shade * (0, exports.smooth)(0.02, 0.15, g) + o.soil[w];
            out[k + shares_1.K.BROAD] = held(0.12 * (heat - 7), 2);
            out[k + shares_1.K.NEEDLE] = -out[k + shares_1.K.BROAD];
            out[k + shares_1.K.STRAW] = held(-0.9 * dip - 0.5 * shade - 0.8 * low - 1.2 * o.soil[w], 2);
            out[k + shares_1.K.MARSH] = held(3 * (1 - (0, exports.smooth)(0.05, 0.3, flat)) + 1.6 * low + 1.2 * dip - 12 * g, 5);
            out[k + shares_1.K.MOSS] = held(-0.35 * (heat + 2), 3);
        }
    // (AN EDGE IS AS WIDE AS A SAMPLE: where the reasons change from one sample to the next, the sample they change on holds some of both. Told more surely than that, an edge could only lie on the lines between the parent's samples.)
    for (let y = 0; y < shares_1.WIDE; y += 1)
        for (let x = 0; x < shares_1.WIDE; x += 1) {
            const w = y * shares_1.WIDE + x;
            if (where !== null && where[w] === 0)
                continue;
            const a = x > 0 ? 1 : 0, b = x < shares_1.WIDE - 1 ? 1 : 0, c = y > 0 ? shares_1.WIDE : 0, d = y < shares_1.WIDE - 1 ? shares_1.WIDE : 0, over = Math.hypot((wants[w + b] - wants[w - a]) / (a + b), (wants[w + d] - wants[w - c]) / ((c + d) / shares_1.WIDE)), lead = held((4 * wants[w]) / Math.max(1.33 * o.soft, 1.4 * over), 5);
            out[w * shares_1.LAND_KINDS + shares_1.K.BROAD] += lead;
            out[w * shares_1.LAND_KINDS + shares_1.K.NEEDLE] += lead;
        }
    // (Rounded, so that the last places of a sum, which two neighbours reckon each in its own way, never tip a sixteenth.)
    for (let k = 0; k < out.length; k += 1)
        out[k] = Math.round(out[k] * 512) / 512;
    return out;
}
/**
 * HOW WET THE GROUND IS, 0 to 1, by METRE's own sum (metre/field.ts and make.ts: what drains through, a river's flat near its water, less where the sun dries it, more where it rains), so that a meadow is straw and sedge in the same places from above.
 * `water`: square metres that drain through a sample; above 6 m a sample that says nothing of a hillside, and what drains through a common one is taken, on ground a little rougher than its mean. `faces`: how steeply it climbs toward its own pole; `far`: 0 on the line, 1 a good way from it.
 */
function wetnessOf(l, water, g, faces, far, floor, up, rain) {
    const soak = 0.75 * clamp(((l >= 7 ? Math.sqrt(water) : 6.5) / (10 + 260 * (l >= 7 ? g : g + 0.04))) * 1.1, 0, 1), near = floor && l >= 6 ? 0.95 * clamp(1.15 - (up + 0.75) / 1.25, 0, 1) : 0, sun = clamp(((1 + faces * 1.15 * far) / Math.sqrt(1 + g * g)) * 0.5, 0, 1);
    return clamp(Math.max(soak, near) + 0.34 - (sun - 0.42) * 1.15 + 0.36 * (rain - 0.4), 0, 1);
}
/** A sample of which so much is bare by its own height is a WALL: from 97 m a sample down, where a slope is the land's own and no mean of a hill and a valley. */
const WALL = 0.05;
/** ...and one of which so much is too steep to graze carries its wood by itself. */
const HANG = 0.25;
exports.WALLS_FROM = 5;
/** `alive` (WIDE by WIDE): how much of the ground round a sample is living land by the parent, 0 to 1. Rock, bare soil, broadleaf and needle wood, one after another. */
function wallsOf(o, alive = null) {
    if (o.l < exports.WALLS_FROM)
        return null;
    const n = shares_1.WIDE * shares_1.WIDE, out = new Uint8Array(4 * n);
    for (let y = 0; y < shares_1.WIDE; y += 1)
        for (let x = 0; x < shares_1.WIDE; x += 1) {
            const w = y * shares_1.WIDE + x, c = (y + 4) * exports.RAST + x + 4, gx = (o.h[c + 1] - o.h[c - 1]) / (2 * o.step), gy = (o.h[c + exports.RAST] - o.h[c - exports.RAST]) / (2 * o.step), g = Math.sqrt(gx * gx + gy * gy), white = g > 0.95 ? 0 : (0, exports.whiteWithin)(-9 - o.heat[w], g, o.step), rock = (0, exports.steepWithin)(o.l, g, o.cut[w]) * (1 - 0.7 * white), soil = (0, exports.soilWithin)(o.l, g, o.cut[w]) * (1 - white);
            if (rock + soil >= WALL) {
                out[w] = Math.round(rock * shares_1.WHOLE);
                out[n + w] = Math.round(soil * shares_1.WHOLE);
            }
            // (Wood hangs on what is steep and not bare, off the flat a river has worn.)
            if (alive !== null && alive[w] > 0) {
                const shade = clamp(-(gx * (o.pole[0] + o.pole[2] * (x - shares_1.REACH) + o.pole[4] * (y - shares_1.REACH)) + gy * (o.pole[1] + o.pole[3] * (x - shares_1.REACH) + o.pole[5] * (y - shares_1.REACH))) * 4, -1, 1), hill = o.l < 7 ? g : Math.hypot(o.h[c + 4] - o.h[c - 4], o.h[c + 4 * exports.RAST] - o.h[c - 4 * exports.RAST]) / (8 * o.step), /* (6 m of it can be a bump; it is the hillside that is too steep) */ hangs = (0, exports.hangsWithin)(o.l, hill, o.cut[w], shade) * alive[w] * (1 - white) * (0, exports.smooth)(0.55, 1.05, o.flat[w]);
                if (hangs >= HANG)
                    out[(o.heat[w] < 7 ? 3 * n : 2 * n) + w] = Math.floor(hangs * (shares_1.WHOLE - out[w] - out[n + w]));
            }
        }
    return out;
}
