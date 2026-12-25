"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STEADY_ROLLS = exports.STEADY_GAP = exports.notInFront = exports.CLICK = void 0;
exports.starsPress = starsPress;
exports.dragStep = dragStep;
exports.panOpen = panOpen;
exports.bodyUnder = bodyUnder;
exports.wheelAt = wheelAt;
exports.pressSky = pressSky;
exports.clickSky = clickSky;
const terrain_1 = require("./terrain");
const stages_1 = require("./stages");
const universe_1 = require("./universe");
const draw_lists_1 = require("./draw-lists");
const flights_1 = require("./flights");
const framing_1 = require("./framing");
const long_roll_1 = require("./long-roll");
const near_ways_1 = require("./near-ways");
const hands_1 = require("./hands");
const state_1 = require("./state");
const storms_1 = require("./storms");
const whereabouts_1 = require("./whereabouts");
const world_way_1 = require("./world-way");
/** A warp jump. */
function starsPress(state) {
    state.hyper = state_1.HYPER_SECONDS;
}
/** How far (in dots) a press may wander before it is a drag, not a click. */
exports.CLICK = 2;
const STILL = [0, 0];
/** How far the hand moved this step while it holds the bare desk with nothing in it; [0, 0] when it doesn't. */
function dragStep(state, env) {
    const pointer = env.pointer;
    if (state.sb.grab !== null || pointer === null || !pointer.down) {
        state.dragX = null;
        state.dragY = null;
        return STILL;
    }
    const dx = state.dragX === null || state.dragY === null ? 0 : pointer.x - state.dragX;
    const dy = state.dragX === null || state.dragY === null ? 0 : pointer.y - state.dragY;
    state.dragX = pointer.x;
    state.dragY = pointer.y;
    if (state.pending !== null)
        state.pending.moved += Math.hypot(dx, dy);
    return dx === 0 && dy === 0 ? STILL : [dx, dy];
}
/** Out in the open a drag pans: the sky goes with the hand (in DRIFT the gaze turns and tips; in RUSH the heading). */
function panOpen(state, values, dx, dy) {
    const { camera } = state;
    const turn = Math.atan(dx / camera.focal);
    const tip = Math.atan(dy / camera.focal);
    if ((0, state_1.rushMode)(values)) {
        camera.yaw -= turn;
        camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + tip));
        (0, universe_1.aimCamera)(camera);
    }
    else {
        state.gaze -= turn;
        state.tilt = Math.max(-1.1, Math.min(1.1, state.tilt + tip));
    }
}
/**
 * The sun or planet drawn under a spot out in the open, as [system, planet] (planet -1: the sun); null: nothing near.
 * Read-only (exported for CYCLICAL OMEGA's hover label, SPEC-starfield-3 R5): it reads the last picture and writes nothing.
 */
