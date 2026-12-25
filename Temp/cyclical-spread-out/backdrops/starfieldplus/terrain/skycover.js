"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AURORA_INK = exports.AURORA_H = exports.extOf = exports.lumOf = exports.COVER = exports.depthStrength = exports.DEPTH_LEAST = exports.SKYCOVER = void 0;
exports.airDepth = airDepth;
exports.coverFrame = coverFrame;
exports.showsThrough = showsThrough;
exports.hiddenMask = hiddenMask;
exports.auroraAt = auroraAt;
exports.auroraUp = auroraUp;
exports.auroraInks = auroraInks;
/**
 * SURFACE SKY (R1206-09; Luke, 2026-12-12: "when at a planets surface i want a visible dithered atmosphere and a sky, when
 * looking up from the surface you shouldnt see all of space on some planets that have clouds, i can understand how on some,
 * or on the night side of some planets, like how you might in the arctic"; his answers, the same morning: "Thin to thick
 * (Recommended)", "Dithered curtains (Recommended)", the night "all of the variation depending on the relating aspects", and
 * what shows through "a plus any other interesting phenomenon visible depending on circumstances").
 *
 * What decides how much of space shows from the ground, a cell of sky at a time: whatever is behind the sky (a star, the
 * galaxy's band or heart, a moon, a planet, another sun, a flash) shows where it is brighter than the sky in front of it.
 *  - THE SKY'S BRIGHTNESS there (globe.ts's `skyVis`): the air's depth (below), the sun's height over the camera (full by
 *    day, falling through twilight, near none at night: so a polar winter, its sun under the horizon all day, has stars at
 *    noon, and the long twilight of the high latitudes comes with the sun skimming the horizon), the twilight's arch toward
 *    the sun, the horizon's glow, the night's own light (the air's glow, the light scattered from what is in the sky, the
 *    aurora). The cloud deck is drawn over all of it: under cloud nothing shows, by day or night.
 *  - WHAT IS BEHIND: its light (`lumOf`), dimmed by the air it is seen through (EXT: more near the horizon, more in deep
 *    air), and, if it is a body, not a point (lit across BIG_R cells each way and bright itself), counted BIG times over: the
 *    full moon by day, not the stars.
 * The air's DEPTH, seen from the ground, is each world's own (`airDepth`): from about a Mars to deeper than the Earth. The
 * view from orbit keeps its air as it was (closeup's `airOf`): only the sky from below goes by it.
 */
const engine_1 = require("../../engine");
const noise_1 = require("./noise");
/** The gate (off: the sky as it was), and for the checks: a depth every world takes, the aurora on or off. */
exports.SKYCOVER = { on: true, depth: null, aurora: true };
/** The thinnest air any world with air has from below, and the deepest (a share of the sky's strength at most). */
exports.DEPTH_LEAST = 0.3;
/** How the depths fall by kind: thin icy and dusty air, deep sea air and volcanic murk; the rest from the seed alone. */
const DEPTH_KIND = {
    ice: [0.3, 0.7],
    desert: [0.3, 0.85],
    ocean: [0.6, 1],
    salt: [0.3, 0.85],
    drowned: [0.6, 1],
    volcanic: [0.7, 1],
    temperate: [0.45, 1],
    eye: [0.45, 0.9],
    metal: [0.3, 0.8],
};
/** How deep `w`'s air is from below, DEPTH_LEAST to 1 (0: none). Its own, from its kind and seed. */
function airDepth(w) {
    if (w.thick <= 0)
        return 0;
    if (exports.SKYCOVER.depth !== null)
        return exports.SKYCOVER.depth;
    const [lo, hi] = DEPTH_KIND[w.kind] ?? [exports.DEPTH_LEAST, 1];
    const k = ((0, noise_1.hash32)(w.seed, 0x5c0e) >>> 8) / 16777216;
    return lo + (hi - lo) * k;
}
/** How the sky's strength goes with depth: a thin sky (a Mars) is a dark one. */
const depthStrength = (depth) => 0.25 + 0.75 * depth;
exports.depthStrength = depthStrength;
/**
 * How a light behind the sky is weighed against it. VIS: its light's share against the sky's (a white star just shows
 * through a sky of strength VIS). BIG: a body counts this many times over (the moon by day), BIG_LEAST the light it needs
 * for that and BIG_R how far each way it must be lit. EXT: the air's dimming toward the horizon (by depth, over the ray's
 * height up plus EXT_FLOOR, none overhead: what the moon loses at 30 degrees up, a star near the horizon loses many times over).
 */
