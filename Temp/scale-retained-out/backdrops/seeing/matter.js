"use strict";
/**
 * FOUR WAYS OF SEEING, THE ONE DESCRIPTION (Luke, 2026-12-22: "consider truly how the images are gotten, and design multiple
 * switchable layers to view everything through"): what a thing in OMEGA says about itself, once, so that every layer can work out
 * for itself what it would see of it. The layer changes how you look, never what is there: so nothing here is a colour, and no
 * file that makes a cloud, a galaxy or a sun asks which layer is on. It fills these in; `layers.ts` does the looking.
 *
 * PURE: plain numbers, no clock, no palette, no browser. Everything not known is 0, and 0 always means "none of it".
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.through = exports.fades = exports.dustKelvin = exports.strips = exports.nothing = void 0;
const nothing = () => ({ shine: 0, kelvin: 0, lit: 0, by: 0, dust: 0, glow: 0, hard: 0, rich: 0, weight: 0, hot: 0 });
exports.nothing = nothing;
/**
 * How well a sun of this heat (kelvin) strips gas: none below about 9,000, whole at OMEGA's hottest (14,080). Real suns need about
 * 25,000 to light a great nebula; OMEGA's range is squeezed (3,200 to 14,080), so its hottest tenth or so stand for those.
 */
const strips = (kelvin) => {
    const t = Math.min(1, Math.max(0, (kelvin - 9000) / 4500));
    return t * t * (3 - 2 * t);
};
exports.strips = strips;
/** How warm dust in this much starlight is (kelvin): 18 in a galaxy's disc, about 60 beside a hot sun's cloud edge, 120 up close. It rises very slowly: the light must be about 60 times as strong for dust twice as warm. */
const dustKelvin = (lit) => (lit <= 0 ? 6 : 18 * lit ** (1 / 6));
exports.dustKelvin = dustKelvin;
/** e to the minus x, from a table (a cloud asks it for each of thousands of samples a picture): within half a percent, and nothing past 16. */
const FADES = Float32Array.from({ length: 16 * 256 + 1 }, (_, n) => (n === 16 * 256 ? 0 : Math.exp(-n / 256)));
const fades = (x) => (x <= 0 ? 1 : x >= 16 ? 0 : FADES[(x * 256 + 0.5) | 0]);
exports.fades = fades;
/** How much of green light comes through so much dust; and of any light that loses `share` of what green does. */
const through = (dust, share = 1) => (0, exports.fades)(0.921 * dust * share);
exports.through = through;