function bodyUnder(state, x, y) {
    if (draw_lists_1.drawnBy.is !== state) {
        // Another sky was drawn last (never on the page, which has one): its suns only, as they were last drawn.
        const k = (0, hands_1.sunUnder)(state, { systems: state.systems.length }, x, y, 5);
        return k < 0 ? null : [k, -1];
    }
    const s = draw_lists_1.scratch;
    let best = -1;
    let bestGap = Infinity;
    // (G1: a drawn depth is the frame's, the ruler's g times the galaxy's; the old reach is the galaxy's.)
    const far = stages_1.NEAR_FAR * state.span * (state.ruler.of >= 0 ? state.ruler.g : (0, whereabouts_1.starsOf)(state));
    for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1) {
        // Moons, black holes and what POWERS added (no system of its own) are not followed.
        if (s.kind[n] > 1 || s.system[n] < 0)
            continue;
        // Past the old reach (a big system drawn WHOLE far off, R1201-11): not followed by a click, as before.
        if (s.depth[n] > far)
            continue;
        const gap = Math.hypot(s.sx[n] - x, s.sy[n] - y);
        // A sun is easy to hit (as before: 5 dots); a planet within its size and two dots more; the nearer of two that overlap.
        const reach = s.kind[n] === 0 ? Math.max(5, s.rad[n] + 1) : Math.max(3.5, s.rad[n] + 2);
        // OMEGA: what is behind a black hole's disc is not there to point at, through it or beside it.
        if (gap < reach && state.features.omega && (behindHole(x, y, s.depth[n]) || behindHole(s.sx[n], s.sy[n], s.depth[n])))
            continue;
        if (gap < reach && (gap < bestGap || (gap === bestGap && best >= 0 && s.depth[n] < s.depth[best])))
            [best, bestGap] = [n, gap];
    }
    // OMEGA (BODY EDITOR B6): what the pointer is ON covers what is behind it: over a world's face, a sun behind that world was
    // the nearer middle, so its name was read there and its card opened.
    if (state.features.omega && best >= 0) {
        for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1) {
            if (s.kind[n] !== 1 || s.system[n] < 0 || s.depth[n] >= s.depth[best] || !(Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n]))
                continue;
            best = n;
        }
    }
    if (best < 0) {
        if (state.features.omega && behindHole(x, y, Infinity))
            return null;
        // A STAR TO CLICK (R1201-14 step 2): nothing near there, so a far coloured star there is its system's sun.
        const star = farStarUnder(x, y);
        return star < 0 ? null : [star, -1];
    }
    return s.kind[best] === 0 ? [s.system[best], -1] : [s.system[best], (s.which[best] - 1) % 16];
}
/** Whether a drawn thing is a giant hole that is not in front of the camera: it is on no spot of the screen. */
const notInFront = (n) => draw_lists_1.scratch.kind[n] === 4 && draw_lists_1.scratch.which[n] < 0;
exports.notInFront = notInFront;
/** Whether a spot is on the disc of a black hole the last picture drew, one nearer than a depth. */
function behindHole(x, y, depth) {
    const s = draw_lists_1.scratch;
    for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1)
        if (s.kind[n] >= 3 && !(0, exports.notInFront)(n) && s.depth[n] < depth && Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n])
            return true;
    return false;
}
/** The system whose far star the last picture drew nearest a spot, within FAR_PICK cells; -1: none. */
function farStarUnder(x, y) {
    let best = -1;
    let bestGap = draw_lists_1.FAR_PICK;
    for (let n = 0; n < draw_lists_1.farPick.n; n += 1) {
        const gap = Math.hypot(draw_lists_1.farPick.sx[n] - x, draw_lists_1.farPick.sy[n] - y);
        if (gap <= bestGap)
            [best, bestGap] = [draw_lists_1.farPick.k[n], gap];
    }
    return best;
}
/** Back down to the sun followed from the PULL-BACK, flown to as a click on a sun flies (the zoom as it first fits). */
function comeBack(state, values) {
    const visit = state.visit;
    if (visit.heart !== undefined)
        return (0, flights_1.goToHeart)(state, visit.system, values);
    (0, flights_1.goTo)(state, visit.system, values, -1);
    Object.assign(state.visit, { zoom: 1, shown: 1, swing: 0 });
}
/** OMEGA: rolls further apart than this (seconds) are a hand's steady notches, not a flick; this many at a far zoom step out. */
exports.STEADY_GAP = 0.08;
exports.STEADY_ROLLS = 2;
/**
 * The wheel (R1130-41: "zooming on planets"): toward what the pointer is over. In a visit, rolled in over another of its
 * planets (or its sun) it follows that one, anywhere else it comes nearer; rolled out it goes farther, and when it is as far
 * as it goes, out a step: from a planet to its sun, from the sun back to the open sky. Out in the open, rolled in over a sun
 * or a planet it flies to it and follows it; elsewhere it does nothing (the wheel never jumps you somewhere you didn't point).
 * In OMEGA (`features.omega`) the wheel stays with the planet followed (`keepsTo`).
 */
