"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainShare = exports.mainSun = exports.LIT = exports.bothHigh = exports.secondLit = exports.secondHigh = exports.firstHigh = exports.skyInTwo = exports.TWO_INK = exports.LIGHTS = exports.SIDES = void 0;
exports.eyeOf = eyeOf;
exports.lightOf = lightOf;
exports.twoFrame = twoFrame;
exports.inTwo = inTwo;
exports.levelLit = levelLit;
exports.bothLit = bothLit;
exports.levelTone = levelTone;
exports.glowWay = glowWay;
/**
 * SECOND SUNS, from the ground (Luke, 2026-12-12: "imagine tattoine with two suns"): the light of a world's other sun on its land, its sea,
 * its clouds and its air, for `globe.ts`. (A world of one sun asks nothing here.)
 *
 * What `globe.ts` draws goes by one height of the sun. With two that is the height of whichever is higher (`bothHigh`), a slope is lit by each from where it
 * stands (`bothLit`), and what the second gives in colour, and what is lost where only the dimmer one shines, is laid over the drawn ground after
 * (`side`, `level`, `light` a sample, then `TWO_INK` a cell), off the ground's own samples, so it lies as still on the land as the land does.
 */
const engine_1 = require("../../engine");
const globe_1 = require("./globe");
/** How much of a sun's own colour its light gives what it falls on: ground, and sky. */
const GROUND_TINT = 0.85;
const SKY_TINT = 1;
/** Steps of colour from the first sun's light to the second's, and of brightness: too small to be seen as lines across a plain. */
exports.SIDES = 12;
exports.LIGHTS = 64;
/** Under this brightness (`eyeOf`) a sun's day comes up out of the night, not at once. */
const WHOLE_LIT = 0.5;
const UNDER = -1;
/** How bright a day by a sun of `lit` is to somebody standing in it: the eye opens to a dim one, so its ground can be read; from nothing it comes evenly. */
function eyeOf(lit) {
    const t = lit <= 0 ? 0 : lit >= 0.1 ? 1 : lit / 0.1;
    return Math.max(0, lit) ** 0.35 * t * t * (3 - 2 * t);
}
let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; // toward each, in the planet's frame
let lx = 0, ly = 0, lz = 0, mx = 0, my = 0, mz = 0; // and in the facing one
let lit1 = 1, lit2 = 0;
let groundTint = GROUND_TINT;
/** The second sun's light against the first's, in red, green and blue: as bright, another colour. */
const HUE = new Float64Array(3);
/** Of 256, in red, green and blue: a drawn cell's colour in the light of a side (0 the first sun's to SIDES the second's) and a brightness (0 to LIGHTS). */
exports.TWO_INK = new Uint16Array((exports.SIDES + 1) * (exports.LIGHTS + 1) * 3);
const luma = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
/**
 * The light of a sun by its heat, in red, green and blue against our own sun's (heat 0.4): a glowing body's, with what the eye does not get used to (docs/lanes/new-ground/FITS.md, part 8, LIGHT; in linear light).
 * The hotter sun of two is always the bluer: by their dyes a yellow one's light over a red one's came out green, for the yellow dye has less blue in it than the red.
 */
