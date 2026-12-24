"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.TWO_BARS_MIN = exports.subscribeToBarLayout = exports.barLayoutState = void 0;
exports.swapBars = swapBars;
exports.setBarOrder = setBarOrder;
exports.setBarsShape = setBarsShape;
exports.twoBarsHere = twoBarsHere;
exports.useTwoBarsHere = useTwoBarsHere;
exports.setBarCarrying = setBarCarrying;
exports.halfOf = halfOf;
const react_1 = require("react");
const window_slot_1 = require("./window-slot");
const ORDER_KEY = 'debaser.bar-order.v1';
function readOrder() {
    try {
        const stored = window.localStorage.getItem(ORDER_KEY);
        return stored === 'room-left' ? 'room-left' : 'personal-left';
    }
    catch {
        return 'personal-left';
    }
}
const slot = (0, window_slot_1.createWindowSlot)({
    order: typeof window === 'undefined' ? 'personal-left' : readOrder(),
    two: false,
    carrying: null,
});
exports.barLayoutState = slot.state;
exports.subscribeToBarLayout = slot.subscribe;
function remember(order) {
    try {
        window.localStorage.setItem(ORDER_KEY, order);
    }
    catch {
        // Storage blocked: the order holds for this visit.
    }
}
/** The ⇄ key, and the carry's crossing: the two bars trade halves. */
function swapBars() {
    const now = slot.state();
    const order = now.order === 'personal-left' ? 'room-left' : 'personal-left';
    remember(order);
    slot.set({ ...now, order });
}
/** Sets the order outright (a carry that is put back with Esc). */
function setBarOrder(order) {
    const now = slot.state();
    if (now.order === order)
        return;
    remember(order);
    slot.set({ ...now, order });
}
/** The foot says whether both bars are showing. */
function setBarsShape(two) {
    const now = slot.state();
    if (now.two !== two)
        slot.set({ ...now, two });
}
/**
 * The ONE width test for "can two bars stand here?" (Luke, 2026-12-17: narrower than this "it should remain a switch only"). From this
 * width up the foot holds PERSONAL and ROOM side by side, and your music and a room sound together; below it there is one full-width
 * bar with the switch key, one thing sounding at a time, as before. Asked wherever the answer matters, the window's width and nothing
 * else: never whether the bars are showing (a folded foot is still a wide window).
 */
exports.TWO_BARS_MIN = 1000;
const TWO_BARS_QUERY = `(min-width: ${exports.TWO_BARS_MIN}px)`;
function twoBarsHere() {
    return typeof window !== 'undefined' && window.matchMedia(TWO_BARS_QUERY).matches;
}
function subscribeToWidth(notify) {
    const query = window.matchMedia(TWO_BARS_QUERY);
    query.addEventListener('change', notify);
    return () => query.removeEventListener('change', notify);
}
/** `twoBarsHere`, kept current as the window is resized across the line. */
function useTwoBarsHere() {
    return (0, react_1.useSyncExternalStore)(subscribeToWidth, twoBarsHere, () => false);
}
function setBarCarrying(carrying) {
    const now = slot.state();
    if (now.carrying !== carrying)
        slot.set({ ...now, carrying });
}
/** Which half a bar stands in: 0 the left, 1 the right. */
function halfOf(name, order) {
    return (name === 'personal') === (order === 'personal-left') ? 0 : 1;
}
