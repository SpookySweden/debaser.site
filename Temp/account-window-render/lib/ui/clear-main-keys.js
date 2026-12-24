"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mainKeyBoxes = mainKeyBoxes;
exports.clearPlace = clearPlace;
exports.clearMainKeys = clearMainKeys;
const window_layout_1 = require("./window-layout");
/**
 * A docked window that stays open across pages keeps out of the way of each page's main keys
 * (Luke, 2026-11-16, "4B", from a test run: the PREFERENCES window sat on top of "+ NEW POST").
 *
 * A page marks its main keys with `data-main-key` ("+ NEW POST", "+ UPLOAD", "[ GO LIVE ]"...). When the
 * window opens, when the page changes, when the screen is resized and when the window is dropped, it is
 * checked against those keys; if it covers one it hops, at its own size, to the nearest place that covers
 * none (beside the key, above or below it, or a corner), kept on screen and clear of the music bar. A
 * maximised window, or one being dragged or resized, is left alone; so is one with nowhere free to go.
 */
/** Room kept between the window and a key it moved away from. */
const GAP = 8;
function overlaps(rect, box) {
    return rect.x < box.right + GAP && rect.x + rect.w > box.left - GAP && rect.y < box.bottom + GAP && rect.y + rect.h > box.top - GAP;
}
/** The page's main keys on screen just now, outside every window (a key inside a window moves with it). */
function mainKeyBoxes() {
    const boxes = [];
    for (const element of document.querySelectorAll('[data-main-key]')) {
        if (element.closest('[data-dock-window], [role="dialog"]') !== null)
            continue;
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0)
            continue;
        if (box.bottom < 0 || box.top > window.innerHeight || box.right < 0 || box.left > window.innerWidth)
            continue;
        boxes.push({ left: box.left, top: box.top, right: box.right, bottom: box.bottom });
    }
    return boxes;
}
/** How far down a window's foot may reach: the top of the music player, as the room window keeps (`--music-top`). */
function floor() {
    const reach = Number.parseFloat(document.documentElement.style.getPropertyValue('--music-top'));
    return window.innerHeight - (Number.isFinite(reach) ? reach : 0);
}
/**
 * Where a window at `rect` should go so it covers none of `keys`, or null when it already covers none
 * or nowhere on the screen is free. Pure, so a check can ask it with made-up boxes.
 */
function clearPlace(rect, keys, area) {
    if (!keys.some((key) => overlaps(rect, key)))
        return null;
    const { w, h } = rect;
    const fit = (x, y) => ({
        x: Math.round(Math.max(area.left, Math.min(area.right - w, x))),
        y: Math.round(Math.max(area.top, Math.min(area.bottom - h, y))),
        w,
        h,
    });
    const candidates = [];
    for (const key of keys) {
        candidates.push(fit(key.left - GAP - w - 1, rect.y), fit(key.right + GAP + 1, rect.y), fit(rect.x, key.bottom + GAP + 1), fit(rect.x, key.top - GAP - h - 1));
    }
    candidates.push(fit(area.right - w, area.bottom - h), fit(area.left, area.bottom - h), fit(area.right - w, area.top), fit(area.left, area.top));
    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
        if (keys.some((key) => overlaps(candidate, key)))
            continue;
        const distance = Math.hypot(candidate.x - rect.x, candidate.y - rect.y);
        if (distance < bestDistance) {
            best = candidate;
            bestDistance = distance;
        }
    }
    return best;
}
/**
 * Moves the window `id` off the page's main keys, if it is on one (see the top of this file). `highest`, when given, is the
 * highest it may go: a window the site set down itself (the DESK, the side panel's windows) steps aside or below a key,
 * never up over the site's own top lines (R1204-05: the DESK went to the screen's top edge, over the OS window's title).
 */
function clearMainKeys(id, highest) {
    if (!(0, window_layout_1.layoutReady)() || (0, window_layout_1.handMoving)())
        return;
    const live = (0, window_layout_1.liveWindow)(id);
    if (live === undefined || !live.open || live.restore !== null)
        return;
    const { viewport, top: layoutTop } = (0, window_layout_1.windowLayoutState)();
    const keys = mainKeyBoxes();
    const within = (top) => clearPlace(live.rect, keys, { left: 0, top, right: viewport.w, bottom: Math.max(top + live.rect.h, Math.min(viewport.h, floor())) });
    // Never above where the window stands now either, so it is always inside the area searched. With nowhere free below
    // `highest`, the whole screen is searched as before: covering a key is worse than riding up.
    const place = highest === undefined ? within(layoutTop) : (within(Math.max(layoutTop, Math.min(highest, live.rect.y))) ?? within(layoutTop));
    if (place !== null)
        (0, window_layout_1.setWindowRect)(id, place);
}
