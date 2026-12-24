"use strict";
/**
 * Notches of a wheel out of what the browser says was rolled (CYCLICAL OMEGA; Luke, 2026-12-11: "the zoom into a galaxy
 * function and zooming out are both really buggy"). A mouse's wheel says about 100 screen pixels a notch; a trackpad says a
 * few pixels, sixty times a second, and each of those was a notch of its own, so a short push rolled through everything.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeRoller = makeRoller;
/** One event this big is a notch by itself, whatever it adds up to. */
const NOTCH_AT = 40;
/** Smaller ones are a notch each time they add up to this. */
const NOTCH_OF = 60;
/** What was pushed and left is forgotten after this long (ms). */
const FORGET_MS = 300;
/** What a line and a page are, for the browsers that say the roll in those. */
const PIXELS = [1, 34, 400];
/** `roll(deltaY, deltaMode, time)`: how many notches that makes: below 0 in, above 0 out. */
function makeRoller() {
    let pushed = 0;
    let last = -Infinity;
    return (deltaY, deltaMode, time) => {
        const by = deltaY * (PIXELS[deltaMode] ?? 1);
        if (time - last > FORGET_MS || by * pushed < 0)
            pushed = 0;
        last = time;
        if (Math.abs(by) >= NOTCH_AT) {
            pushed = 0;
            return Math.sign(by);
        }
        pushed += by;
        const notches = Math.trunc(pushed / NOTCH_OF);
        pushed -= notches * NOTCH_OF;
        return notches;
    };
}
