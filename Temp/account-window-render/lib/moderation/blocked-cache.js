"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BLOCKED_CACHE_KEY = void 0;
exports.writeBlockedCache = writeBlockedCache;
exports.cachedNotBlocked = cachedNotBlocked;
/*
 * This browser's last-known list of the people the reader blocked (R1206-21).
 *
 * A profile opens in its owner's look from the first frame (the first-paint script, `../profile/look-boot.ts`), before the
 * page has read who the reader blocked. For a blocked person that showed their look for a moment. The moderation provider
 * keeps the list it read here, so the first-paint script and the profile window can decide "blocked" before anything is
 * painted. No list kept yet (a first visit in this browser) means nothing is known, so the look is held back until the
 * real answer lands: a brief plain page is the safe side of that doubt. Only ids are kept, nothing else.
 */
exports.BLOCKED_CACHE_KEY = 'debaser.moderation.blocked.v1';
/** Remembers the list just read (the provider calls this once an answer for the reader has landed). */
function writeBlockedCache(ids) {
    try {
        window.localStorage.setItem(exports.BLOCKED_CACHE_KEY, JSON.stringify([...ids]));
    }
    catch {
        // Storage off: nothing is remembered, so the look waits for the real answer every time.
    }
}
/** Whether the last-known list says `person` is NOT blocked. False when no list is kept (unknown) or the person is on it. */
function cachedNotBlocked(person) {
    try {
        const saved = JSON.parse(window.localStorage.getItem(exports.BLOCKED_CACHE_KEY) ?? 'null');
        return Array.isArray(saved) && !saved.includes(person);
    }
    catch {
        return false;
    }
}
