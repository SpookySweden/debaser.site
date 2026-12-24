"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.backdropCard = backdropCard;
exports.setBackdropCard = setBackdropCard;
exports.subscribeToBackdropCard = subscribeToBackdropCard;
/**
 * The EDIT card the background sends (CYCLICAL OMEGA, SPEC-starfield-3 push 5, `Engine.card`): plain data, as it came from the
 * sky's thread (or the page's own step). The hookup (`../../components/backdrops/CanvasBackdrop.tsx`) writes it; the card's
 * mount (`OmegaInspect.tsx`) reads it and casts it to what its engine sends.
 */
let current = null;
const listeners = new Set();
function backdropCard() {
    return current;
}
function setBackdropCard(next) {
    if (next === current)
        return;
    current = next;
    for (const listener of listeners)
        listener();
}
function subscribeToBackdropCard(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
