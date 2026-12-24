"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.throughOf = exports.tintOf = exports.lightOf = exports.FARSKY = void 0;
exports.cellDirection = cellDirection;
exports.makeSky = makeSky;
exports.stepSky = stepSky;
exports.depthAt = depthAt;
/**
 * LIVING FARSKY part 3, FAR STARS BY PLACE (`LIVING-FARSKY.md`): the sky tells you where you are. In the disc the far stars make a band
 * along it, thickest toward the heart and gold there, blue-white specks along the arms; above the disc the band lies below and
 * overhead is thin; at the rim the outward half of the sky is nearly empty; in a void dwarf there are few anywhere; flying from
 * the edge to the middle the stars come up a few at a time until the sky is crowded. The FAR STARS slider goes.
 *
 * The stars stay what they are: fixed directions with their own tones. New: each has a RANK, its own seeded number 0 to 1, and a
 * small TABLE says how much galaxy lies each way from where the camera is (the field's `stars` summed along the line in twelve
 * steps, each 1.35 times the last, out to 2.5 R, and the share of that sum that is young gas). A star's light is aimed at
 * `smooth((depth x gain x share - rank) / soft)`: out under its rank: so the sky fills from the brightest directions out, never at
 * random, and the same star is out in the same place for everyone.
 *
 * PURE: no clock, no Math.random, no browser. The sim's far-star loop (`sim.ts`, STARFIELD's) reads `lightOf` and `tintOf` a star
 * and calls `stepSky` once a picture; at rest nothing is worked. The table is made again when the camera has moved a little
 * (a few directions a picture), and each star's light goes toward its aim by at most `ease` a picture, so nothing pops while you fly.
 */
const universe_1 = require("./universe");
/** Every number the sky is made of, in one place. */
exports.FARSKY = {
    /** How many of the far stars the sky lights (they are the first of the sim's, and each has a direction of its own): the most the sim draws is `most` of those in view. */
    stars: 7200,
    most: 1400,
    /** The table: a cube's six faces, `cells` by `cells` a face (384 directions). */
    cells: 8,
    /** The line sum: `steps` of each `growth` times the last, out to `reach` radii of the galaxy. */
    steps: 12,
    growth: 1.35,
    reach: 2.5,
    /** `depth` is the line sum over this many of a spiral's radii (`reference`, units: in units, so a small galaxy is thinner in stars, not just smaller): 1 is about the line from the edge through the heart. */
    norm: 0.2,
    reference: 2200,
    /** A smaller galaxy is thinner in stars than its size says: the line sum is also scaled by (radius / reference) to this power. */
    small: 0.75,
    /** The depth is bent by this power (over 1: a thin line through the disc, the sky off the plane, falls away faster than a long one along it). */
    curve: 1.4,
    /** A star's light: `smooth((depth x gain x share - rank) / soft)`: out under its rank, full `soft` above. */
    gain: 1.6,
    soft: 0.12,
    /** The table is made again when the camera has moved this many radii, `perPicture` directions a picture; a star's light moves at most `ease` (and its tint that share of the way) a picture. */
    remake: 0.04,
    perPicture: 48,
    ease: 0.15,
    /** The light is gone from this part of the pull-back (the sim's `wave`) to that: from outside the portrait's own grains are the stars. */
    outFrom: 0.35,
    outTo: 0.7,
    /** Heat: the young share of the line (0.35 or more is all young) moves a star `tint` of the heat list (old: toward gold; young: toward blue-white). */
    young: 0.35,
    tint: 1,
    /** NIGHT SKY: close to a star the eye makes out this many more, whichever way it looks (a share of them all, in a spiral of `reference` size; fewer in a small galaxy). */
    nightMore: 0.85,
    /** Lit gas in front of a star (the line's gas, over the galaxy's radius): this much or more is all of it (`twinkle.ts`'s gas light 1). A spiral's arm sky runs from about a fifth of it to nearly all; a giant has next to none. */
    gasFull: 0.08,
};
const FACES = 6;
const SIDE = exports.FARSKY.cells;
const TABLE = FACES * SIDE * SIDE;
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** The unit direction of cell (`face`, `iu`, `iv`) of the table. */
function cellDirection(face, iu, iv, out) {
    const u = ((iu + 0.5) / SIDE) * 2 - 1;
    const v = ((iv + 0.5) / SIDE) * 2 - 1;
    let x = 0;
    let y = 0;
    let z = 0;
    if (face === 0)
        [x, y, z] = [1, v, -u];
    else if (face === 1)
        [x, y, z] = [-1, v, u];
    else if (face === 2)
        [x, y, z] = [u, 1, -v];
    else if (face === 3)
        [x, y, z] = [u, -1, v];
    else if (face === 4)
        [x, y, z] = [u, v, 1];
    else
        [x, y, z] = [-u, v, -1];
    const l = Math.hypot(x, y, z);
    out[0] = x / l;
    out[1] = y / l;
    out[2] = z / l;
    return out;
}
/** A direction's face and its (u, v) on it, in -1..1. */
function faceOf(x, y, z, out = { face: 0, u: 0, v: 0 }) {
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const az = Math.abs(z);
    const put = (face, u, v) => {
        out.face = face;
        out.u = u;
        out.v = v;
        return out;
    };
    if (ax >= ay && ax >= az)
        return x > 0 ? put(0, -z / ax, y / ax) : put(1, z / ax, y / ax);
    if (ay >= az)
        return y > 0 ? put(2, x / ay, -z / ay) : put(3, x / ay, z / ay);
    return z > 0 ? put(4, x / az, y / az) : put(5, -x / az, y / az);
}
/**
 * The sky for `count` far stars whose unit directions are `dirs` (x, y, z a star): their ranks from `seed`, and where each
 * reads the table. Nothing is lit until the first `stepSky`.
 */
