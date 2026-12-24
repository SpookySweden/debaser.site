"use strict";
/**
 * MAP INTUITIVE N2, CLICK A GALAXY TO GO TO IT (Luke, 2026-12-12: "Build all five"; idea 2 as described: "A quick click
 * glides the map until the galaxy is in the middle and its shape can be seen. A second click, or the wheel, goes in. Press
 * and hold still burns it or drops a hole."). What a press on a galaxy of the web means, kept here; `sim.ts` and `dive.ts`
 * only hook it up.
 *
 * - A press on a galaxy waits `GO.quick` ms before it acts as POINTER's press (FRICTION burns, BLACK HOLE drops one): let go
 *   sooner, within `GO.still` cells, and it was a click. A drag is a drag, as before.
 * - A click glides the map until that galaxy is in the middle, at least `GO.zoom` close (its shape shows); a click on it
 *   again (or where the first was) goes in, as the + key does from there. The wheel rolled where the click was goes in too.
 * - Any roll or key of the user's (`zoomAbout`) takes over from the glide.
 *
 * Pure: the clock's time comes in from the caller.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.clickedTo = exports.goingTo = exports.goingIn = exports.GO = void 0;
exports.goOf = goOf;
exports.pressedDot = pressedDot;
exports.goPress = goPress;
exports.goHeld = goHeld;
exports.goRelease = goRelease;
exports.stopGo = stopGo;
exports.forgetGo = forgetGo;
exports.goIn = goIn;
exports.wheelMeansGo = wheelMeansGo;
exports.GO = {
    /** How long (ms) a press may last and still be a click. */
    quick: 250,
    /** How far (cells) the pointer may move from the click and still mean that click's galaxy (the drag's own `GRIP.click`). */
    still: 2,
    /** The least zoom a glide ends at: a galaxy's shape shows from about 16 (the halo's widest). */
    zoom: 18,
    /** On (checks turn it off to compare with the old press). */
    on: true,
};
const GOES = new WeakMap();
/** The click state of a cosmos (its `root`). */
function goOf(root) {
    let go = GOES.get(root);
    if (go === undefined) {
        go = { pending: null, to: -1, px: 0, py: 0, gliding: false, inward: false };
        GOES.set(root, go);
    }
    return go;
}
/**
 * The galaxy a press at (x, y) is on: the one pointed at (`dot`), else the galaxy the last click sent the map to when this
 * press is where that click was (it has glided away from under the pointer). -1: none, the press acts at once.
 */
function pressedDot(root, x, y, dot) {
    if (!exports.GO.on)
        return -1;
    if (dot >= 0)
        return dot;
    const go = goOf(root);
    return go.to >= 0 && Math.hypot(x - go.px, y - go.py) <= exports.GO.still ? go.to : -1;
}
/** A press on galaxy `dot` begins: nothing happens yet. */
function goPress(root, now, x, y, dot) {
    goOf(root).pending = { at: now, x, y, dot, acted: false };
}
/**
 * Each step while pressed: 'wait' while it may still be a click (no burning, no hole yet), 'due' once, the step it became a
 * hold (POINTER's press happens then), else null (as before: no press on a galaxy, or held past the wait).
 */
function goHeld(root, now, far) {
    const p = goOf(root).pending;
    if (p === null || p.acted)
        return null;
    if (far > exports.GO.still) {
        p.acted = true;
        return null;
    }
    if (now - p.at < exports.GO.quick)
        return 'wait';
    p.acted = true;
    return 'due';
}
/**
 * The press let go, `far` cells from where it began: a click sends the map to its galaxy ('glide'), or, on the galaxy the
 * last click sent it to, in ('in'); else null.
 */
function goRelease(root, now, far) {
    const go = goOf(root);
    const p = go.pending;
    go.pending = null;
    if (p === null || p.acted || far > exports.GO.still || now - p.at >= exports.GO.quick)
        return null;
    if (p.dot === go.to) {
        go.inward = true;
        go.gliding = false;
        return 'in';
    }
    go.to = p.dot;
    go.px = p.x;
    go.py = p.y;
    go.gliding = true;
    go.inward = false;
    return 'glide';
}
/** A roll or key of the user's takes over: no glide, no going in (the click's galaxy is still meant where it was). */
function stopGo(root) {
    const go = goOf(root);
    go.gliding = false;
    go.inward = false;
}
/** All of it forgotten (a dive, a move of the web by hand, home). */
function forgetGo(root) {
    const go = goOf(root);
    go.pending = null;
    go.to = -1;
    go.gliding = false;
    go.inward = false;
}
/** In to the clicked galaxy (a roll where the click was). */
function goIn(root) {
    const go = goOf(root);
    if (go.to < 0)
        return;
    go.inward = true;
    go.gliding = false;
}
/** Whether the map is on its way in to a clicked galaxy (`dive.ts` dives once it is drawn as far in as it goes). */
const goingIn = (root) => goOf(root).inward;
exports.goingIn = goingIn;
/** The galaxy the map is gliding or going to (-1: none). */
const goingTo = (root) => {
    const go = goOf(root);
    return go.gliding || go.inward ? go.to : -1;
};
exports.goingTo = goingTo;
/** The galaxy the last click chose, until the map is moved by hand, dived or sent home (-1: none): it keeps the bracket, so a second click or a roll is seen to mean it. */
const clickedTo = (root) => goOf(root).to;
exports.clickedTo = clickedTo;
/** Whether a roll at the pointer means the clicked galaxy (the pointer still where the click was). */
function wheelMeansGo(root, pointer) {
    if (!exports.GO.on || pointer === null)
        return false;
    const go = goOf(root);
    return go.to >= 0 && Math.hypot(pointer.x - go.px, pointer.y - go.py) <= exports.GO.still;
}
