"use strict";
/**
 * The windows with a dock button, folded away (Luke, 2026-12-25: "tabs like the media tab here should have a collapse button,
 * which saves your place").
 *
 * A folded window is still open and still drawn, only out of sight (`DockWindow`), so its words, filters, open item and scroll
 * are where they were. Its dock button, and anything that opens it on something new, brings it back; `×` still closes it, and
 * then it opens fresh. It lasts for this visit only: nothing here is saved, and nothing pops up by itself after a reload.
 *
 * Importing nothing but types, so each window's own open-or-shut store can use it.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFolded = exports.foldedOnServer = exports.foldedWindows = void 0;
exports.subscribeToFolded = subscribeToFolded;
exports.foldWindow = foldWindow;
exports.unfoldWindow = unfoldWindow;
exports.mayFold = mayFold;
exports.pressDockWindow = pressDockWindow;
/** Folded just now. A new set on every change, as `useSyncExternalStore` needs. */
let folded = new Set();
/** The windows drawn just now as windows that can fold (a desktop): a phone's sheet cannot, and its key shuts it. */
const drawn = new Set();
const listeners = new Set();
const NONE = new Set();
function set(next) {
    folded = next;
    for (const listener of listeners)
        listener();
}
function subscribeToFolded(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
const foldedWindows = () => folded;
exports.foldedWindows = foldedWindows;
const foldedOnServer = () => NONE;
exports.foldedOnServer = foldedOnServer;
const isFolded = (key) => folded.has(key);
exports.isFolded = isFolded;
function foldWindow(key) {
    if (!drawn.has(key) || folded.has(key))
        return;
    set(new Set([...folded, key]));
}
/** Brings it back. True when it was folded, so that a key that would otherwise shut an open window knows it only unfolds. */
function unfoldWindow(key) {
    if (!folded.has(key))
        return false;
    const next = new Set(folded);
    next.delete(key);
    set(next);
    return true;
}
/** A window drawn where it can fold. The answer is its goodbye: closed (or gone narrow), it is not folded any more. */
function mayFold(key) {
    drawn.add(key);
    return () => {
        drawn.delete(key);
        unfoldWindow(key);
    };
}
/** The dock's button for a window: shut, it opens; open, it folds away; folded, it comes back as it was. */
function pressDockWindow(key, open, toggle) {
    if (unfoldWindow(key))
        return;
    if (open && drawn.has(key))
        foldWindow(key);
    else
        toggle();
}
