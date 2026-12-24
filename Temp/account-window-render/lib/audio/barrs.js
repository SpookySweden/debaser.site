"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToBarrs = exports.barredSrcs = void 0;
exports.setBarredSrcs = setBarredSrcs;
exports.barrGate = barrGate;
exports.skipIndex = skipIndex;
const window_slot_1 = require("../ui/window-slot");
/**
 * BARR (SPEC-vanity.md): a personal mark on a song, by its file address. Nobody else sees it.
 *
 * The reader's barred files live in a small store rather than only in `MusicLibraryProvider`, because
 * the player that has to stop a barred song (`MusicPlayerProvider`) is drawn *outside* that provider:
 * the library writes the set here as it reads it, and the player reads it from here.
 */
const slot = (0, window_slot_1.createWindowSlot)(new Set());
exports.barredSrcs = slot.state;
exports.subscribeToBarrs = slot.subscribe;
/** Replaces the set (the library provider, after each read). */
function setBarredSrcs(srcs) {
    slot.set(srcs);
}
function barrGate(src, barred, allowedSrc, following) {
    if (src === undefined || !barred.has(src) || allowedSrc === src)
        return 'play';
    return following ? 'mute' : 'ask';
}
/**
 * Where SKIP goes from a barred song nobody wanted: the hand-made queue's next song if there is one
 * (the caller tries that first), otherwise the shelf's next file - or nowhere at the end of the shelf,
 * which stops the player (SPEC-vanity.md: "if there is none, stop").
 */
function skipIndex(index, length) {
    return index + 1 < length ? index + 1 : null;
}
