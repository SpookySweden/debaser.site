"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.leftWord = leftWord;
exports.shareWord = shareWord;
exports.anchorWords = anchorWords;
exports.secondLine = secondLine;
exports.skeletonFor = skeletonFor;
const skeleton_1 = require("./skeleton");
const layout_1 = require("./layout");
/**
 * GALAXY MEANING part M8, THE WORDS (the thinker's GALAXY-MEANING.md), and Luke's two-line hover (12-12, "build all five"):
 * the hover of a galaxy says WHAT it is on the first line (kind, place, stage, heart: `galaxyLine` in `sim.ts`, as it was) and
 * HOW IT STANDS on the second: what it has left, its anchors, how much of it is uncharted, and whether you have been there.
 * PORTABLE: pure, no clock, no browser. The skeleton is dealt from the kind and seed alone, so the words cannot change mid-cycle.
 */
/** The unlit-galaxy figure: how much a galaxy has left, as a whole percent (the colour shows the same number: `RAMP` in `sim.ts`). */
function leftWord(potential) {
    return `${Math.round(Math.min(1, Math.max(0, potential)) * 100)}% LEFT`;
}
/** A share of the disc, in the words a person would use. */
function shareWord(share) {
    if (share >= 0.95)
        return 'ALL';
    if (share >= 0.42)
        return 'HALF';
    if (share >= 0.3)
        return 'A THIRD';
    if (share >= 0.22)
        return 'A QUARTER';
    return 'A FIFTH';
}
/** `7 ANCHORS · A THIRD UNCHARTED (STORM)`; wholly charted: `7 ANCHORS`; a wild dwarf: `UNCHARTED (STORM)`; a dwarf with none: `NO ANCHORS`. */
function anchorWords(sk) {
    const count = sk.anchors.length;
    const anchors = count === 0 ? 'NO ANCHORS' : `${count} ${count === 1 ? 'ANCHOR' : 'ANCHORS'}`;
    const un = sk.uncharted;
    if (un === null || sk.cause === null)
        return anchors;
    const cause = skeleton_1.CAUSE_WORD[sk.cause];
    if (sk.kind === 'dwarf' && un.shape === 'all')
        return count === 0 ? `UNCHARTED (${cause})` : `${anchors} · UNCHARTED (${cause})`;
    return `${anchors} · ${shareWord(un.share)} UNCHARTED (${cause})`;
}
/** The second line of a galaxy's hover: `60% LEFT · 7 ANCHORS · A THIRD UNCHARTED (STORM) · VISITED`. */
function secondLine(sk, potential, visited) {
    return `${leftWord(potential)} · ${anchorWords(sk)}${visited ? ' · VISITED' : ''}`;
}
/** The skeleton a galaxy's hover words come from. Dealt from the kind and seed alone (HOME's heart is 10 across, as the layout's). */
const KEPT = new Map();
function skeletonFor(kind, seed, home) {
    const key = seed * 3 + (kind === 'dwarf' ? 0 : kind === 'spiral' ? 1 : 2) + (home ? 0.5 : 0);
    const kept = KEPT.get(key);
    if (kept !== undefined)
        return kept;
    const made = (0, skeleton_1.skeletonOf)(kind, seed, layout_1.RADIUS[kind], home ? 10 : (0, layout_1.heartRadius)(kind, seed));
    if (KEPT.size > 256)
        KEPT.clear();
    KEPT.set(key, made);
    return made;
}
