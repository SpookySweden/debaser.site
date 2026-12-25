"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToWatchWindow = exports.watchWindowServerState = exports.watchWindowState = void 0;
exports.openWatch = openWatch;
exports.closeWatch = closeWatch;
exports.leaveRoom = leaveRoom;
exports.collapseWatch = collapseWatch;
exports.expandWatch = expandWatch;
exports.roomWindowWasOpen = roomWindowWasOpen;
exports.noteRoomWindowOpen = noteRoomWindowOpen;
exports.watchHref = watchHref;
exports.watchFocusFromSearch = watchFocusFromSearch;
exports.joinHref = joinHref;
exports.joinSecretFromSearch = joinSecretFromSearch;
const window_slot_1 = require("../ui/window-slot");
const CLOSED = { open: false, focus: null, collapsed: false, pip: false };
const slot = (0, window_slot_1.createWindowSlot)(CLOSED);
exports.watchWindowState = slot.state;
/** What the server drew, for hydration: closed. A room opened before this part of the page hydrates (your music room after a reload) is drawn just after. */
const watchWindowServerState = () => CLOSED;
exports.watchWindowServerState = watchWindowServerState;
exports.subscribeToWatchWindow = slot.subscribe;
/**
 * The rooms the window showed before the one on screen, newest last, and whether each was folded then (`leaveRoom`): a few,
 * so a hop through somebody's room into another's still finds the way back to your own.
 */
let trail = [];
const TRAIL_KEPT = 8;
/**
 * Opens the window. A second open for the same purpose is no change, so nothing re-renders for it, unless
 * the room was folded away: asked for again, it comes back.
 */
function openWatch(focus) {
    const current = slot.state();
    if (current.open && current.focus !== null && sameFocus(current.focus, focus)) {
        if (current.collapsed)
            slot.set({ ...current, collapsed: false, pip: false });
        return;
    }
    // Going from one room into another: the one you were in is remembered, folded or open, so leaving can put you back
    // (`leaveRoom`). A room you go back into yourself comes off the trail: you are in it.
    if (focus.kind === 'room') {
        const from = current.open && current.focus?.kind === 'room' ? { roomId: current.focus.roomId, collapsed: current.collapsed } : null;
        trail = trail.filter((kept) => kept.roomId !== focus.roomId && kept.roomId !== from?.roomId);
        if (from !== null)
            trail = [...trail, from].slice(-TRAIL_KEPT);
    }
    slot.set({ open: true, focus, collapsed: false, pip: false });
}
function closeWatch() {
    trail = [];
    if (slot.state().open)
        slot.set(CLOSED);
}
/**
 * Leaving the room on screen (ROOMSYNC, Luke 2026-11-16: "when joining someone elses room, when leasving make sure the room
 * you had before is waiting for you"). When the room you came from is `home` (your own main room), you are put back in
 * it, open or folded as you left it; otherwise the window simply closes, as it always did.
 */
function leaveRoom(home) {
    const back = trail.find((kept) => kept.roomId === home) ?? null;
    trail = [];
    const current = slot.state();
    if (back !== null && home !== null && current.focus?.kind === 'room' && current.focus.roomId !== home) {
        slot.set({ open: true, focus: { kind: 'room', roomId: home }, collapsed: back.collapsed, pip: false });
        return;
    }
    if (current.open)
        slot.set(CLOSED);
}
/** Folds an open room away to its key above the player; it keeps playing. `pip`: its picture floats as well (`[ PIP ]`). */
function collapseWatch(pip = false) {
    const current = slot.state();
    if (current.open && current.focus?.kind === 'room' && (!current.collapsed || current.pip !== pip))
        slot.set({ ...current, collapsed: true, pip });
}
/** Brings a folded room back. */
function expandWatch() {
    const current = slot.state();
    if (current.open && current.collapsed)
        slot.set({ ...current, collapsed: false, pip: false });
}
/**
 * This browser's note of the room whose window was open on screen, not folded, by the room's id (never sent anywhere). Your
 * own room comes back after a reload (`OwnRoomComesBack` in WatchWindow.tsx, `MusicRoomKeeper.tsx` for a live one): open
 * when this note names it, folded otherwise (Luke, 2026-11-22: "make it so that on a refresh, the open room is not collapsed
 * and stays open on the screen if it was open"). Where and how big the window was comes back by itself (`window-layout.ts`).
 */
const ROOM_OPEN_KEY = 'debaser.site.room-window-open.v1';
/** Whether this browser last saw `roomId`'s window open, not folded. */
function roomWindowWasOpen(roomId) {
    try {
        return window.localStorage.getItem(ROOM_OPEN_KEY) === roomId;
    }
    catch {
        return false;
    }
}
/** The room whose window is open on screen now, or null once it is folded or shut. */
function noteRoomWindowOpen(roomId) {
    try {
        if (roomId === null)
            window.localStorage.removeItem(ROOM_OPEN_KEY);
        else
            window.localStorage.setItem(ROOM_OPEN_KEY, roomId);
    }
    catch {
        // Storage refused (a private window): the room comes back folded, as before.
    }
}
function sameFocus(a, b) {
    if (a.kind === 'room' && b.kind === 'room')
        return a.roomId === b.roomId;
    if (a.kind === 'prelive' && b.kind === 'prelive')
        return a.mediaItemId === b.mediaItemId;
    return false;
}
/** The link to a room, so the `[ TV ]` key, the forum record and the archive spell it the same way. */
function watchHref(focus) {
    return focus.kind === 'prelive'
        ? `/forum?watch=new&media=${encodeURIComponent(focus.mediaItemId)}`
        : `/forum?watch=${encodeURIComponent(focus.roomId)}`;
}
/** What an address asks for, or null for one that says nothing about a stream. */
function watchFocusFromSearch(search) {
    const params = new URLSearchParams(search);
    const watch = params.get('watch');
    if (watch === null || watch.length === 0)
        return null;
    if (watch === 'new') {
        const media = params.get('media');
        return media === null || media.length === 0 ? null : { kind: 'prelive', mediaItemId: media };
    }
    return { kind: 'room', roomId: watch };
}
/**
 * The link to somebody's own room (SPEC-rooms-queues.md; Luke, 2026-11-14: "if you have someones link you can still
 * join"). It carries the room's link secret, never the room's own address: the address alone opens nothing, and the
 * secret stops letting new people in when its owner presses REFRESH LINK.
 */
function joinHref(secret) {
    return `/forum?join=${encodeURIComponent(secret)}`;
}
/** The secret a `?join=` address carries, or null: only letters and digits of the length the database makes. */
function joinSecretFromSearch(search) {
    const asked = new URLSearchParams(search).get('join');
    return asked !== null && /^[0-9a-zA-Z]{32,64}$/.test(asked) ? asked : null;
}
