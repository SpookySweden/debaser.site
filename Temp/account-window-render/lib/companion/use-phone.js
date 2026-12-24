'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usePhone = usePhone;
exports.useReducedMotion = useReducedMotion;
const react_1 = require("react");
/**
 * A media query, read the moment the page is in the browser (null on the server and in the hydrating render), so the
 * companion never runs one frame on a guess: a phone as a computer, or reduced motion as motion.
 */
function useMediaQuery(query) {
    return (0, react_1.useSyncExternalStore)((listener) => {
        const list = window.matchMedia(query);
        list.addEventListener('change', listener);
        return () => list.removeEventListener('change', listener);
    }, () => window.matchMedia(query).matches, () => null);
}
/**
 * A device with no mouse or pen at all: a phone or a tablet. The site gives phones the desktop zoomed out (a fixed 1280px
 * layout, `app/layout.tsx`), so the width cannot tell them apart; the pointer can. The companion is off on these unless
 * it is switched on there (SPEC-companion.md, decision 2). Null until it can be read.
 */
function usePhone() {
    const fine = useMediaQuery('(any-pointer: fine)');
    return fine === null ? null : !fine;
}
/** The reader asked for less motion. Null until it can be read. */
function useReducedMotion() {
    return useMediaQuery('(prefers-reduced-motion: reduce)');
}
