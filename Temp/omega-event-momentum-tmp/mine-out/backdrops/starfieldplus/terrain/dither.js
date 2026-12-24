"use strict";
/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "Dither that stays on the ground"): dithers tied to the ground's own
 * grid, not the screen's, so turning and zooming never makes them crawl. Our own, from Rune Skovbo Johansen's Dither3D idea
 * (a Bayer pattern laid on the surface, doubling or halving by whole levels as the scale changes): the pattern sits on a
 * tile level's sample grid, two dither cells to each sample step, and a finer level's grid holds the coarser one's points.
 * Screen-tied dither (`SCREEN`) stays for the air and space.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.groundBayer = exports.screenBayer = exports.BAYER4 = void 0;
/** The 4 x 4 Bayer thresholds, 0 to 1. */
exports.BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** The screen-tied threshold at a cell. */
const screenBayer = (x, y) => exports.BAYER4[(x & 3) + ((y & 3) << 2)];
exports.screenBayer = screenBayer;
/**
 * The ground-tied threshold at sample step (gi, gj) of a level's grid, (fu, fv) 0 to 1 across that step: a 2 x 2 dither
 * grid per step, the Bayer pattern laid over the level's whole grid.
 */
const groundBayer = (gi, gj, fu, fv) => exports.BAYER4[((gi * 2 + (fu >= 0.5 ? 1 : 0)) & 3) + (((gj * 2 + (fv >= 0.5 ? 1 : 0)) & 3) << 2)];
exports.groundBayer = groundBayer;