function makeSky(seed, dirs, count) {
    const random = (0, universe_1.seeded)((seed ^ 0x5a17c0de) >>> 0);
    const rank = new Float32Array(count);
    const cell = new Uint16Array(count * 4);
    const weight = new Float32Array(count * 4);
    for (let n = 0; n < count; n += 1) {
        rank[n] = random();
        const { face, u, v } = faceOf(dirs[n * 3], dirs[n * 3 + 1], dirs[n * 3 + 2]);
        // Bilinear between the four cell middles round it, kept on its face (a seam is as smooth as the field).
        const gu = Math.max(0, Math.min(SIDE - 1, ((u + 1) / 2) * SIDE - 0.5));
        const gv = Math.max(0, Math.min(SIDE - 1, ((v + 1) / 2) * SIDE - 0.5));
        const iu = Math.min(SIDE - 2, Math.floor(gu));
        const iv = Math.min(SIDE - 2, Math.floor(gv));
        const fu = gu - iu;
        const fv = gv - iv;
        const base = face * SIDE * SIDE;
        const at = (a, b) => base + b * SIDE + a;
        cell[n * 4] = at(iu, iv);
        cell[n * 4 + 1] = at(iu + 1, iv);
        cell[n * 4 + 2] = at(iu, iv + 1);
        cell[n * 4 + 3] = at(iu + 1, iv + 1);
        weight[n * 4] = (1 - fu) * (1 - fv);
        weight[n * 4 + 1] = fu * (1 - fv);
        weight[n * 4 + 2] = (1 - fu) * fv;
        weight[n * 4 + 3] = fu * fv;
    }
    return {
        count,
        rank,
        cell,
        weight,
        depth: new Float32Array(TABLE),
        young: new Float32Array(TABLE),
        gas: new Float32Array(TABLE),
        shownGas: new Float32Array(TABLE),
        through: new Float32Array(count),
        shownDepth: new Float32Array(TABLE),
        shownYoung: new Float32Array(TABLE),
        light: new Float32Array(count),
        tint: new Float32Array(count),
        field: null,
        anchor: null,
        cursor: TABLE,
        share: -1,
        ceil: -1,
        fade: -1,
        night: 0,
        lit: 0,
        moving: false,
        makes: 0,
    };
}
const DIR = new Float64Array(3);
const SCRATCH = { stars: 0, young: 0, gas: 0 };
/** How much galaxy lies each way from (`x`, `y`, `z`), for cells `from` to `to` (exclusive) of the table: the line sum and its young share. */
function makeCells(sky, x, y, z, radius, field, from, to) {
    const scale = (radius / exports.FARSKY.reference) ** exports.FARSKY.small;
    const first = (exports.FARSKY.reach * radius * (exports.FARSKY.growth - 1)) / (exports.FARSKY.growth ** exports.FARSKY.steps - 1);
    for (let c = from; c < to; c += 1) {
        const face = Math.floor(c / (SIDE * SIDE));
        const rest = c % (SIDE * SIDE);
        cellDirection(face, rest % SIDE, Math.floor(rest / SIDE), DIR);
        let at = 0;
        let len = first;
        let sum = 0;
        let young = 0;
        let gas = 0;
        for (let s = 0; s < exports.FARSKY.steps; s += 1) {
            const mid = at + len / 2;
            const f = field.at(x + DIR[0] * mid, y + DIR[1] * mid, z + DIR[2] * mid, SCRATCH, 'sky');
            sum += f.stars * len;
            young += f.stars * f.young * len;
            gas += (f.gas ?? 0) * len;
            at += len;
            len *= exports.FARSKY.growth;
        }
        sky.depth[c] = clamp01((sum / (exports.FARSKY.norm * exports.FARSKY.reference)) * scale) ** exports.FARSKY.curve;
        sky.young[c] = sum > 1e-9 ? young / sum : 0;
        sky.gas[c] = clamp01(gas / (exports.FARSKY.gasFull * radius));
    }
}
const STARS_A_TIME = 512;
/** Moves the light and the tint of the stars `from` to `to` on; twice how many are lit, and one more if any is still on its way. */
function stepStars(sky, from, to, more, share, ceil, fade, snap) {
    let lit = 0;
    let moving = false;
    const { weight, cell, shownDepth, shownYoung, shownGas, through, rank, light: lights, tint: tints } = sky;
    for (let n = from, i = from * 4; n < to; n += 1, i += 4) {
        const w0 = weight[i], w1 = weight[i + 1], w2 = weight[i + 2], w3 = weight[i + 3];
        const c0 = cell[i], c1 = cell[i + 1], c2 = cell[i + 2], c3 = cell[i + 3];
        const depth = w0 * shownDepth[c0] + w1 * shownDepth[c1] + w2 * shownDepth[c2] + w3 * shownDepth[c3];
        const young = w0 * shownYoung[c0] + w1 * shownYoung[c1] + w2 * shownYoung[c2] + w3 * shownYoung[c3];
        through[n] = w0 * shownGas[c0] + w1 * shownGas[c1] + w2 * shownGas[c2] + w3 * shownGas[c3];
        const own = rank[n];
        const over = ((depth * exports.FARSKY.gain + more) * share - own) / exports.FARSKY.soft;
        const aim = own > ceil || over <= 0 ? 0 : fade * (over >= 1 ? 1 : over * over * (3 - 2 * over));
        const tint = exports.FARSKY.tint * (0.5 - clamp01(young / exports.FARSKY.young));
        if (snap) {
            lights[n] = aim;
            tints[n] = tint;
        }
        else {
            const was = lights[n];
            const d = aim - was;
            if (d !== 0) {
                // (Stored as a float32: within a hair of its aim it is there.)
                if (d < 1e-4 && d > -1e-4)
                    lights[n] = aim;
                else {
                    lights[n] = was + (d > exports.FARSKY.ease ? exports.FARSKY.ease : d < -exports.FARSKY.ease ? -exports.FARSKY.ease : d);
                    moving = true;
                }
            }
            const had = tints[n];
            if (had !== tint) {
                const to = Math.fround(had + (tint - had) * exports.FARSKY.ease);
                if (Math.abs(tint - to) > 1e-3) {
                    tints[n] = to;
                    moving = true;
                }
                else
                    tints[n] = tint;
            }
        }
        if (lights[n] > 0)
            lit += 1;
    }
    return lit * 2 + (moving ? 1 : 0);
}
/**
 * One picture. Makes the table again when the camera has moved `remake` radii (`perPicture` directions a picture), and moves every
 * star's light toward its aim by at most `ease`. Returns true when any light or tint changed. At rest (the table made, every light
 * at its aim, the share and the fade the same) it works nothing and returns false.
 */