const VIS = 0.3;
const BIG = 4;
const BIG_LEAST = 0.55;
const BIG_R = 3;
const EXT = 0.9;
const EXT_FLOOR = 0.08;
const EXT_BINS = 64;
/**
 * The night's own light, by what bears on it: the air's own glow (deep air more), the light of what is in the sky scattered
 * by the air (a big moon, a galaxy's heart or band overhead: SCATTER times the mean of the screen's light squared: bright things, not a haze of faint stars, at most SCATTER_MOST),
 * and the aurora's. A share of the sky's strength.
 */
const AIRGLOW = 0.01;
/** How far up a cell's ray must be (0 the horizon, 1 overhead) for its light to count as the sky's: clear of the hills. */
const SKY_READ = 0.05;
const SCATTER = 0.5;
const SCATTER_MOST = 0.02;
/** This frame's: what is behind the sky, as it was before the ground and sky were drawn. */
let BEHIND = new Uint32Array(0);
let BW = 0;
let BH = 0;
const EXT_OF = new Float32Array(EXT_BINS + 1);
/** The frame's numbers, read by globe.ts. */
exports.COVER = {
    depth: 0,
    /** The mean light of what is in the sky (0 to 1), and its colour (what a moon or a heart lends the night). */
    scatter: 0,
    tint: 0,
    /** The night's own light (a share of the sky's strength, before the sky's depth). */
    nightGlow: 0,
};
/** A colour's light, 0 to 1. */
const lumOf = (c) => (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255;
exports.lumOf = lumOf;
/**
 * At the start of a frame with a sky: what is behind it kept, its mean light and colour read off a sparse grid, the
 * dimming toward the horizon worked out for this depth, and the night's own light (`aurora`: how much of it is in, 0 to 1).
 * `rays` gives a cell's ray, how far up from the horizon (`dip`, a sine): `ahead` how far up the view itself looks, `right` and
 * `down` how much more so by a half height that way (`r` cells), `wide` the square of a half height's slope. Only the sky's
 * cells (a little over it, clear of the hills) are read, so what the ground covers lights nothing.
 */
function coverFrame(pixels, width, height, depth, aurora, rays) {
    if (BEHIND.length !== pixels.length)
        BEHIND = new Uint32Array(pixels.length);
    BEHIND.set(pixels);
    BW = width;
    BH = height;
    exports.COVER.depth = depth;
    let sum = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    const { ahead, right, down, wide, dip, cx, cy, r: half } = rays;
    const least = SKY_READ * (1 - dip) + dip;
    for (let y = 1; y < height; y += 4) {
        const row = y * width;
        const v = (y + 0.5 - cy) / half;
        const lean = ahead + v * down;
        const long = 1 + wide * v * v;
        for (let x = 1; x < width; x += 4) {
            const u = (x + 0.5 - cx) / half;
            if (lean + u * right < least * Math.sqrt(long + wide * u * u))
                continue;
            n += 1;
            const c = pixels[row + x];
            if (c === 0)
                continue;
            const l = (0, exports.lumOf)(c);
            sum += l * l;
            r += (c & 255) * l;
            g += ((c >>> 8) & 255) * l;
            b += ((c >>> 16) & 255) * l;
        }
    }
    exports.COVER.scatter = n > 0 ? sum / n : 0;
    exports.COVER.tint = sum > 0 ? (0, engine_1.pixel)(Math.min(255, r / sum) | 0, Math.min(255, g / sum) | 0, Math.min(255, b / sum) | 0) : 0;
    exports.COVER.nightGlow = AIRGLOW * depth + Math.min(SCATTER_MOST, SCATTER * exports.COVER.scatter) + 0.04 * aurora;
    for (let k = 0; k <= EXT_BINS; k += 1)
        EXT_OF[k] = Math.exp(-depth * EXT * (1 / (k / EXT_BINS + EXT_FLOOR) - 1 / (1 + EXT_FLOOR)));
}
/** The dimming of a light seen `a` up from the horizon (0) to overhead (1). */
const extOf = (a) => EXT_OF[a <= 0 ? 0 : a >= 1 ? EXT_BINS : (a * EXT_BINS) | 0];
exports.extOf = extOf;
/**
 * Whether cell `i`'s light `c` (what is behind the sky there) shows through a sky of brightness `bright` (a share of the
 * sky's strength), dimmed by `ext` on its way, the cell's dither `bayer` softening the edge.
 */
function showsThrough(i, c, bright, ext, bayer) {
    const l = (0, exports.lumOf)(c) * ext * VIS;
    const need = bright * (0.6 + 0.8 * bayer);
    if (l > need)
        return true;
    if (l * BIG <= need || l < BIG_LEAST * ext * VIS)
        return false;
    // A body: lit as brightly (half as much at least) BIG_R cells off each way, on what was behind.
    const x = i % BW;
    const y = (i / BW) | 0;
    if (x < BIG_R || x >= BW - BIG_R || y < BIG_R || y >= BH - BIG_R)
        return false;
    const half = (0, exports.lumOf)(c) * 0.5;
    const B = BEHIND;
    return (0, exports.lumOf)(B[i - BIG_R]) >= half && (0, exports.lumOf)(B[i + BIG_R]) >= half && (0, exports.lumOf)(B[i - BIG_R * BW]) >= half && (0, exports.lumOf)(B[i + BIG_R * BW]) >= half;
}
/**
 * T7 SPEED (round eight's frame): a mask for a whole block of sky at once. A light `c` with `(c & mask) === 0` has every colour
 * channel under 2^k, so its light is under (2^k - 1)/255, and with that much it cannot get past `showsThrough` at any dither
 * (the test's easiest case is need = bright * 0.6, and it fails when l * BIG <= need): the block's OR of its cells tested
 * against the mask stands for the cell-by-cell test, with the same answer. -1: no such k (only a block of nothing skips).
 */
function hiddenMask(bright, ext) {
    if (!(bright >= 0))
        return -1;
    const lim = (bright * 0.6 * 0.999) / (ext * VIS * BIG) * 255;
    let k = 0;
    while (k < 8 && (2 << k) - 1 <= lim)
        k += 1;
    if (k === 0)
        return -1;
    const m = 0xff & ~((1 << k) - 1);
    return m | (m << 8) | (m << 16);
}
/**
 * THE AURORA (Luke: "Dithered curtains (Recommended)"): curtains of light round each pole, in a ring AURORA_LAT from it,
 * at AURORA_H radii up, seen at night from under or near them; folded and moving slowly. Its strength at the point a
 * ray from the camera meets that shell (planet frame, `y` the pole), 0 to 1.
 */
exports.AURORA_H = 0.02;
const AURORA_LAT = 1.16;
const AURORA_WIDE = 0.16;
function auroraAt(px, py, pz, clock, seed) {
    const l = Math.hypot(px, py, pz);
    const lat = Math.asin(Math.abs(py) / l);
    const off = (lat - AURORA_LAT) / AURORA_WIDE;
    const ring = off * off;
    if (ring > 4)
        return 0;
    const lon = Math.atan2(pz, px);
    const t = clock * 0.03;
    const s = (seed & 1023) * 0.01;
    // The curtain's line wanders across the ring, and folds.
    const wander = Math.sin(lon * 3 + s + t * 0.4) * 0.9 + Math.sin(lon * 7 - t * 0.7 + s * 2) * 0.4;
    const across = off - wander * 0.8;
    const line = Math.exp(-across * across * 10);
    // Its rays: fine streaks along it, drifting.
    const rays = 0.7 + 0.3 * Math.sin(lon * 140 + Math.sin(lon * 17 + t) * 5 + t * 2);
    return 0.7 * line * rays * Math.exp(-ring * 0.5);
}
/** The aurora's light in the sky, by its height up `a` (a sharp foot just over the horizon, fading up). */
function auroraUp(a) {
    if (a <= 0.02)
        return 0;
    const foot = a < 0.08 ? (a - 0.02) / 0.06 : 1;
    const top = a > 0.25 ? Math.max(0, 1 - (a - 0.25) / 0.6) : 1;
    return foot * top;
}
/** The aurora's colours this frame: 4 steps from faint to full, its own (`hue`) toward white at the top. */
exports.AURORA_INK = new Uint32Array(4);
function auroraInks(hue, white, black) {
    const bright = (0, engine_1.mix)(hue, white, 0.25);
    for (let n = 0; n < 4; n += 1)
        exports.AURORA_INK[n] = (0, engine_1.mix)(black, n === 3 ? (0, engine_1.mix)(bright, white, 0.2) : bright, 0.18 + 0.16 * n);
}