function wheelAt(state, inward, values, pointer) {
    (0, flights_1.endFlight)(state, values);
    const visit = state.visit;
    const [inBy, outBy] = state.features.omega ? [0.8, 1.25] : [0.82, 1.22];
    if (visit === null) {
        if (!inward || pointer === null)
            return;
        const hit = bodyUnder(state, pointer.x, pointer.y);
        if (hit !== null)
            (0, flights_1.goTo)(state, hit[0], values, hit[1], true);
        return;
    }
    if (inward) {
        const under = pointer === null ? -2 : pickedInVisit(state, visit, pointer.x, pointer.y);
        const kept = pointer !== null && state.features.omega && keepsTo(state, visit, under, pointer.x, pointer.y) ? -2 : under;
        // (NEAR WAYS: a world is meant only once it stands clear of its sun: far out it lies under a pointer kept on the SUN, and the whole system was skipped for it.)
        const ways = (0, near_ways_1.nearly)('way') && (0, whereabouts_1.readableIn)(state) && !state.rushing && visit.heart === undefined;
        const picked = ways && pointer !== null && kept >= 0 && kept !== visit.planet && !(visit.planet < 0 ? clearOfSun(state, visit, kept) : (0, world_way_1.meansAnother)(visit, pointer.x, pointer.y)) ? -2 : kept;
        // Out in the PULL-BACK, rolled in over another star it flies there (A STAR TO CLICK). Nearer in, the wheel only comes
        // nearer: the pointer wandering over a faint star while zooming on a sun never jumps you somewhere else.
        const other = picked === -2 && pointer !== null && (0, framing_1.pulledBack)(visit) > 0 ? bodyUnder(state, pointer.x, pointer.y) : null;
        if (ways && pointer !== null && picked >= 0 && picked !== visit.planet)
            (0, world_way_1.setOff)(state, picked, values, pointer.x, pointer.y);
        else if (picked > -2 && picked !== visit.planet)
            (0, flights_1.goTo)(state, visit.system, values, picked, true);
        else if (other !== null && other[0] !== visit.system)
            (0, flights_1.goTo)(state, other[0], values, other[1], true);
        else if ((0, framing_1.waysOut)(state, visit))
            visit.zoom = Math.max((0, framing_1.zoomLeast)(state, visit, values), (0, world_way_1.wayRolled)(visit, visit.zoom, true));
        else
            visit.zoom = (ways && (0, near_ways_1.nearly)('long') ? (0, long_roll_1.gulfRolled)(visit.zoom, true) : null) ?? Math.max((0, framing_1.zoomLeast)(state, visit, values), visit.zoom / ((0, framing_1.heartStep)(state, visit) ?? 1 / inBy));
        return;
    }
    // A flick (a trackpad or a free-spinning wheel sends many rolls at once) stops at the far zoom: a step out, planet to sun or
    // a sun on into the PULL-BACK, needs a fresh roll after a pause, so one hard flick never throws you out of what you follow.
    // Once in the PULL-BACK it backs away roll by roll to its end and stays there (NEVER LOST: it no longer leaves by itself).
    const gap = state.clock - state.wheelOut;
    state.wheelOut = state.clock;
    // NEAR WAYS: out from a world as one came in to it, roll for roll, and on to its sun where that was left: no stop between them, so no pause is asked for.
    if ((0, framing_1.waysOut)(state, visit)) {
        const next = (0, world_way_1.wayRolled)(visit, visit.zoom, false);
        if (next < (0, framing_1.topOf)(state, visit, values) * 0.9999) {
            visit.zoom = next;
            if (next > framing_1.ZOOM_SYSTEM * (visit.first ?? 1))
                (0, world_way_1.wayBack)(state, visit, values);
            return;
        }
        stepOut(state, visit, values);
        const sun = state.visit;
        if (sun !== null && sun.arrive >= 1)
            sun.zoom = Math.min((0, framing_1.zoomMost)(state, sun, values), visit.way?.sun ?? sun.shown * outBy);
        return;
    }
    // OMEGA: a steady roll (a notch at a time, as a hand turns a mouse's wheel) steps out too, one notch's beat at the stop: rolled out
    // steadily from a planet it never left (Luke, 2026-12-11: zooming out is "really buggy"; CYCLICAL's steady drive). A flick's
    // burst comes faster than STEADY_GAP and still stops there.
    const stop = visit.planet >= 0 ? (0, framing_1.planetMost)(state, visit, values) : framing_1.ZOOM_SYSTEM;
    const atStop = visit.zoom >= stop && (visit.planet >= 0 || visit.zoom === framing_1.ZOOM_SYSTEM);
    state.wheelSteady = state.features.omega && atStop && gap > exports.STEADY_GAP ? (state.wheelSteady ?? 0) + 1 : 0;
    const fresh = gap > 0.4 || state.wheelSteady >= exports.STEADY_ROLLS;
    if (visit.zoom < stop)
        visit.zoom = Math.min(stop, visit.zoom * ((0, framing_1.heartStep)(state, visit) ?? outBy));
    else if (visit.planet >= 0) {
        if (fresh)
            stepOut(state, visit, values);
    }
    else if (visit.zoom > framing_1.ZOOM_SYSTEM || fresh)
        visit.zoom = Math.min((0, framing_1.zoomMost)(state, visit, values), visit.zoom * outBy);
}
/**
 * Out from a planet to its sun. OMEGA, on the road: no flight, the sun followed from just where it is drawn (`StarState.halt`),
 * the road's cell the planet kept going on with it, so what was picked stays under the pointer (DIVE.md's rule 2: "the picked
 * thing stays under the pointer at every scale"). Flown to by a click, it kept none: its sun is what is looked at then, turned to gently (`Visit.carry`).
 */
