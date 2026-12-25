"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newLine = exports.GLIDE_MOST = exports.ASLEEP_S = exports.CATCH = void 0;
exports.worldTime = worldTime;
exports.cycleStart = cycleStart;
exports.moveLine = moveLine;
exports.follow = follow;
const cycle_1 = require("./cycle");
const sandbox_1 = require("./sandbox");
/**
 * ONE WORLD CLOCK (docs/lanes/one-world-clock/BRIEF.md, 2026-12-22): where a galaxy's worlds are in time, the same for everybody.
 * Until then each fresh copy of a galaxy began its orbits, days and weather at nought, so no two people saw the same day.
 *
 * WORLD TIME is seconds since the start of the cycle, one a second at LIVE (as fast as the worlds have always gone at TIME 1), so it
 * is never more than one cycle long: 3,600 as the site comes, 10,800 at the longest CYCLE. An orbit's angle from it is good to a
 * billionth of a degree. THE TURN OF A CYCLE: a galaxy belongs to its own cycle, and the next cycle has other galaxies, so its world time is
 * counted from its own cycle's start for as long as anybody is in it and simply runs on over the turn: no jump. (HOME alone is in every
 * cycle: whoever stays in it over a turn keeps the count they had, until they go out and in again.)
 *
 * THE LINE is one reader's world time, kept whatever is on the screen: on the shared clock it IS the shared moment; on a clock of
 * your own, with TIME off 1 or running backwards, it goes on from where it was, by the real clock at your pace. The galaxy drawn
 * follows it (`follow`): its steps go at their usual pace, and what a slow machine or a long frame lost is made up by going at most
 * CATCH.fast times as fast, or CATCH.slow as fast where it is ahead: never a leap while a world is in view. Where none is (on the web,
 * a galaxy from outside, a page that was asleep), it is set right at once. Plain numbers, no browser.
 */
