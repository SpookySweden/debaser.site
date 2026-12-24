"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.barRanOutAt = exports.barRanOut = void 0;
exports.barEnd = barEnd;
exports.barEnded = barEnded;
exports.subscribeToBarRanOut = subscribeToBarRanOut;
exports.noteBarRanOut = noteBarRanOut;
const blank_screen_1 = require("./blank-screen");
const music_rooms_1 = require("./music-rooms");
const rules_1 = require("./rules");
function barEnd(state) {
    const ended = state.shelf[state.at];
    const inList = ended === undefined ? -1 : state.list.indexOf(ended);
    if (inList >= 0 && inList + 1 < state.list.length) {
        const to = state.shelf.indexOf(state.list[inList + 1]);
        if (to >= 0)
            return { do: 'walk', to };
    }
    if (state.radio && state.shelf.length > 1)
        return { do: 'walk', to: (state.at + 1) % state.shelf.length };
    return { do: 'stop' };
}
/**
 * Your room's entry for the song the bar ran out on: the last thing played here, with nothing waiting. Null when
 * something waits, something else has been on since, or the room never had that song (a profile's own song).
 *
 * Your room keeps the ended song as "on" (paused) while its window is not drawn, and goes black while it is: either is
 * the same ending, and gives the same entry.
 */
function barEnded(read, src) {
    if (read.room.endedAt !== null || (0, rules_1.upcoming)(read.queue).length > 0)
        return null;
    const played = (0, music_rooms_1.playedSinceCleared)(read);
    const last = played[played.length - 1];
    if (last === undefined || last.link?.url !== src)
        return null;
    if (!(0, blank_screen_1.screenIsBlank)(read.room, read.queue) && read.room.currentEntryId !== last.id)
        return null;
    return last;
}
/* --- the note ------------------------------------------------------------------------------------------------- */
let ranOut = null;
let ranOutAt = null;
const listeners = new Set();
/** The address of the song the bar has just run out on, or null. */
const barRanOut = () => ranOut;
exports.barRanOut = barRanOut;
/** When it ran out, for AUTOPLAY (up-next-auto.ts): null with `barRanOut`. */
const barRanOutAt = () => ranOutAt;
exports.barRanOutAt = barRanOutAt;
function subscribeToBarRanOut(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/** The bar says its queue has ended (`src`), or that something plays or waits again (null). */
function noteBarRanOut(src) {
    if (src === ranOut)
        return;
    ranOut = src;
    ranOutAt = src === null ? null : Date.now();
    for (const listener of listeners)
        listener();
}