function stepOut(state, visit, values) {
    (0, flights_1.goTo)(state, visit.system, values, -1, true);
    const sun = state.visit;
    if (!state.features.omega || state.halt === undefined || sun === null)
        return;
    state.halt(state, sun, values, visit);
}
/**
 * OMEGA: whether a roll in keeps to the planet followed, though another body of its system (`under`) is nearest the pointer.
 * Close in, the planet's middle is off the screen and its sun, huge behind it, is all there is to point at: rolling down to
 * a planet threw you to its sun, every time (2026-12-11, `scripts/drive-omega-journey.cjs`). So it never goes to the sun
 * (a click on it does, or rolling out); nor to another planet on the way here, once rolled in at all, or over this one's disc.
 */
function keepsTo(state, visit, under, x, y) {
    if (visit.heart !== undefined)
        return true;
    if (visit.planet < 0)
        return false;
    // (SECTION 24: while the planet's system is still opening (its gear under the full width) the camera aims at where the planet WILL be and it is drawn nearer its sun, so another world can sit under the pointer: the roll stays with the planet followed.)
    const full = (0, whereabouts_1.sunIn)(state);
    const gear = state.gear[visit.system];
    if (full !== 1 && gear > 0 && gear < full - 1e-6)
        return true;
    if (under < 0 || visit.arrive < 1 || visit.zoom < (visit.first ?? 1) * 0.99)
        return true;
    const gap = Math.hypot(state.pickX[visit.planet] - x, state.pickY[visit.planet] - y);
    return gap < state.pickR[visit.planet] + 2;
}
/** NEAR WAYS: whether a world is drawn clear of its sun's edge, or the sun is not in the picture at all. */
function clearOfSun(state, visit, planet) {
    const x = state.lastX[visit.system];
    return Number.isNaN(x) || Math.hypot(state.pickX[planet] - x, state.pickY[planet] - state.lastY[visit.system]) >= world_way_1.CLEAR_OF_SUN + state.sunR;
}
/** In a visit, which of its bodies is drawn under a spot: a planet's number, -1 the sun, -2 neither. */
function pickedInVisit(state, visit, x, y) {
    let best = -2;
    let bestGap = Infinity;
    const sunX = state.lastX[visit.system];
    if (!Number.isNaN(sunX)) {
        const gap = Math.hypot(sunX - x, state.lastY[visit.system] - y);
        if (gap < Math.max(4, state.sunR) && gap < bestGap)
            [best, bestGap] = [-1, gap];
    }
    for (let p = 0; p < state.pickX.length; p += 1) {
        if (Number.isNaN(state.pickX[p]))
            continue;
        const gap = Math.hypot(state.pickX[p] - x, state.pickY[p] - y);
        if (gap < Math.max(3.5, state.pickR[p] + 2) && gap < bestGap)
            [best, bestGap] = [p, gap];
    }
    return best;
}
/**
 * A press on the bare background (R1130-41; Luke, 2026-11-30: "by default you can accidentallly click and move a planet when
 * trying to pan around, make panning around and zooming on planets and following them the default mode"). A plain press
 * moves nothing: it waits to be told from a drag. Dragged, the view pans; let go where it was pressed, it is a click
 * (`clickSky`). A body is moved only on purpose: with SHIFT held (`move`), or with PRESS set to MOVE; PRESS's other POWERS
 * (SUN, PLANET, BLACK HOLE, WELL, NOVA) still act at once when chosen, and SHIFT does what MOVE does whatever PRESS is.
 */