/** The world time (seconds since `start`, the start of its cycle, in sim ms) a clock stands for at real time `real`: pure. */
function worldTime(clock, real, start) {
    if (!clock.own || !(clock.pace > 0))
        return ((0, sandbox_1.simNow)(clock, real) - start) / 1000;
    // A pace clock's hours are too fine for the moment itself: its fine part counts them, an hour a second (or, faster than that, the
    // seconds it has run: no world goes faster than it does at TIME 1).
    const moment = clock.pace <= sandbox_1.HOUR_S ? clock.anchorSim : (0, sandbox_1.simNow)(clock, real);
    return (moment - start) / 1000 + (0, sandbox_1.worldSince)(clock, real) / Math.max(sandbox_1.HOUR_S, clock.pace);
}
/** The start (sim ms) of the cycle that moment `sim` is in, for cycles of `minutes`. */
function cycleStart(sim, minutes) {
    const length = (0, sandbox_1.cycleMs)(minutes);
    return cycle_1.CYCLE_EPOCH + Math.floor((sim - cycle_1.CYCLE_EPOCH) / length) * length;
}
/** How fast and how slow a world may go to get back in step while it is in view (times its own pace), and how much of the gap it takes a second. */
exports.CATCH = { fast: 3, slow: 0.5, gain: 2 };
/** Real seconds between two frames past which the page was asleep: nobody was looking. */
exports.ASLEEP_S = 5;
/** A glide back to the shared moment ([ NOW ]) carries the worlds over at most this much world time; from farther off it begins this near. */
exports.GLIDE_MOST = 30;
const newLine = () => ({ orbit: 0, day: 0, air: 0, start: 0, real: -1, clock: null, off: null });
exports.newLine = newLine;
/** The line moved on to real time `real`. `minutes`: the cycle's length. */
function moveLine(line, clock, real, minutes, running) {
    const was = line.clock;
    const before = line.real;
    if (real === before && clock === was)
        return 'none';
    line.real = real;
    line.clock = clock;
    const elapsed = before < 0 ? 0 : Math.max(0, (real - before) / 1000);
    const shown = (0, sandbox_1.simNow)(clock, real);
    // The web: no world is in view, so the line may start its count at the cycle on the screen.
    if (running === null || before < 0)
        line.start = cycleStart(shown, minutes);
    const to = (time) => void ([line.orbit, line.day, line.air] = [time, time, time]);
    if (was === null || before < 0) {
        to(worldTime(clock, real, line.start));
        return 'set';
    }
    if (!clock.own) {
        const now = (real - line.start) / 1000;
        if (clock.glide !== null && real - clock.glide.startReal < sandbox_1.GLIDE_MS) {
            // [ NOW ], SANDBOX closed: over with the cosmos's own glide.
            const first = line.off === null || was.glide?.startReal !== clock.glide.startReal;
            const near = (gap) => Math.max(-exports.GLIDE_MOST, Math.min(exports.GLIDE_MOST, gap));
            if (first)
                line.off = { orbit: near((running?.at.orbit ?? line.orbit) - now), day: near((running?.at.day ?? line.day) - now), air: near((running?.at.air ?? line.air) - now) };
            const left = 1 - (0, cycle_1.ease)((real - clock.glide.startReal) / sandbox_1.GLIDE_MS);
            const off = line.off;
            [line.orbit, line.day, line.air] = [now + off.orbit * left, now + off.day * left, now + off.air * left];
            return 'set';
        }
        line.off = null;
        if (running === null || running.plain) {
            to(now);
            return elapsed > exports.ASLEEP_S ? 'set' : 'on';
        }
    }
    else {
        line.off = null;
        // The moment moved by hand (the strip dragged, WATCH THE CYCLE, a scene's): the worlds are at that moment's hour.
        // (Both asked at the moment it was changed: it reaches the sky a frame or two later.)
        if (was !== clock && Math.abs((0, sandbox_1.simNow)(clock, clock.anchorReal) - (0, sandbox_1.simNow)(was, clock.anchorReal)) > 1) {
            to(worldTime(clock, real, line.start));
            return 'set';
        }
        // Paused, or another pace: from where the world on the screen is, so a pause stands and REAL TIME makes nothing up.
        if (was !== clock && running !== null && !sameRun(was, clock))
            [line.orbit, line.day, line.air] = [running.at.orbit, running.at.day, running.at.air];
    }
    const pace = running ?? { orbit: ownRate(clock), day: ownRate(clock), air: ownRate(clock) };
    line.orbit = Math.max(Math.min(0, line.orbit), line.orbit + pace.orbit * elapsed);
    line.day = Math.max(Math.min(0, line.day), line.day + pace.day * elapsed);
    line.air = Math.max(Math.min(0, line.air), line.air + pace.air * elapsed);
    return elapsed > exports.ASLEEP_S ? 'set' : 'on';
}
/** (The page tells the sky its clock again each second, as a copy: the same clock.) */
const sameRun = (a, b) => a.own === b.own && a.paused === b.paused && a.pace === b.pace && a.speed === b.speed;
/** World seconds a real second on the web, on a clock of your own: as a galaxy at TIME 1 would run on it. */
const ownRate = (clock) => (clock.paused ? 0 : clock.pace > 0 && clock.pace < sandbox_1.HOUR_S ? clock.pace / sandbox_1.HOUR_S : 1);
/**
 * How far one hand of a world is moved before its next step to follow the line: `gap` the line less where it is, `rate` its pace
 * (seconds a second, signed), `elapsed` the real seconds since the last. `free`: set right at once.
 */
function follow(gap, rate, elapsed, free) {
    const left = gap - rate / 60;
    if (free)
        return left;
    if (rate === 0)
        return 0;
    const way = Math.sign(rate);
    // (A frame that took long may make up more, up to a tenth of a second's worth.)
    const frame = Math.min(0.1, Math.max(1 / 60, elapsed));
    const most = (exports.CATCH.fast * frame - 1 / 60) * Math.abs(rate);
    const least = ((exports.CATCH.slow - 1) / 60) * Math.abs(rate);
    return way * Math.max(least, Math.min(most, way * left * Math.min(1, exports.CATCH.gain * frame)));
}
