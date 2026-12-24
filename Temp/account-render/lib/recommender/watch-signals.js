"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.leftAs = leftAs;
exports.watchPlayback = watchPlayback;
const floating_player_1 = require("../ui/floating-player");
const embed_time_1 = require("../web/embed-time");
const types_1 = require("./types");
/** What was played this visit, by its history address, so the end of it can be written with its title and maker. */
const played = new Map();
const MAX_REMEMBERED = 50;
const FRAME_ORIGINS = {
    youtube: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
    vimeo: ['https://player.vimeo.com'],
};
let started = false;
let write = null;
let current = null;
/** A row's player id is `web:<the item's id>` (WebStream.tsx, TagStation.tsx). */
const refOf = (playId) => (playId.startsWith('web:') ? playId.slice(4) : null);
function note(playId, action) {
    const ref = refOf(playId);
    const before = ref === null ? undefined : played.get(ref);
    if (before === undefined || write === null)
        return;
    write({ ...before, action });
}
/** What a closed or replaced video says: skipped, if it had started and was let go within `SKIP_SECONDS`. */
function leftAs(state) {
    return !state.done && state.startedPlaying && state.sinceMs < types_1.SKIP_SECONDS * 1000 ? 'skipped' : null;
}
function onFloating() {
    const entry = (0, floating_player_1.floatingState)().entry;
    if (entry !== null && current !== null && entry.id === current.id && entry.play === current.play)
        return;
    if (current !== null) {
        // A player that never said its time never started (blocked, unavailable): that is not the person skipping it.
        const left = leftAs({ done: current.done, sinceMs: Date.now() - current.since, startedPlaying: (0, floating_player_1.placeOf)(current.id) !== null });
        if (left !== null)
            note(current.id, left);
    }
    current = entry === null ? null : { id: entry.id, play: entry.play, since: Date.now(), done: false };
}
function onMessage(event) {
    const entry = (0, floating_player_1.floatingState)().entry;
    if (entry === null || current === null || current.done || entry.player.kind !== 'frame' || entry.player.timeFrom === null)
        return;
    if (!FRAME_ORIGINS[entry.player.timeFrom].includes(event.origin))
        return;
    // Only the floating player's own frame: a stream room's player on the same page says nothing here.
    const src = entry.player.src;
    const frame = [...document.querySelectorAll('iframe')].find((one) => one.contentWindow === event.source);
    if (frame === undefined || frame.src !== src)
        return;
    if ((0, embed_time_1.readTimeMessage)(entry.player.timeFrom, event.data) !== 'ended')
        return;
    current.done = true;
    note(entry.id, 'finished');
}
/** Called by the history store when a video is noted PLAYED: remembers it, and starts watching the player once. */
function watchPlayback(playedNote, writer) {
    if (typeof window === 'undefined' || playedNote.kind !== 'media')
        return;
    const platform = playedNote.ref.split(':')[0];
    if ((0, embed_time_1.timeSourceOf)(platform) === null)
        return;
    played.delete(playedNote.ref);
    played.set(playedNote.ref, playedNote);
    while (played.size > MAX_REMEMBERED)
        played.delete(played.keys().next().value);
    write = writer;
    if (started)
        return;
    started = true;
    (0, floating_player_1.subscribeToFloating)(onFloating);
    window.addEventListener('message', onMessage);
    onFloating();
}