function stepSky(sky, input) {
    const { x, y, z, radius, field, share, outside } = input;
    const ceil = input.ceil ?? 1;
    const night = input.night ?? 0;
    const more = night * exports.FARSKY.nightMore * Math.min(1, (radius / exports.FARSKY.reference) ** exports.FARSKY.small);
    const snap = sky.anchor === null || input.snap === true;
    let made = false;
    const changed = sky.field !== field;
    sky.field = field;
    if (snap) {
        makeCells(sky, x, y, z, radius, field, 0, TABLE);
        sky.anchor = { x, y, z };
        sky.cursor = TABLE;
        sky.makes += 1;
        made = true;
    }
    else {
        if (sky.cursor >= TABLE && (changed || Math.hypot(x - sky.anchor.x, y - sky.anchor.y, z - sky.anchor.z) >= exports.FARSKY.remake * radius)) {
            sky.anchor = { x, y, z };
            sky.cursor = 0;
            sky.makes += 1;
        }
        if (sky.cursor < TABLE) {
            const to = Math.min(TABLE, sky.cursor + exports.FARSKY.perPicture);
            makeCells(sky, x, y, z, radius, field, sky.cursor, to);
            sky.cursor = to;
            made = true;
        }
    }
    // What is shown eases toward the table by `ease` a picture (a star's light cannot jump when a cell is made again).
    let easing = false;
    if (snap) {
        sky.shownDepth.set(sky.depth);
        sky.shownYoung.set(sky.young);
        sky.shownGas.set(sky.gas);
    }
    else {
        for (let c = 0; c < TABLE; c += 1) {
            const dd = sky.depth[c] - sky.shownDepth[c];
            const dy = sky.young[c] - sky.shownYoung[c];
            if (Math.abs(dd) > 1e-4) {
                sky.shownDepth[c] += dd * exports.FARSKY.ease;
                easing = true;
            }
            else
                sky.shownDepth[c] = sky.depth[c];
            if (Math.abs(dy) > 1e-4) {
                sky.shownYoung[c] += dy * exports.FARSKY.ease;
                easing = true;
            }
            else
                sky.shownYoung[c] = sky.young[c];
            const dg = sky.gas[c] - sky.shownGas[c];
            if (Math.abs(dg) > 1e-4) {
                sky.shownGas[c] += dg * exports.FARSKY.ease;
                easing = true;
            }
            else
                sky.shownGas[c] = sky.gas[c];
        }
    }
    const fade = 1 - smooth(exports.FARSKY.outFrom, exports.FARSKY.outTo, outside);
    if (!made && !easing && !sky.moving && share === sky.share && ceil === sky.ceil && fade === sky.fade && night === sky.night)
        return false;
    sky.night = night;
    sky.share = share;
    sky.ceil = ceil;
    sky.fade = fade;
    let lit = 0;
    let moving = easing;
    // (Seven thousand of them a picture: so many at a time, by a function that is made fast once and stays so.)
    for (let n = 0; n < sky.count; n += STARS_A_TIME) {
        const did = stepStars(sky, n, Math.min(sky.count, n + STARS_A_TIME), more, share, ceil, fade, snap);
        lit += did >> 1;
        if ((did & 1) === 1)
            moving = true;
    }
    sky.lit = lit;
    sky.moving = moving;
    return true;
}
/** NIGHT SKY: how much of the galaxy lies that way (a way, one long), 0 to 1, as shown now. */
const AT_FACE = { face: 0, u: 0, v: 0 };
function depthAt(sky, x, y, z) {
    const { face, u, v } = faceOf(x, y, z, AT_FACE);
    const gu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5));
    const gv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
    const iu = Math.floor(gu);
    const iv = Math.floor(gv);
    const fu = gu - iu;
    const fv = gv - iv;
    const at = face * SIDE * SIDE + iv * SIDE + iu;
    const t = sky.shownDepth;
    return (t[at] * (1 - fu) + t[at + 1] * fu) * (1 - fv) + (t[at + SIDE] * (1 - fu) + t[at + SIDE + 1] * fu) * fv;
}
/** A star's light, 0 (out) to 1. */
const lightOf = (sky, n) => sky.light[n];
exports.lightOf = lightOf;
/** A star's tint: add it to its place (0 to 1) in the heat list, clamped (old: positive, toward gold; young: negative, toward blue-white). */
const tintOf = (sky, n) => sky.tint[n];
exports.tintOf = tintOf;
/** The lit gas in front of a star, 0 (clear space) to 1. */
const throughOf = (sky, n) => sky.through[n];
exports.throughOf = throughOf;
