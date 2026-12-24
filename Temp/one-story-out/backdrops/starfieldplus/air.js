"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dayOf = exports.descentOf = exports.AIR_RUNGS = exports.TILT = exports.AIR_SHARE_LEAST = exports.AIR_LOW = exports.AIR_FROM = exports.AIR = void 0;
exports.airDistance = airDistance;
exports.airSky = airSky;
/**
 * INTO THE AIR (STARFIELD DESCENT push 4, R1204-02, SPEC-starfield-descent.md; Luke, 2026-12-04: "Keep scrolling
 * (Recommended)", "Gradual, dithered (Recommended)"). On a planet the wheel goes on past SKYLINE (1.1 radii from its middle)
 * down to `AIR_LOW` radii, a step of the wheel taking the height over the ground down by the same share each time (about six
 * steps from SKYLINE to the bottom). On the way the view tips to look across the planet (its horizon from a third of the way
 * down toward the middle), and where the planet has air the sky over its horizon fills: a haze band along the horizon, then
 * dithered sky bands in the planet's own colours, the stars fading behind them; bright on its day side, thin and dark on its
 * night side, none at all over a world with no air. No cut: how much is drawn follows the height. How many bands is a rung
 * (`AIR_RUNGS`), so a new band ripples in from the horizon. ESC (WIDE) climbs back to SKYLINE first; scrolling back climbs out.
 * Gated by `AIR.on` (as STAGES.on and LAYERS.on): off, the wheel stops at SKYLINE and the picture is as it was.
 */
const engine_1 = require("../engine");
/** The gate: off, nothing here happens (the pinned pictures predate it). */
exports.AIR = { on: true };
/** SKYLINE's height (radii from the planet's middle; `sim.ts` SKYLINE, held equal by check-starfieldplus-descent). */
exports.AIR_FROM = 1.1;
/** The lowest the wheel goes: this many radii from the planet's middle (3% of its radius over the ground). */
exports.AIR_LOW = 1.03;
/** The share of SKYLINE's height over the ground left at `AIR_LOW`. */
exports.AIR_SHARE_LEAST = (exports.AIR_LOW - 1) / (exports.AIR_FROM - 1);
/** How far the horizon moves toward the middle of the view at the bottom (1: to the middle; 0: stays a third of the way down). */
exports.TILT = 0.8;
/** Where (in `descentOf`) the sky gets its first, second and third band. Under the first: the haze band alone. */
exports.AIR_RUNGS = [0.12, 0.4, 0.7];
/**
 * How far from the planet's middle the camera is (in radii), for `plain` (where the zoom alone would put it) and the radius
 * drawn: as before SKYLINE and over it; nearer, the height over the ground is SKYLINE's times the zoom's share of SKYLINE's
 * zoom, so each step of the wheel takes the same share off the height. Never under `AIR_LOW`.
 */
function airDistance(plain, radius) {
    const skyline = exports.AIR_FROM * radius;
    if (plain >= skyline)
        return plain;
    return radius * (1 + (exports.AIR_FROM - 1) * Math.max(exports.AIR_SHARE_LEAST, plain / skyline));
}
/** How far down into the air, 0 (at SKYLINE or farther) to 1 (at `AIR_LOW`), from the camera's distance in radii. */
const descentOf = (away) => Math.min(1, Math.max(0, (exports.AIR_FROM - away) / (exports.AIR_FROM - exports.AIR_LOW)));
exports.descentOf = descentOf;
/** How lit the ground under the view is, 0 (night) to 1 (day), from the light's toward-camera part at the cap's middle. */
const dayOf = (lz) => Math.min(1, Math.max(0, (0.25 - lz) / 0.5));
exports.dayOf = dayOf;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** Air this thick (a share of the radius: `closeup.ts` airOf) or thicker fills the sky as much as any. */
const AIR_FULL = 0.017;
/**
 * The sky over a planet seen from inside its air: around the disc (middle cx, cy, radius r, all in cells), cells outside it get
 * a haze band along the horizon, then `bands` dithered bands (0 to 3) up to a height that grows with `d`, each covering a
 * share of cells that falls off upward (what is not covered keeps what was drawn: stars, the sun, far planets). `colour` is the
 * planet's, `air` its thickness (`airOf`), `day` how lit the ground below is (`dayOf`). Nothing for `d` 0 or no air.
 */
function airSky(pixels, w, h, cx, cy, r, d, bands, colour, air, day, black, white) {
    const thick = Math.min(1, air / AIR_FULL);
    if (d <= 0 || thick <= 0)
        return;
    const haze = (0, engine_1.mix)(colour, white, 0.5);
    const hazeCol = (0, engine_1.mix)(black, haze, 0.3 + 0.7 * day);
    const deep = (0, engine_1.mix)(black, colour, 0.06 + 0.42 * day);
    const tones = [];
    for (let b = 0; b < bands; b += 1)
        tones.push((0, engine_1.mix)(hazeCol, deep, (b + 1) / (bands + 0.5)));
    const hazeH = h * (0.03 + 0.12 * d) * (0.6 + 0.4 * thick);
    const skyH = h * (0.2 + 0.9 * d);
    const cover = Math.min(1, d * 1.6) * (0.55 + 0.45 * thick) * (0.45 + 0.55 * day);
    const reach = r + hazeH + (bands > 0 ? skyH : 0);
    const r2 = r * r;
    for (let y = 0; y < h; y += 1) {
        const dy = y + 0.5 - cy;
        // A row wholly past the sky's reach, or wholly on the ground, is left as it is.
        if (Math.abs(dy) > reach)
            continue;
        const row = y * w;
        for (let x = 0; x < w; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r2) {
                // (On the ground: so is every cell as near the middle, over to the other side.)
                if (dx < 0)
                    x = Math.max(x, Math.min(w, Math.floor(cx - dx - 0.5)) - 1);
                continue;
            }
            const e = Math.sqrt(d2) - r;
            const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
            if (e < hazeH) {
                // The haze: all but solid at the horizon, its upper edge dithered.
                if (bayer < cover * (1.15 - (0.5 * e) / hazeH))
                    pixels[row + x] = hazeCol;
                continue;
            }
            if (bands === 0)
                continue;
            const u = (e - hazeH) / skyH;
            if (u >= 1)
                continue;
            if (bayer < cover * (1 - 0.55 * u))
                pixels[row + x] = tones[Math.min(bands - 1, Math.floor(u * bands))];
        }
    }
}
