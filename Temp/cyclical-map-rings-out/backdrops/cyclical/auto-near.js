"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stepOf = exports.newNear = exports.STEPS = exports.NEAR = exports.autoDots = exports.COMES = exports.AUTO_DOTS = void 0;
exports.resetNear = resetNear;
exports.shedNear = shedNear;
exports.watchNear = watchNear;
const governor_1 = require("./governor");
/** The reading that asks the page for the bigger dots, and what the page makes of it: only with DETAIL on AUTO and DOT SIZE as it comes (`COMES`, `def.ts`'s; one picked is kept), so 5 and never over Luke's 6. */
exports.AUTO_DOTS = 'auto-dot';
exports.COMES = 4;
const autoDots = (readings, own) => own !== null && own.detail === 'auto' && own.cell === exports.COMES && readings.some((each) => each.id === exports.AUTO_DOTS) ? 1 : 0;
exports.autoDots = autoDots;
const PLACES = ['galaxy', 'heart', 'star', 'world', 'ground'];
/**
 * `over`: a middle frame longer than this (ms, of the 16.7 there are; the page needs the rest) is slow. `calm`: the share of it a frame
 * must be under to climb back to each step: near 1 where a step saves little, lower for the dots, which save a quarter or more, so
 * a climb is only tried where it should hold. `holds`: a place counts once it has been the place this long; `settles`: and its frames
 * after this (what is made on arriving is not what staying there costs). `fades`: seconds for the night sky's whole share.
 */
exports.NEAR = { over: 14, window: 2500, least: 5, quiet: 30000, backoff: 4, calm: [0.88, 0.88, 0.68], holds: 1000, settles: 2000, fades: 4 };
/** Each step: the sky's own level (`skydial.ts` shedOf) and how much of the night sky's faintest specks is kept. */
exports.STEPS = [{ level: 0, night: 1 }, { level: 2, night: 0.5 }, { level: 4, night: 0.25 }, { level: 4, night: 0.25 }];
const DOT = exports.STEPS.length - 1;
const ladder = (calm) => (0, governor_1.newGovernor)({ rungs: calm.length + 1, budgetMs: exports.NEAR.over, window: exports.NEAR.window, least: exports.NEAR.least, quietMs: exports.NEAR.quiet, backoff: exports.NEAR.backoff, calm });
const newNear = () => ({
    at: Object.fromEntries(PLACES.map((place) => [place, ladder(exports.NEAR.calm)])),
    carry: ladder(exports.NEAR.calm.slice(-1)),
    place: null, next: null, since: 0, here: 0, last: -1, night: 1, dot: false, steps: exports.STEPS.length, held: false, ground: 0,
});
exports.newNear = newNear;
function resetNear(n) {
    for (const place of PLACES)
        (0, governor_1.reset)(n.at[place]);
    Object.assign(n, { place: null, next: null, last: -1, night: 1, dot: false, held: false, ground: 0 });
}
const stepOf = (n) => (n.place === null ? 0 : (0, governor_1.rungOf)(n.at[n.place]));
exports.stepOf = stepOf;
/** What the galaxy's own picture sheds now (`StarState.gov`). `ground`: the ground's own step as it counted it, let through after all of these. */
function shedNear(n, ground) {
    n.ground = (0, exports.stepOf)(n) !== n.steps - 1 ? 0 : n.held ? n.ground : ground;
    return { level: exports.STEPS[(0, exports.stepOf)(n)].level, night: n.night, ground: n.ground };
}
/**
 * One frame that took `ms`, at `now`. `at`: where the viewer is; null: on the way somewhere (nothing is judged); `'web'`: out of every
 * galaxy (nothing is shed from here, and each place keeps what it learnt). `dots`: whether the page may make them bigger. `held`: SANDBOX's
 * time stands still, or as good as (paused, REAL TIME): the picture is one to look at, so nothing is judged, nothing steps and nothing fades;
 * a place gone to meanwhile is as it was left, and is come to afresh once time goes on.
 */
function watchNear(n, at, ms, now, dots = true, held = false) {
    // (A tab hidden, a sleep: the place is come to afresh.)
    if (held || now - n.last > governor_1.JUMP_MS)
        n.here = now;
    n.held = held;
    const dt = n.last < 0 ? 0 : Math.max(0, Math.min(0.1, (now - n.last) / 1000));
    n.last = now;
    if (at === 'web') {
        Object.assign(n, { place: null, next: null, dot: false });
        return;
    }
    // (Coming in from the web, on the way to a star or not, it is the galaxy that is in view.)
    const place = at ?? (n.place === null ? 'galaxy' : null);
    if (place === null || place === n.place)
        n.next = null;
    else if (n.place !== null && n.next !== place)
        [n.next, n.since] = [place, now];
    else if (n.place === null || now - n.since >= exports.NEAR.holds) {
        // (The first place after the web has no picture before it to go over from: its night sky is there at once as it was left.)
        // (And with time held nothing fades, so it is there at once too.)
        if (n.place === null || held)
            n.night = exports.STEPS[(0, governor_1.rungOf)(n.at[place])].night;
        // Between a sun, its worlds and their ground the dots stay as they are until there is room, rather than changing at every stop.
        if (place === 'galaxy')
            n.dot = false;
        (0, governor_1.reset)(n.carry);
        n.carry.rung = 1;
        [n.place, n.next, n.here] = [place, null, now];
    }
    if (n.place === null || held)
        return;
    const g = n.at[n.place];
    g.rungs = n.steps = dots ? exports.STEPS.length : DOT;
    g.rung = Math.min(g.rung, g.rungs - 1);
    const judged = place === n.place && now - n.here >= exports.NEAR.settles;
    const was = (0, governor_1.rungOf)(g);
    if (judged)
        (0, governor_1.feed)(g, ms, now);
    if ((0, governor_1.rungOf)(g) === DOT)
        n.dot = true;
    else if (n.dot && (was === DOT || (judged && (0, governor_1.feed)(n.carry, ms, now) === 0)))
        n.dot = false;
    const to = exports.STEPS[(0, governor_1.rungOf)(g)].night;
    n.night += Math.sign(to - n.night) * Math.min(Math.abs(to - n.night), dt / exports.NEAR.fades);
}
