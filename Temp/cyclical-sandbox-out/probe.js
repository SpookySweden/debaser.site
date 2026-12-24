"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LABEL_EDGE = exports.LABEL_GAP = exports.PROBE_AGAIN_MS = exports.PROBE_REST_MS = void 0;
exports.makeRest = makeRest;
exports.labelSpot = labelSpot;
exports.probeNow = probeNow;
exports.setProbe = setProbe;
exports.subscribeToProbe = subscribeToProbe;
/** How long the pointer rests before the background is asked. */
exports.PROBE_REST_MS = 500;
/** How often it is asked again while the pointer rests on: the clock runs, and so does what the label says (`NEXT IN 40 SEC`). */
exports.PROBE_AGAIN_MS = 1000;
function makeRest() {
    let at = null;
    let asking = 0;
    /** When it was last asked, or null: not yet, for this place. */
    let asked = null;
    return {
        see(next, time) {
            if (next === null) {
                if (at === null)
                    return null;
                at = null;
                asking += 1;
                return 'clear';
            }
            if (at === null || at.x !== next.x || at.y !== next.y) {
                const moved = at !== null;
                at = { x: next.x, y: next.y, from: time };
                asking += 1;
                asked = null;
                return moved ? 'clear' : null;
            }
            if (asked === null ? time - at.from < exports.PROBE_REST_MS : time - asked < exports.PROBE_AGAIN_MS)
                return null;
            // (An answer still on its way for this same place stays a good one: only a move numbers the questions anew.)
            asked = time;
            return 'ask';
        },
        fresh: (id) => id === asking,
        later() {
            asked = null;
        },
        get asking() {
            return asking;
        },
        get at() {
            return at === null ? null : { x: at.x, y: at.y };
        },
    };
}
/** How far the label stands from the pointer, and the least it keeps from the screen's edges, in page pixels. */
exports.LABEL_GAP = 16;
exports.LABEL_EDGE = 4;
/**
 * Where the label's top-left corner goes: below and right of the pointer, slid in from the right edge, above the pointer
 * where there is no room below; whole on the screen (`floor`: the top of what is docked across the foot) and out from under
 * `boxes` (the corner label, SANDBOX's strip, the edit card). Plain numbers, as `makeRest`.
 */
function labelSpot(at, size, screen, boxes) {
    const keep = (x, y) => ({
        x: Math.max(exports.LABEL_EDGE, Math.min(x, screen.w - exports.LABEL_EDGE - size.w)),
        y: Math.max(exports.LABEL_EDGE, Math.min(y, screen.floor - exports.LABEL_EDGE - size.h)),
    });
    const below = at.y + exports.LABEL_GAP;
    const above = at.y - exports.LABEL_GAP - size.h;
    const right = at.x + exports.LABEL_GAP;
    const left = at.x - exports.LABEL_GAP - size.w;
    const first = below + size.h > screen.floor - exports.LABEL_EDGE ? above : below;
    // Near the right edge it flips to the pointer's left, whole, in place of sliding in to touch the edge (a two-line hover is long).
    const overflows = right + size.w > screen.w - exports.LABEL_EDGE;
    const tries = overflows ? [keep(left, first), keep(right, first), keep(left, above), keep(right, above)] : [keep(right, first), keep(left, first), keep(right, above), keep(left, above)];
    for (const box of boxes)
        tries.push(keep(right, box.y0 - exports.LABEL_EDGE - size.h), keep(box.x1 + exports.LABEL_EDGE, first), keep(box.x0 - exports.LABEL_EDGE - size.w, first), keep(right, box.y1 + exports.LABEL_EDGE));
    const covered = (p) => boxes.some((box) => p.x < box.x1 && p.x + size.w > box.x0 && p.y < box.y1 && p.y + size.h > box.y0);
    const over = (p) => at.x >= p.x && at.x <= p.x + size.w && at.y >= p.y && at.y <= p.y + size.h;
    return tries.find((p) => !covered(p) && !over(p)) ?? tries[0];
}
let current = null;
const listeners = new Set();
function probeNow() {
    return current;
}
function setProbe(next) {
    if (next === current || (next !== null && current !== null && next.text === current.text && next.x === current.x && next.y === current.y))
        return;
    current = next;
    for (const listener of listeners)
        listener();
}
function subscribeToProbe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