const LIGHT_AT = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1];
const LIGHT_BY = [
    [1.57, 1.39, 1.21, 1.13, 1.1, 1.05, 1, 0.96, 0.93, 0.9, 0.88, 0.84],
    [0.87, 0.92, 0.97, 0.98, 0.99, 1, 1, 1, 1, 1.01, 1.01, 1.01],
    [0.61, 0.66, 0.71, 0.76, 0.81, 0.91, 1, 1.09, 1.16, 1.24, 1.3, 1.41],
];
function lightOf(heat) {
    const h = Math.max(0, Math.min(1, heat));
    let k = 0;
    while (k < LIGHT_AT.length - 2 && h > LIGHT_AT[k + 1])
        k += 1;
    const t = (h - LIGHT_AT[k]) / (LIGHT_AT[k + 1] - LIGHT_AT[k]);
    const at = (row) => row[k] + (row[k + 1] - row[k]) * t;
    return [at(LIGHT_BY[0]), at(LIGHT_BY[1]), at(LIGHT_BY[2])];
}
/** What the second sun's light is times the first's, in the picture's own red, green and blue. */
function against(s, ink1) {
    if (s.heats === undefined) {
        const of = (c, k) => ((c >>> k) & 255) + 40;
        return [of(s.ink, 0) / of(ink1, 0), of(s.ink, 8) / of(ink1, 8), of(s.ink, 16) / of(ink1, 16)];
    }
    const [a, b] = [lightOf(s.heats[0]), lightOf(s.heats[1])];
    return [(b[0] / a[0]) ** (1 / 2.2), (b[1] / a[1]) ** (1 / 2.2), (b[2] / a[2]) ** (1 / 2.2)];
}
/** The frame's two suns: `M` the facing frame to the planet's, `ink1` the first's colour, `tint` false where colours are not light (HEAT). */
function twoFrame(M, l1, s, ink1, tint) {
    [lx, ly, lz] = l1;
    const n = Math.hypot(s.x, s.y, s.z) || 1;
    [mx, my, mz] = [s.x / n, s.y / n, s.z / n];
    [ax, ay, az] = [M[0] * lx + M[1] * ly + M[2] * lz, M[3] * lx + M[4] * ly + M[5] * lz, M[6] * lx + M[7] * ly + M[8] * lz];
    [bx, by, bz] = [M[0] * mx + M[1] * my + M[2] * mz, M[3] * mx + M[4] * my + M[5] * mz, M[6] * mx + M[7] * my + M[8] * mz];
    [lit1, lit2] = [s.lit1, s.lit2];
    groundTint = tint ? GROUND_TINT : 0;
    const [r, g, b] = against(s, ink1);
    const k = tint ? 1 / luma(r, g, b) : 0;
    for (let i = 0; i < 3; i += 1)
        HUE[i] = tint ? Math.min(1.6, Math.max(0.35, [r, g, b][i] * k)) : 1;
    for (let side = 0; side <= exports.SIDES; side += 1)
        for (let l = 0; l <= exports.LIGHTS; l += 1)
            for (let i = 0; i < 3; i += 1) {
                exports.TWO_INK[(side * (exports.LIGHTS + 1) + l) * 3 + i] = Math.round(256 * (l / exports.LIGHTS) * (1 + (HUE[i] - 1) * groundTint * (side / exports.SIDES)));
            }
}
/** `c` in the second sun's light, `k` of it. */
function inTwo(c, k, light = 1) {
    const at = (v, i) => Math.min(255, Math.round((v & 255) * light * (1 + (HUE[i] - 1) * k)));
    return (0, engine_1.pixel)(at(c, 0), at(c >>> 8, 1), at(c >>> 16, 2));
}
const skyInTwo = (c, k) => inTwo(c, k * SKY_TINT);
exports.skyInTwo = skyInTwo;
/** A sun's height as the drawing takes it: its own, and lower the less of a dim one's light there is. */
const upOf = (mu, lit) => (lit >= WHOLE_LIT || mu <= UNDER ? mu : UNDER + ((mu - UNDER) * lit) / WHOLE_LIT);
const higher = (m1, m2) => {
    const a = upOf(m1, lit1);
    const b = upOf(m2, lit2);
    return a > b ? a : b;
};
/** Each sun's height over the way (x, y, z) in the facing frame, and the height the drawing goes by. */
const firstHigh = (x, y, z) => x * lx + y * ly + z * lz;
exports.firstHigh = firstHigh;
const secondHigh = (x, y, z) => x * mx + y * my + z * mz;
exports.secondHigh = secondHigh;
/** How bright the second is, as the eye has it. */
const secondLit = () => lit2;
exports.secondLit = secondLit;
const bothHigh = (x, y, z) => higher((0, exports.firstHigh)(x, y, z), (0, exports.secondHigh)(x, y, z));
exports.bothHigh = bothHigh;
/** How much of the night has gone out of the ground (`globe.ts` nightOn's own line). */
const dawnOf = (mu) => (mu <= globe_1.NIGHT_TO ? 0 : mu >= globe_1.NIGHT_FROM ? 1 : (mu - globe_1.NIGHT_TO) / (globe_1.NIGHT_FROM - globe_1.NIGHT_TO));
/** The dimmest day there is. */
const LEAST_DAY = 0.4;
const dayOf = (mu) => (mu > globe_1.DAY_FROM ? 1 : mu < globe_1.DAY_TO ? 0 : (mu - globe_1.DAY_TO) / (globe_1.DAY_FROM - globe_1.DAY_TO));
/** How much of a sun's light has come over the edge of the world: slower than the ground's own day, so its colour comes and goes with no line. */
const comeOf = (mu) => {
    const t = (mu - globe_1.NIGHT_TO) / 0.2;
    return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
/** `globe.ts`'s own light on a slope (a sun `mu` high, `lit` how squarely the slope faces it), once for each sun. */
const slope = (mu, lit, cold) => mu > globe_1.LEVEL_SUN ? globe_1.LEVEL_SUN + (mu - globe_1.LEVEL_SUN) * (cold ? 1 : 0.15) + (lit - mu) * globe_1.RELIEF_SHADE * (1 + (mu - globe_1.LEVEL_SUN) * (cold ? globe_1.TELL_SNOW : globe_1.TELL)) : mu + (lit - mu) * globe_1.RELIEF_SHADE;
/** What the last ground asked about has: how much of its colour is the second sun's light (its slope's, and level ground's there), and how bright it is. */
exports.LIT = { side: 0, level: 0, light: 1 };
const sideOf = (g1, g2, f1, f2) => {
    const a = g1 * (0.12 + 0.88 * (f1 > 0 ? f1 : 0));
    const b = g2 * (0.12 + 0.88 * (f2 > 0 ? f2 : 0));
    return b / (a + b + 0.02);
};
/** The light on level ground at the way (x, y, z) of the facing frame, into LIT; the height the drawing goes by. */
function levelLit(x, y, z) {
    const m1 = (0, exports.firstHigh)(x, y, z);
    const m2 = (0, exports.secondHigh)(x, y, z);
    // (By the height the drawing takes each at: one that has hardly come yet leaves the night as dark as it is.)
    const u1 = upOf(m1, lit1);
    const u2 = upOf(m2, lit2);
    exports.LIT.level = exports.LIT.side = sideOf(comeOf(u1) * lit1, comeOf(u2) * lit2, m1, m2);
    // (Where only the dimmer one shines it is a dimmer day, never a darker one than the night; none of it by night, which is as dark as it was: it goes with the night's own colours.)
    const d1 = dawnOf(u1);
    const d2 = dawnOf(u2);
    const [g1, g2] = [d1 * Math.max(LEAST_DAY, lit1), d2 * Math.max(LEAST_DAY, lit2)];
    exports.LIT.light = 1 - (d1 > d2 ? d1 : d2) + (g1 > g2 ? g1 : g2);
    return u1 > u2 ? u1 : u2;
}
/**
 * The light on a slope (its normal n, in the planet's frame) at the ground (q): as `globe.ts` has it for one sun, over the day `day` there; LIT.side its colour.
 * (`levelLit` of the same place first.)
 */
function bothLit(nx, ny, nz, qx, qy, qz, cold, day) {
    const m1 = qx * ax + qy * ay + qz * az;
    const m2 = qx * bx + qy * by + qz * bz;
    const f1 = nx * ax + ny * ay + nz * az;
    const f2 = nx * bx + ny * by + nz * bz;
    const u1 = upOf(m1, lit1);
    const u2 = upOf(m2, lit2);
    exports.LIT.side = sideOf(comeOf(u1) * lit1, comeOf(u2) * lit2, f1, f2);
    if (day <= 0)
        return slope(m1, f1, cold);
    const s1 = slope(u1, u1 + f1 - m1, cold);
    const s2 = slope(u2, u2 + f2 - m2, cold);
    // (Each against the brightness laid over the ground after, LIT.light: so a dim sun's day has the same tones, only dimmer.)
    const w1 = dayOf(u1) * Math.min(1, lit1 / exports.LIT.light);
    const w2 = dayOf(u2) * Math.min(1, lit2 / exports.LIT.light);
    const a = s1 > 0 ? s1 * w1 : 0;
    const b = s2 > 0 ? s2 * w2 : 0;
    // (Turned from both: how far, by each as it has light there.)
    if (a <= 0 && b <= 0)
        return (s1 * w1 + s2 * w2) / (w1 + w2 + 1e-9);
    // (Not their sum: two suns either side would leave no slope darker than another.)
    return ((a > b ? a : b) + 0.2 * (a < b ? a : b)) / day;
}
/** `bothLit` of level ground at (q), leaving LIT as it is. */
function levelTone(qx, qy, qz, cold, day) {
    const side = exports.LIT.side;
    const lit = bothLit(qx, qy, qz, qx, qy, qz, cold, day);
    exports.LIT.side = side;
    return lit;
}
/** The sky toward (x, y, z), a way in the facing frame, as `globe.ts` reads one sun's glow: how near it is to whichever sun is low (`T1`, `T2`: each one's twilight). */
function glowWay(x, y, z, T1, T2) {
    const a = (0, exports.firstHigh)(x, y, z);
    const b = (0, exports.secondHigh)(x, y, z);
    const most = T1 > T2 ? T1 : T2;
    if (most <= 0)
        return a;
    const k = ((a > 0 ? a * a : 0) * T1 + (b > 0 ? b * b : 0) * T2) / most;
    return k >= 1 ? 1 : Math.sqrt(k);
}
/** Which way the brighter sun is, for the clouds' shadows; how much of one it throws (`mu` its height): none as the two change places, so none jumps (within some 6% of each other's light: `lit1` and `lit2` are what the eye makes of it). */
const mainSun = () => (lit1 >= lit2 ? [ax, ay, az] : [bx, by, bz]);
exports.mainSun = mainSun;
const mainShare = () => Math.min(1, Math.abs(lit1 - lit2) / 0.005);
exports.mainShare = mainShare;
