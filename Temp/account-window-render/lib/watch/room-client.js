"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasStoredGuest = hasStoredGuest;
exports.guestClient = guestClient;
exports.whenRoomClientChanges = whenRoomClientChanges;
exports.announceRoomClientChange = announceRoomClientChange;
exports.roomClient = roomClient;
const supabase_js_1 = require("@supabase/supabase-js");
const client_1 = require("../supabase/client");
/**
 * The connection a stream room talks to the database through (SPEC-guests.md).
 *
 * A guest's session is kept apart from the site's own, under its own name in the browser, and only the room stores ever use it. To the rest of the
 * site a guest is simply signed out: the board, the top bar and every other page read as a visitor. An account always wins over a guest in the same browser.
 */
const GUEST_SESSION_KEY = 'debaser-guest-session';
let guest = null;
function stored(key) {
    if (key === null || typeof window === 'undefined')
        return false;
    try {
        return window.localStorage.getItem(key) !== null;
    }
    catch {
        return false;
    }
}
/** Whether this browser holds a guest. Nothing is made for somebody who is only looking. */
function hasStoredGuest() {
    return stored(GUEST_SESSION_KEY);
}
/** The guest's own connection, made on first asking. Null when the project isn't set up. */
function guestClient() {
    if (guest !== null)
        return guest;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
    if (url.length === 0 || key.length === 0)
        return null;
    guest = (0, supabase_js_1.createClient)(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: GUEST_SESSION_KEY, detectSessionInUrl: false } });
    return guest;
}
const changes = new Set();
/** For what holds a live connection (a room's feed, a canvas's wire): it has to move when the connection does. */
function whenRoomClientChanges(listener) {
    changes.add(listener);
}
/** Somebody became a guest, or a guest logged in or out. */
function announceRoomClientChange() {
    for (const listener of changes)
        listener();
}
function roomClient() {
    const site = (0, client_1.getSupabaseBrowserClient)();
    if (stored((0, client_1.supabaseAuthStorageKey)()) || !hasStoredGuest())
        return site;
    return guestClient() ?? site;
}
