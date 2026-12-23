"use strict";
/**
 * STARFIELDPLUS-2 step 6, the sky breathing with the music (Luke, 2026-11-30: "Yes, add it with a knob (Recommended)"): how
 * loud what plays is, from what the player bar's sound graph already says about itself (`app/components/SoundGraph.tsx`
 * writes `data-sound-graph`, which sound it hears, and `data-sound-graph-level`, the last second's loudness, on its canvas).
 * Read only: nothing in the audio code is touched, nothing is listened to twice, nothing is recorded or sent.
 *
 * Only a sound that is really heard counts: nothing playing ('off') and the graph's gentle swell ('gentle', which is not the
 * sound) give null, and the sky rests. Swappable (`loudness`) so the checks can play it music without a browser.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.FULL_LEVEL = exports.loudness = void 0;
function fromGraph() {
    let loudest = null;
    for (const graph of document.querySelectorAll('canvas[data-sound-graph]')) {
        const source = graph.dataset.soundGraph;
        if (source === undefined || source === 'off' || source === 'gentle')
            continue;
        const level = Number(graph.dataset.soundGraphLevel);
        if (Number.isFinite(level) && level >= 0)
            loudest = Math.max(loudest ?? 0, Math.min(1, level));
    }
    return loudest;
}
/** How loud what plays is, 0 to 1, or null when nothing is heard. Always null in Node. */
exports.loudness = { current: typeof document === 'undefined' ? () => null : fromGraph };
/** The level at which the sky is fully swelled: the graph's bars, averaged, rarely go much above this on real music. */
exports.FULL_LEVEL = 0.4;
