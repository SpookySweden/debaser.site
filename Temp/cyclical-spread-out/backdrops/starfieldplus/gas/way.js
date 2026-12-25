"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ringPart = exports.PAGE_LEAST = exports.depthOf = exports.shareAt = exports.heightAt = exports.SHARE_LEAST = exports.DEEP = exports.GAS_WAY = void 0;
/**
 * INTO A GAS WORLD, the way: its one switch, and how high the camera stands for a roll. From SKYLINE (1.1 radii) down each roll takes the same share off the height over the dark at the
 * way's end, so one glides down on the clouds, in among them, and ever slower into the deep; there is no ground and no wall, only no more light.
 */
exports.GAS_WAY = { on: false };
/** Where the light ends, under the tops of the clouds, in the world's radii (Jupiter's 140 km would be 0.002: drawn three times as deep, so the decks stand apart). */
exports.DEEP = 0.0062;
const FROM = 0.1;
/** The share of SKYLINE's zoom at which the way ends: what is left of the height over the dark. */
exports.SHARE_LEAST = 0.0025;
/** The height over the clouds' middle top, in radii (under it: less than nothing), at a share `share` of SKYLINE's zoom. */
const heightAt = (share) => (FROM + exports.DEEP) * Math.max(exports.SHARE_LEAST, Math.min(1, share)) - exports.DEEP;
exports.heightAt = heightAt;
/** The share of SKYLINE's zoom that puts the camera so high. */
const shareAt = (height) => (height + exports.DEEP) / (FROM + exports.DEEP);
exports.shareAt = shareAt;
/** How far down the decks one is: 0 over them, 1 where the light ends. */
const depthOf = (height) => Math.min(1, Math.max(0, -height / exports.DEEP));
exports.depthOf = depthOf;
/** The nearest the rest of the page's camera (moons, stars, the ring's dots) comes: it can't look out from inside a ball. */
exports.PAGE_LEAST = 1.004;
/** How much of a ring is drawn as a band (`draw.ts` drawGasRing), by how many cells its world is across its radius; under that the page's own dots stand for it. */
const ringPart = (cells) => Math.min(1, Math.max(0, (cells - 12) / 10));
exports.ringPart = ringPart;
