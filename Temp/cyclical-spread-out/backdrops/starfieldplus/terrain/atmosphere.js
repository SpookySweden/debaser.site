"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KIND_AIR = exports.airBin = exports.AIR_LOW = exports.AIR_BINS = void 0;
exports.makeAir = makeAir;
/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "The look", Air): one small table per planet for its air's colour.
 *
 * Single scattering, worked out once per world and theme: sunlight crossing the air to a point is thinned more in the blue
 * than in the red (Rayleigh: each colour scatters by the inverse fourth power of its wavelength), more the lower the sun
 * (the longer its path), and what is scattered toward the eye is the light that was taken out. So the air is blue by day,
 * warm along the line into night, and dark beyond it. The method is the usual one (as glsl-atmosphere by Rye Terrell, the
 * Unlicense, shows it in a shader): our own code, in a table over the sun's height instead of a march per pixel.
 *
 * Its colours are the site's dyes (a background's colours are the dyes, never a written colour): the scattered light's
 * blue-to-red share picks between a day air (blue dyes, a little of the world's colour) and a dusk air (yellow and rose
 * dyes, a little of the sun's colour); how much light there is fades it toward the night.
 */
const engine_1 = require("../../engine");
/** Bins over the sun's height (the cosine of its angle from overhead), from AIR_LOW to 1. */
exports.AIR_BINS = 96;
exports.AIR_LOW = -0.35;
/** Relative Rayleigh strength for red, green and blue (1 / wavelength^4 at about 680, 550 and 440 nm). */
const RAYLEIGH = [0.43, 1, 2.44];
/** The bin for a sun height. */
const airBin = (mu) => {
    const k = ((mu - exports.AIR_LOW) / (1 - exports.AIR_LOW)) * (exports.AIR_BINS - 1);
    return k <= 0 ? 0 : k >= exports.AIR_BINS - 1 ? exports.AIR_BINS - 1 : k | 0;
};
exports.airBin = airBin;
/**
 * T4b (coordinator-1206: "different worlds must read different from below"): each kind's day air and its low sun's air,
 * as two dyes and a share each. What the kind's air is made of picks its colour: Earth-like air scatters blue; a desert's
 * is full of fine dust, butterscotch by day with a cool, pale dusk round a low sun (as Mars's); an ice world's is thin and
 * pale; a volcanic world's is sulphur and ash. A kind not listed keeps the Earth-like air.
 */
exports.KIND_AIR = {
    ocean: { day: ['royal-blue', 'light-blue', 0.4] },
    desert: { day: ['tangerine', 'sepia-paper', 0.5], low: ['light-blue', 'salmon', 0.45] },
    drowned: { day: ['royal-blue', 'light-blue', 0.4] },
    salt: { day: ['tangerine', 'sepia-paper', 0.5], low: ['light-blue', 'salmon', 0.45] },
    ice: { day: ['light-blue', 'white', 0.45] },
    volcanic: { day: ['flavine', 'ash', 0.5], low: ['tangerine', 'deep-red', 0.45] },
};
/**
 * A planet's air: `thick` 0 to 1 (World.thick), `height` its shell in radii (sim's airOf), from the palette's dyes, the
 * world's own colour and its sun's, and (T4b) the kind of world it is.
 */
function makeAir(palette, world, sun, thick, height, kind) {
    const dye = (name) => palette[name] ?? 0;
    const own = kind === undefined ? undefined : exports.KIND_AIR[kind];
    const day = own?.day ?? ['royal-blue', 'light-blue', 0.55];
    const low = own?.low ?? ['flavine', 'rose', 0.45];
    const blue = (0, engine_1.mix)((0, engine_1.mix)(dye(day[0]), dye(day[1]), day[2]), world, 0.2);
    const warm = (0, engine_1.mix)((0, engine_1.mix)(dye(low[0]), dye(low[1]), low[2]), sun, 0.2);
    const red = (0, engine_1.mix)(dye('rose'), dye('deep-red'), 0.4);
    const night = (0, engine_1.mix)(dye('nigrosine'), dye('royal-blue'), 0.25);
    const colour = new Uint32Array(exports.AIR_BINS);
    const light = new Float32Array(exports.AIR_BINS);
    const skyOf = new Uint32Array(exports.AIR_BINS);
    // Thicker air thins the sunlight more on the way in.
    const depth = 0.35 + 1.1 * thick;
    for (let n = 0; n < exports.AIR_BINS; n += 1) {
        const mu = exports.AIR_LOW + (n / (exports.AIR_BINS - 1)) * (1 - exports.AIR_LOW);
        // The sun's path through the air (an airmass that stays finite at the horizon), and its light fading out past it as the
        // ground's shadow covers the air above.
        const m = 1 / (Math.max(0, mu) + 0.035 + 0.12 * Math.max(0, -mu));
        const reach = Math.min(1, Math.max(0, (mu + 0.05) / 0.08));
        // What reaches the air of each colour: red passes, blue is thinned along the path. The air stays blue while enough blue
        // gets through (a high sun) and warms only once most of it is gone (the sun low: the long path).
        const through = Math.exp(-RAYLEIGH[2] * depth * m * 0.32);
        const r = RAYLEIGH[0] * Math.exp(-RAYLEIGH[0] * depth * m * 0.32);
        const b = RAYLEIGH[2] * through;
        // (T3: warm only once under 2% of the blue gets through, a sun a few degrees up, not 9; T2's 12% browned the land of a
        // low sun. The haze goes gold, then only part of the way to red.)
        const warmth = Math.min(1, Math.max(0, 1 - through / 0.004));
        const lit = Math.min(1, (r + b) * 0.9) * reach * reach * (1 - 0.55 * warmth);
        const sky = warmth < 0.6 ? (0, engine_1.mix)(blue, warm, warmth / 0.6) : (0, engine_1.mix)(warm, red, ((warmth - 0.6) / 0.4) * 0.7);
        colour[n] = (0, engine_1.mix)(night, sky, Math.min(1, 0.25 + lit));
        light[n] = lit;
        skyOf[n] = sky;
    }
    return { thick, height, colour, light, sky: skyOf, dusk: (0, engine_1.mix)(warm, red, 0.35), night };
}
