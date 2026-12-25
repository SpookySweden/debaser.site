"use strict";
/**
 * TERRAIN T3 (R1206-09, SPEC-starfield-terrain.md, Q1): how much slower time runs as the camera nears the ground.
 *
 * Luke, 2026-12-06 ~17:45Z: "time should be similar to universe sandbox 2, if you think its appropriate then adjsut it when
 * zoomed, but make this clear in a scale on the screen that is subtle still". The split (coordinator-1206): this file is
 * ONE pure function, an EASE FACTOR from how far the camera is from the planet; CYCLICAL owns the rate it multiplies, the
 * readout ("1 S = 1 DAY") and its drawing, as one PORTABLE piece. No label and no drawing here.
 *
 * The factor is 1 from 2.4 radii out (the orbit's own rate, untouched) and falls smoothly to EASE_BOTTOM at the floor:
 * with the orbit at one day a second, a day then takes about ten minutes. It eases in log height (each wheel notch takes
 * the same share off the height, so each notch slows time by about the same share) along a smootherstep, so it never
 * steps and never kinks at either end.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.terrainEase = exports.EASE_FLOOR = exports.EASE_BOTTOM = exports.EASE_FROM = void 0;
exports.timeEase = timeEase;
/** From here out (the camera's distance from the planet's middle, in radii) time runs at the orbit's rate. */
exports.EASE_FROM = 2.4;
/** The factor at the floor: a day in about ten minutes when the orbit runs a day a second (1 / 600). */
exports.EASE_BOTTOM = 1 / 600;
/** The lowest the camera goes, as height above the ground in radii (SURFACE's floor, SPEC H4 after T6). */
exports.EASE_FLOOR = 0.00005;
/**
 * The ease factor for a camera `away` radii from the planet's middle (as GlobeView.away: 1 is the ground; height above the
 * ground is away - 1). 1 at EASE_FROM and beyond, EASE_BOTTOM at `floor` (height above the ground, radii) and below,
 * smooth and never rising as the camera comes down between.
 */
function timeEase(away, floor = exports.EASE_FLOOR) {
    if (!(away < exports.EASE_FROM))
        return 1;
    const top = Math.log(exports.EASE_FROM - 1);
    const bottom = Math.log(Math.max(1e-9, floor));
    const h = Math.log(Math.max(1e-12, away - 1));
    const t = Math.min(1, Math.max(0, (top - h) / (top - bottom)));
    const s = t * t * t * (t * (t * 6 - 15) + 10);
    return Math.exp(Math.log(exports.EASE_BOTTOM) * s);
}
/**
 * timeEase in shared/time-scale.ts's TimeEase shape, which takes the height above the ground in radii (0 is the ground),
 * not the distance from the middle: wire this one where a TimeEase is wanted (coordinator-1206, T3d: called straight as a
 * TimeEase, timeEase would read the ground as the planet's middle, a radius too low).
 */
const terrainEase = (heightInRadii) => timeEase(1 + heightInRadii);
exports.terrainEase = terrainEase;
