"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WAYS_AHEAD = void 0;
exports.waysAhead = waysAhead;
const passage_1 = require("../seeing/passage");
const layers_1 = require("../seeing/layers");
const weigh_1 = require("../seeing/weigh");
const hearth_1 = require("./hearth");
const hearth_live_1 = require("./hearth-live");
/** So many times round, one way after another each time (made quick for one way alone, it is slow again at the next); once round again after so many seconds (a browser throws code away that is long unused). */
exports.WAYS_AHEAD = { on: true, rounds: 4, again: 40, pieces: 0, done: 0 };
/** So long a picture may be at it (ms): small pieces, as many as fit, one at the least. */
const EACH = 1.2;
const SHEET = { w: 96, h: 54 };
let at = null;
let last = -Infinity;
/** Where the galaxy was a picture ago: practised only at rest, for on the way in and out the pictures have enough to do. */
const was = { p: Number.NaN, zoom: Number.NaN };
function* round(state, times) {
    const { portrait } = state;
    if (portrait === null)
        return;
    const passage = (0, passage_1.newPassage)();
    const sheet = new Uint32Array(SHEET.w * SHEET.h);
    let n = 0;
    for (let k = 0; k < times; k += 1)
        for (const way of [...hearth_live_1.PRACTISED, 'weight']) {
            if (way === 'weight')
                yield* (0, weigh_1.practiseWeight)(portrait, sheet, SHEET.w, SHEET.h);
            else
                yield* (0, hearth_live_1.practiseWay)(way, {}, k);
            n += 1;
            (0, passage_1.passageBegins)(passage, sheet, `${n}`, n, false);
            sheet.fill(0xff000000 | (n * 0x050301));
            for (let t = 1; t < 4; t += 1)
                (0, passage_1.passageFades)(passage, sheet, n + t / 8, false, false, 0);
            (0, passage_1.passageOver)(passage, sheet, SHEET.w, SHEET.h, n + 0.3, false);
            yield;
        }
}
/** Some of it, if there is any left to do and the galaxy is at rest. `seconds`: any clock that runs; `ms`: a fine one. */
function waysAhead(state, values, seconds, ms) {
    if (!exports.WAYS_AHEAD.on || !hearth_1.HEARTH.on || layers_1.SEEING.lens !== null || state.portrait === null)
        return;
    const { visit, outer } = state;
    const zoom = visit?.shown ?? 0;
    const rests = outer.p === was.p && Math.abs(zoom - was.zoom) <= 1e-4 * Math.abs(zoom) && (visit === null || visit.arrive >= 1);
    [was.p, was.zoom] = [outer.p, zoom];
    // (Seen another way already, what is on the screen is the practice; and down at a world the ground has the time.)
    if (!rests || visit?.terrain || (values.layer !== undefined && values.layer !== 'natural'))
        return;
    if (at === null) {
        if (seconds - last < exports.WAYS_AHEAD.again)
            return;
        at = round(state, last === -Infinity ? exports.WAYS_AHEAD.rounds : 1);
    }
    try {
        for (const from = ms();;) {
            exports.WAYS_AHEAD.pieces += 1;
            if (at.next().done === true) {
                at = null;
                last = seconds;
                exports.WAYS_AHEAD.done += 1;
                return;
            }
            if (ms() - from > EACH)
                return;
        }
    }
    catch {
        // (A practice that fails must not stop the sky: none from now on, and a first press is as slow as it was.)
        exports.WAYS_AHEAD.on = false;
        at = null;
    }
}
