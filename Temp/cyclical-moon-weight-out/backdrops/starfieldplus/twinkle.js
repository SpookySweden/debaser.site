"use strict";
/**
 * LIVING SKY, far stars seen through lit gas twinkle more (`LIVING-SKY.md`). `twinkleOf(gasLight, starHash, time)` gives a
 * brightness multiplier for one far star: exactly 1 in clear space (gas light 0), swinging further either side of 1 as the gas
 * light rises toward 1, up to `TWINKLE.depth` (0.5: never darker than half, never brighter than one and a half times).
 *
 * The promises (Temp/check-starfield-twinkle.cjs holds each one):
 *  - no twinkle in clear space: gas 0 (or anything not a number above 0) returns exactly 1;
 *  - more gas light, more twinkle: for one star at one moment the swing |multiplier - 1| never falls as the gas rises;
 *  - each star its own phase and its own speed, both from its hash (a hash that is only a running index is fine: it is mixed);
 *  - smooth: between two pictures `1 / 60` s apart the multiplier moves by at most `TWINKLE.step` (0.08), also while the gas
 *    light changes by up to 0.02 a picture; the swing is a sum of two sines, so it has no corner and no jump;
 *  - the sky's mean is unchanged: both sines have mean 0, so over time (and over stars) the multiplier averages 1;
 *  - pure and allocation-free: a few multiplies and two sines, no table, no clock, no random, nothing built per call.
 *
 * Wiring (the owning lane's): where a far star's brightness is worked out, multiply it by
 * `twinkleOf(gasLightAtStar, hashOfStar, simSeconds)`. `gasLightAtStar` is 0..1, the lit gas along the star's line of sight
 * (`gaslight.ts`'s ink, or the field's `gas` read at the star's direction, scaled to 0..1).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TWINKLE = void 0;
exports.twinkleOf = twinkleOf;
/** Every number the twinkle is made of, in one place (seconds; fractions of a star's brightness). */
exports.TWINKLE = {
    /** The most a star swings either side of 1 at gas light 1. */
    depth: 0.5,
    /** The slowest and fastest main wave, in turns a second; the slowest star turns once in about 3.3 s. */
    slowest: 0.3,
    fastest: 0.9,
    /** The second wave turns this many times faster than the first (not a whole number, so the two never lock into one cycle). */
    second: 1.7,
    /** Of the swing, this share is the first wave and the rest the second. */
    mainShare: 0.6,
    /** The most the multiplier may move between two pictures `frame` seconds apart (the smoothness the check holds). */
    step: 0.08,
    frame: 1 / 60,
};
const TURN = Math.PI * 2;
const SPAN = exports.TWINKLE.fastest - exports.TWINKLE.slowest;
const INV32 = 1 / 4294967296;
/** A well-mixed 32-bit number from one (the murmur3 finish): neighbouring hashes land far apart. */
function mix(h) {
    let x = h >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return x >>> 0;
}
/**
 * The brightness multiplier of one far star: `gasLight` 0..1 (the lit gas in front of it; clamped, a non-number is 0),
 * `starHash` any integer that is the same for the same star every picture, `time` in seconds (a non-number gives 1).
 */
function twinkleOf(gasLight, starHash, time) {
    if (!(gasLight > 0) || !Number.isFinite(time))
        return 1;
    const g = gasLight < 1 ? gasLight : 1;
    const a = mix(starHash);
    const b = mix(a ^ 0x9e3779b9);
    const speed = exports.TWINKLE.slowest + SPAN * ((a >>> 8) * (1 / 16777216));
    const wave = exports.TWINKLE.mainShare * Math.sin(TURN * (speed * time + a * INV32)) + (1 - exports.TWINKLE.mainShare) * Math.sin(TURN * (speed * exports.TWINKLE.second * time + b * INV32));
    return 1 + exports.TWINKLE.depth * g * wave;
}
