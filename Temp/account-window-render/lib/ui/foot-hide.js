"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.footUpOnServer = exports.footUp = exports.footHidesOnServer = exports.FOOT_PARTS = exports.FOOT_DROP_MS = exports.FOOT_RISE_MS = void 0;
exports.subscribeToFootHide = subscribeToFootHide;
exports.footHides = footHides;
exports.setFootUp = setFootUp;
exports.setFootHides = setFootHides;
exports.footHideBootScript = footHideBootScript;
/**
 * THE FOOT HIDES (Luke, 2026-12-22: "the modules at the bottom should be hideable with an arrow too, as in the entire module
 * bar"; then "make the whole module bar come up like that setting in windows that makes the window bar only appear if yo hover at
 * the bottom, make it a setting in preferances too ... clicking the hide up or down arrow still decides wether they just stay
 * there by default. make sure it doesnt clash while fullscreening a video"; the player bar: "Bar goes too").
 *
 * One choice, kept in this browser (his answer: "this browser"): STAYS, the dock and the player bar stand on the bottom edge as
 * always, or HIDES, both are away and take no room from the windows until the pointer rests on the bottom edge
 * (`FOOT_RISE_MS`), when they come up over whatever is there, and go again once the pointer has left them (`FOOT_DROP_MS`).
 * The arrow on the dock and the DOCK AND PLAYER BAR keys in PREFERENCES both write it.
 *
 * Written on `<html>` before the first paint (`data-foot-hide="on"`, as ./site-hidden.ts does), and `data-foot-up` while it is
 * risen; the stylesheet hides and shows from those two marks (globals.css, THE FOOT HIDES). The bottom reserves read the choice
 * too (./use-edge-reserve.ts): hiding, they say 0, so no window's foot waits for a bar that is not there.
 */
const STORAGE_KEY = 'debaser.shell.foot-hide.v1';
const ON = 'on';
/** The marks on `<html>`. */
const MARK = 'data-foot-hide';
const UP_MARK = 'data-foot-up';
/** How long the pointer rests on the bottom edge before the foot comes up. The one number to change. */
exports.FOOT_RISE_MS = 500;
/** How long after the pointer has left the foot before it goes again. */
exports.FOOT_DROP_MS = 600;
/** Everything that stands on the bottom edge and hides together (the dock, the two-bar foot, a bar standing alone). */
exports.FOOT_PARTS = '[data-dock], [data-bars-foot], [data-foot-strip]';
const listeners = new Set();
function read() {
    try {
        return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === ON;
    }
    catch {
        return false;
    }
}
function mark(name, on) {
    if (typeof document === 'undefined')
        return;
    if (on)
        document.documentElement.setAttribute(name, ON);
    else
        document.documentElement.removeAttribute(name);
}
// What this page knows, for a browser that won't keep anything: the keys still work until the page is reloaded.
let hides = null;
let up = false;
function tell() {
    for (const listener of listeners)
        listener();
}
// Another tab changing it: this one follows.
function otherTabChanged(event) {
    if (event.key !== STORAGE_KEY && event.key !== null)
        return;
    hides = read();
    mark(MARK, hides);
    if (!hides)
        setFootUp(false);
    tell();
}
function subscribeToFootHide(listener) {
    if (listeners.size === 0)
        window.addEventListener('storage', otherTabChanged);
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (listeners.size === 0)
            window.removeEventListener('storage', otherTabChanged);
    };
}
/** Whether the foot hides (HIDES) or stands (STAYS). */
function footHides() {
    if (hides === null) {
        hides = read();
        mark(MARK, hides);
    }
    return hides;
}
const footHidesOnServer = () => false;
exports.footHidesOnServer = footHidesOnServer;
/** Whether a hiding foot is risen now. */
const footUp = () => up;
exports.footUp = footUp;
const footUpOnServer = () => false;
exports.footUpOnServer = footUpOnServer;
function setFootUp(next) {
    if (up === next)
        return;
    up = next;
    mark(UP_MARK, next);
    tell();
}
/**
 * `keepUp`: the press came from the foot itself (the dock's arrow), so it stays risen under the pointer and goes when the
 * pointer leaves, instead of vanishing from under it.
 */
function setFootHides(next, keepUp = false) {
    hides = next;
    mark(MARK, next);
    setFootUp(next && keepUp);
    try {
        if (next)
            window.localStorage.setItem(STORAGE_KEY, ON);
        else
            window.localStorage.removeItem(STORAGE_KEY);
    }
    catch {
        // A browser that won't keep it only forgets it on the next reload.
    }
    tell();
}
/** Run in `<head>`, before anything is painted: puts the mark on `<html>` if the reader chose HIDES. */
function footHideBootScript() {
    return `(function(){try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})===${JSON.stringify(ON)})document.documentElement.setAttribute(${JSON.stringify(MARK)},${JSON.stringify(ON)});}catch(e){}})();`;
}
