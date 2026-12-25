"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TONGUE_DARK = exports.TONGUE_BLUE = exports.COOLS = exports.isIced = exports.GROWN = void 0;
exports.iceShade = iceShade;
exports.rockOf = rockOf;
/**
 * ICE's one switch, and the colour of an ice world's bare ground: the little of that law (`ice.ts`) that the page needs before any land is grown. (Kept apart, so that the palette does not bring the
 * whole of it into the page's own files.)
 */
const engine_1 = require("../../../engine");
const noise_1 = require("../noise");
/** OFF: the land as LAND GROWN BY RAIN has it, number for number, and ice worlds keep today's ground. It asks for that land: `GROWN.rain` must be on too. */
exports.GROWN = { ice: false };
/** The worlds this law speaks on: the frozen and the green. (A sea's islands and the dry worlds keep today's snow line.) */
const isIced = (w) => exports.GROWN.ice && (w.kind === 'ice' || w.kind === 'temperate');
exports.isIced = isIced;
/**
 * GREEN MEANS ALIVE (the coordinator, 2026-12-24): nothing lives on a frozen world, so its bare ground has the hue of its own rock, by its seed: grey, blue grey, violet grey, rust. The one table for it.
 * (A dye, and up to two more mixed in, each by its share.)
 */
const ROCKS = [
    ['nigrosine', 'moon-ink', 0.42, 'sepia-ink', 0.3],
    ['nigrosine', 'moon-ink', 0.42, 'light-blue', 0.1],
    ['nigrosine', 'moon-ink', 0.42, 'rose', 0.07],
    ['sepia-ink', 'tangerine', 0.24, 'nigrosine', 0.3],
];
/** Its grey, so that no hue of rock is loud: how much of its own. */
const QUIET = 0.4;
/** Shade on snow and ice is the blue grey of the open sky; on a frozen world its lit tones lean to it too, so much. */
const SHADE_ON_ICE = ['nigrosine', 'light-blue', 0.55];
exports.COOLS = 0.7;
/** The ice of a tongue: how much bluer than snow, and how light beside it. */
exports.TONGUE_BLUE = 0.13;
exports.TONGUE_DARK = 0.88;
function iceShade(palette) {
    const [one, two, part] = SHADE_ON_ICE;
    const c = (0, engine_1.mix)(palette[one] ?? (0, engine_1.pixel)(60, 60, 80), palette[two] ?? (0, engine_1.pixel)(150, 180, 230), part);
    const l = Math.round(0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255));
    return (0, engine_1.mix)(c, (0, engine_1.pixel)(l, l, l), 0.62);
}
/** The rock of a frozen world (null: any other world, or the law is off). */
function rockOf(w, palette) {
    if (!exports.GROWN.ice || w.kind !== 'ice')
        return null;
    const dye = (name) => palette[name] ?? (0, engine_1.pixel)(96, 96, 104);
    const [one, two, part, three, part3] = ROCKS[Math.floor(((0, noise_1.hash32)(w.seed, 0x1ce) / 4294967296) * ROCKS.length)];
    const rock = (0, engine_1.mix)(dye(one), dye(two), part);
    const whole = three === undefined || part3 === undefined ? rock : (0, engine_1.mix)(rock, dye(three), part3);
    const l = Math.round(0.3 * (whole & 255) + 0.59 * ((whole >>> 8) & 255) + 0.11 * ((whole >>> 16) & 255));
    return (0, engine_1.mix)(whole, (0, engine_1.pixel)(l, l, l), QUIET);
}
