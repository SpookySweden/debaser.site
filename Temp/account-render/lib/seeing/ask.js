"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.askToSee = askToSee;
exports.takeAsked = takeAsked;
exports.subscribeToAsked = subscribeToAsked;
/**
 * An address the reader has just pressed `[ SEE ]` for, on this site (SPEC-seeing-machine.md, idea viii). Held in the page for the moment
 * between the press and BROWSER opening, so a press here opens it at once, where a link from anywhere else waits for GO.
 */
let asked = null;
const listeners = new Set();
const FRESH_MS = 15000;
function askToSee(address) {
    asked = { address, at: Date.now() };
    for (const listener of listeners)
        listener();
}
/** The address asked for, once, if the press was just now. */
function takeAsked() {
    const held = asked;
    asked = null;
    return held !== null && Date.now() - held.at < FRESH_MS ? held.address : null;
}
function subscribeToAsked(listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