function pressSky(state, x, y, values, env, move = false) {
    const chosen = typeof values.press === 'string' ? values.press : 'look';
    const terrain = state.visit?.terrain;
    if (terrain !== undefined && terrain !== null) {
        // TERRAIN H3: on the terrain camera a press grabs the ground under it (nothing held off the planet), or with SHIFT turns
        // the view; never a click that leaves. PRESS's own POWERS still act when chosen.
        if (!move && chosen !== 'look' && (0, hands_1.pressPower)(state, x, y, values, chosen, env?.random ?? Math.random))
            return;
        terrain.turning = move;
        terrain.lastX = x;
        terrain.lastY = y;
        const half = Math.max(1, state.h / 2);
        if (!move)
            (0, terrain_1.cameraGrab)(terrain.c, (x - state.w / 2) / half, (y - state.h / 2) / half);
        return;
    }
    const power = move ? 'move' : chosen;
    if (power !== 'look' && (0, hands_1.pressPower)(state, x, y, values, power, env?.random ?? Math.random))
        return;
    // The drag is measured from here: the first step already counts how far the hand has gone since the press.
    state.pending = { x, y, moved: 0 };
    state.dragX = x;
    state.dragY = y;
}
/**
 * A click on the bare background (let go where it was pressed). In a visit: a planet clicked is followed, the sun clicked
 * is looked at again, another star (near or far) is flown to; anywhere else nothing (out in the PULL-BACK: the open sky).
 * Out in the open: a sun, planet or far star clicked is flown to and followed; the empty sky is a warp jump.
 */
function clickSky(state, x, y, values) {
    const visit = state.visit;
    if (visit !== null) {
        const best = pickedInVisit(state, visit, x, y);
        // STORMS: a click in one's ring on the planet followed rides it.
        if (state.features.omega && best >= 0 && best === visit.planet && (0, storms_1.stormUnder)(state.storms, x, y))
            return;
        if (best > -2 && (best !== visit.planet || visit.heart !== undefined))
            (0, flights_1.goTo)(state, visit.system, values, best);
        else if (best === -2) {
            // A STAR TO CLICK (R1201-14 step 2): another star clicked, near or far, is flown to and followed; the star followed,
            // clicked out in the PULL-BACK, is flown back down to. Out in the PULL-BACK a click on nothing goes back to the open sky
            // (the coordinator's default for R1201-14, Q4 A); nearer in, nothing, as before.
            const hit = bodyUnder(state, x, y);
            const out = (0, framing_1.pulledBack)(visit) > 0;
            if (hit !== null && hit[0] !== visit.system)
                (0, flights_1.goTo)(state, hit[0], values, hit[1]);
            else if (hit !== null && out)
                comeBack(state, values);
            else if (hit === null && out)
                (0, flights_1.leaveVisit)(state);
        }
        return;
    }
    const hit = bodyUnder(state, x, y);
    if (hit !== null)
        (0, flights_1.goTo)(state, hit[0], values, hit[1]);
    else
        starsPress(state);
}
