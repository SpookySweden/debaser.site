"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ownSun = exports.farNow = exports.nightOf = exports.NIGHT = exports.awayBy = exports.AWAY = void 0;
exports.awayAlong = awayAlong;
exports.holeOff = holeOff;
/**
 * NIGHT SKY, THE LAW (Luke, 2026-12-22: "the stretching that occurs as we zoom in, needs to also stretch away everything that is
 * far"): how much farther off than the galaxy's own numbers say every far thing is drawn, by two things: how near you are to a star
 * (not at all out in the galaxy; whole from a little before a system fills the view, down to a world's ground), and how far off
 * the thing is. Space opens the more the farther it reaches: what is near draws off a little, what is far a great deal.
 *
 * A thing drawn `away` times farther in the same direction keeps its place in the sky and is `away` times smaller: so the great
 * hole and the other galaxies draw off and shrink (but no cloud: `NIGHT`), and what is a point stays a point where it was. One rule for
 * everything far. So from most stars the galaxy's hole is too far to be seen, and from the few near it, it hangs in the sky,
 * the larger the nearer (Luke, 2026-12-22: "for systems that are close enough to the black hole for it to be relavant it would apply that you can see it").
 *
 * PURE: no clock, no state, no memory: only where the camera is. Rolling out gives every picture back.
 */
const stretch_1 = require("./stretch");
/** One switch for the whole of it (as `SPREAD.on`): off, every picture is as it was, cell for cell. */
exports.AWAY = {
    on: true,
    /** Close to a star: a thing `at` units off (the nearest a star ever is to its galaxy's heart) is drawn `near` times as far, one twice as far off 2 ^ `grows` times that, and so on to `most`. */
    at: 240,
    near: 20,
    grows: 2,
    most: 1000,
    /** It begins so many rolls out from a system's own arrival, and is whole so many rolls out (before you arrive, so inside a system nothing stretches). */
    from: 30,
    whole: 4,
    /** Near the galaxy's own heart it begins only this share of the way from it to a star, so flying to the heart stays as grand as it was. */
    heart: 0.15,
    /** ...but never over fewer rolls than this. */
    least: 10,
    /** The most of its way it goes in one step of the sky's clock, a sixtieth of a second (nothing then grows or shrinks by more than about a seventh from one to the next); a slow machine's picture is up to three. */
    pace: 1 / 50,
};
const LOG_ROLL = Math.log(1.25);
/**
 * How far along the drawing away is (0: none, 1: whole), for a camera `far` from a star whose arrival is `arrival` off (both in
 * the galaxy's units) and `heart` from the galaxy's heart (Infinity: it has none).
 */
function awayAlong(far, arrival, heart) {
    const n = Math.log(Math.max(1e-9, far / arrival)) / LOG_ROLL;
    if (n <= exports.AWAY.whole)
        return 1;
    if (n >= exports.AWAY.from)
        return 0;
    const near = Math.log(Math.max(1e-9, (exports.AWAY.heart * heart) / arrival)) / LOG_ROLL;
    const rolls = Math.min(exports.AWAY.from, Math.max(exports.AWAY.whole + exports.AWAY.least, near)) - exports.AWAY.whole;
    return 1 - (0, stretch_1.gearAlong)(n - exports.AWAY.whole, rolls);
}
/** How many times farther a thing `off` units away is drawn (Infinity: outside the galaxy): the same share more every roll in. */
const awayBy = (along, off) => (along <= 0 ? 1 : Math.max(1, Math.min(exports.AWAY.most, exports.AWAY.near * (off / exports.AWAY.at) ** exports.AWAY.grows)) ** along);
exports.awayBy = awayBy;
/**
 * NIGHT DIMS A CLOUD AND NEVER MOVES IT (Luke, 2026-12-23: "they are really buggy and zip around as you zoom"): one is as large from a planet as it is, only fainter to the eye. It
 * begins once you are really at a star (`from` of the way, so not for one only passed) and leaves `keeps` of its light. (`nebulae.ts` has the same two for today's clouds.)
 */
exports.NIGHT = { from: 0.5, keeps: 0.4 };
/** How far on that night is, by how far along the drawing away is (0: none, 1: whole). */
const nightOf = (along) => {
    const t = Math.max(0, Math.min(1, (along - exports.NIGHT.from) / (1 - exports.NIGHT.from)));
    return t * t * (3 - 2 * t);
};
exports.nightOf = nightOf;
/** What this picture is drawn with: how far along (0 to 1). Set once a picture, before anything far is drawn. */
exports.farNow = { along: 0, /** ...and how near each star is by the same reckoning, and the nearest: whose glow is "your own sun's" (`ownSun`). */ each: new Float32Array(0), nearest: 0 };
/**
 * How many times farther off than it is a hole is drawn: by its distance, and by the size it was born with (`born`). An old galaxy's hole has grown to 2.5
 * times that, and out in the galaxy it is drawn so; in a night sky it stays a small thing far off, no larger than from the same star when it was young.
 */
function holeOff(hole, camera) {
    // (THE HOLE IS FAR: one at its true size is drawn at its true distance, from everywhere.)
    if (hole.truly !== undefined)
        return 1;
    const grown = hole.r === undefined || hole.born === undefined ? 1 : hole.r / hole.born;
    return (0, exports.awayBy)(exports.farNow.along, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z)) * grown ** exports.farNow.along;
}
/** How much star `k` is the one you are at, 0 to 1: by nearness alone, so going from one to the next hands over smoothly. */
const ownSun = (k) => (exports.farNow.nearest > 0 && k < exports.farNow.each.length ? (exports.farNow.each[k] / Math.max(exports.farNow.nearest, exports.farNow.along)) ** 2 : 0);
exports.ownSun = ownSun;
