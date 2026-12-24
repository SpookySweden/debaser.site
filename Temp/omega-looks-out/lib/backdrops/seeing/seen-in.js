"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seenInNow = seenInNow;
exports.seeIn = seeIn;
exports.subscribeToSeenIn = subscribeToSeenIn;
const switch_1 = require("./switch");
/**
 * FOUR WAYS OF SEEING, which one is on: the reader's own choice, kept in this browser and nowhere else (Luke, 2026-12-22: "design multiple switchable
 * layers"; yours alone, the universe is the same for everybody). It is not one of OMEGA's settings, as THEME is not (`../theme-pref.ts`): so a
 * profile's worn look never puts its owner's on a visitor, and PARTY, RESET, MORPH and a saved setting leave it as it is. `../store.ts` lays it
 * over OMEGA's values as `layer`, which is all the drawing sees.
 */
const SEEN_IN_KEY = 'debaser.omega.seen-in.v1';
const listeners = new Set();
/** The choice for this visit only, when this browser's storage can't be written. */
let held = null;
const known = (id) => switch_1.WAYS.find((way) => way.id === id)?.id ?? switch_1.WAYS[0].id;
/** What OMEGA is seen in: NATURAL till somebody chooses (and on the server, which has no storage). */
function seenInNow() {
    if (typeof window === 'undefined')
        return switch_1.WAYS[0].id;
    try {
        return known(held ?? window.localStorage.getItem(SEEN_IN_KEY));
    }
    catch {
        return known(held);
    }
}
function seeIn(id) {
    if (id === seenInNow())
        return;
    try {
        window.localStorage.setItem(SEEN_IN_KEY, id);
        held = null;
    }
    catch {
        held = id;
    }
    for (const listener of listeners)
        listener();
}
/** Hears it change here or in another tab. */
function subscribeToSeenIn(listener) {
    listeners.add(listener);
    const fromTab = (event) => {
        if (event.key === SEEN_IN_KEY)
            listener();
    };
    if (typeof window !== 'undefined')
        window.addEventListener('storage', fromTab);
    return () => {
        listeners.delete(listener);
        if (typeof window !== 'undefined')
            window.removeEventListener('storage', fromTab);
    };
}
