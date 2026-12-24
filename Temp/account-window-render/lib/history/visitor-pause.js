"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VISITOR_PAUSED_KEY = void 0;
exports.readVisitorPaused = readVisitorPaused;
exports.writeVisitorPaused = writeVisitorPaused;
exports.forgetVisitorPauseMemory = forgetVisitorPauseMemory;
/**
 * A visitor's PAUSE (SPEC-history.md: kept in this browser, nothing on an account): one small module so a check can hand it a browser storage that
 * throws. FAILS CLOSED: a storage that cannot be read says paused, because nothing is saved on a guess. And the key can still be flipped back for the
 * visit when the storage cannot be written: the choice is then held in memory (`memory`) and read first, so RESUME is never stuck.
 */
exports.VISITOR_PAUSED_KEY = 'debaser.plays.browser-paused.v1';
let memory = null;
/** Whether the visitor's history is paused. `storage` is a getter because even reaching `localStorage` can throw. */
function readVisitorPaused(storage) {
    if (memory !== null)
        return memory;
    try {
        return storage().getItem(exports.VISITOR_PAUSED_KEY) === '1';
    }
    catch {
        return true;
    }
}
/** Keeps the choice in the browser's storage, or for this visit only when the storage refuses it. True: the choice holds. */
function writeVisitorPaused(storage, paused) {
    try {
        storage().setItem(exports.VISITOR_PAUSED_KEY, paused ? '1' : '0');
        memory = null;
    }
    catch {
        memory = paused;
    }
    return true;
}
/** For a check: forget what was held in memory. */
function forgetVisitorPauseMemory() {
    memory = null;
}
