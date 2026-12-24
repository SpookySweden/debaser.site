"use strict";
/**
 * CYCLICAL OMEGA's clock and its phases (SPEC-starfield-2.md; Luke, 2026-12-05). Luke's cosmology, Cyclical Omega (his
 * philosophy project, claims B1-B9), as a background: one cycle runs on the REAL clock, the same moment for everyone (his
 * answer "Real clock, same for all (Recommended)"), about an hour by default ("About an hour").
 *
 * The phase words are his own (his glossary and his confirmed claims), and the readout shows only them. Plain numbers: no
 * browser, so the checks run the same code the site does.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DISSOLVE_FROM = exports.ZOOM_LN = exports.SPREAD_TO = exports.RESCALE_FROM = exports.STILL_FROM = exports.PHASES = exports.CYCLE_MINUTES = exports.CYCLE_EPOCH = void 0;
exports.cycleAt = cycleAt;
exports.phaseAt = phaseAt;
exports.universeTime = universeTime;
exports.ease = ease;
exports.scaleAt = scaleAt;
exports.growthAt = growthAt;
exports.timeOfGrowth = timeOfGrowth;
/** The moment cycle 0 began: every visitor counts cycles from here, so everyone is at the same point of the same cycle. */
exports.CYCLE_EPOCH = Date.UTC(2026, 11, 5, 0, 0, 0);
/** One cycle, in minutes, as it comes (CYCLE knob: 10 minutes to 3 hours). */
exports.CYCLE_MINUTES = { least: 10, most: 180, default: 60 };
/**
 * The seven phases, as shares of one cycle (SPEC "What Luke sees, phase by phase"). `word` is on no screen: what is shown is `cosmology.ts`'s acts (one set of names).
 * OPEN MOMENT: his B7 ("the open moment"). THE GOO: his word (2026-12-22; the id stays `pbh`). DARK MATTER, FRICTION, EVENT
 * HORIZON, POINT B: his glossary. THAT IS THIS AND THIS IS THAT: his phrase (B4), shown while the zoom carries one cycle into the next.
 */
exports.PHASES = [
    { id: 'open', word: 'OPEN MOMENT', from: 0, to: 0.02 },
    { id: 'pbh', word: 'THE GOO', from: 0.02, to: 0.08 },
    { id: 'dark', word: 'DARK MATTER', from: 0.08, to: 0.25 },
    { id: 'friction', word: 'FRICTION', from: 0.25, to: 0.6 },
    { id: 'horizon', word: 'EVENT HORIZON', from: 0.6, to: 0.85 },
    { id: 'pointb', word: 'POINT B', from: 0.85, to: 0.92 },
    { id: 'rescale', word: 'THAT IS THIS AND THIS IS THAT', from: 0.92, to: 1 },
];
/** Where POINT B begins: from here to the end of the cycle the universe itself does not change (B3, B7: no change, no time). */
exports.STILL_FROM = 0.85;
/** Where the zoom into the next cycle begins. */
exports.RESCALE_FROM = 0.92;
/** Where the new cycle has spread out to its full size (the end of THE GOO). */
exports.SPREAD_TO = 0.08;
/**
 * How far the zoom goes, as a natural log: at the turn of the cycle the universe is shown 1/16 of its size, tiled (it is
 * periodic), so the screen stays full and the black holes are the size of dust. The new cycle starts at the same size and
 * spreads back out, so the join has no cut (B7: "Dispersal is rescaling, not splitting"). Push 3 drew it: at 1/64 the
 * whole universe was 8 by 4 squares, and the screen a wallpaper of one small tile; at 1/16 (32 by 16) the holes are
 * already smaller than a square and the repeat is too big to read as a pattern.
 */
exports.ZOOM_LN = Math.log(16);
/**
 * Where the next cycle starts to show through the zoom's dust, square by square, until at the turn it is all there: the
 * zoom's last frame is the next cycle's first (B4, "That is this and this is that").
 */
exports.DISSOLVE_FROM = 0.985;
/** Which cycle it is and how far through (0 to 1), at this real time. `offset` (in cycles) puts a sibling at its own point. */
function cycleAt(nowMs, minutes, offset = 0) {
    const length = Math.max(exports.CYCLE_MINUTES.least, Math.min(exports.CYCLE_MINUTES.most, minutes)) * 60000;
    const t = (nowMs - exports.CYCLE_EPOCH) / length + offset;
    const n = Math.floor(t);
    return { n, f: t - n };
}
/** The phase at this point of a cycle. */
function phaseAt(f) {
    for (const phase of exports.PHASES)
        if (f < phase.to)
            return phase;
    return exports.PHASES[exports.PHASES.length - 1];
}
/** The moment the universe itself is at: the cycle's point, held at POINT B's start from then to the end (nothing changes). */
function universeTime(f) {
    return Math.min(f, exports.STILL_FROM);
}
/** A smooth 0-to-1 ease (zero slope at both ends), so nothing starts or stops with a jolt. */
function ease(u) {
    const t = Math.min(1, Math.max(0, u));
    return t * t * (3 - 2 * t);
}
/**
 * How big the universe is shown, 1 at full size. During the zoom it shrinks from 1 to e^-ZOOM_LN; through OPEN MOMENT and
 * THE GOO the new cycle grows back from e^-ZOOM_LN to 1. So the last frame of one cycle and the first of the
 * next are drawn at the same size.
 */
function scaleAt(f) {
    if (f >= exports.RESCALE_FROM)
        return Math.exp(-exports.ZOOM_LN * ease((f - exports.RESCALE_FROM) / (1 - exports.RESCALE_FROM)));
    if (f < exports.SPREAD_TO)
        return Math.exp(-exports.ZOOM_LN * (1 - ease(f / exports.SPREAD_TO)));
    return 1;
}
/** Where the web starts to grow, the growth curve's steepness, and where it is full. */
const GROW_FROM = 0.06;
const GROW_TO = exports.STILL_FROM;
const GROW_PACE = 0.16;
/** The faint first ripples before the web grows (the old holes' pattern, faintly there at the OPEN MOMENT). */
const RIPPLE = 0.04;
/**
 * How far the web has grown, 0 to 1 (the Zel'dovich growth factor, in units of its value at POINT B). A faint `RIPPLE` while
 * the new cycle spreads, then fast growth through DARK MATTER that slows through FRICTION and EVENT HORIZON, as the real
 * universe's did. Held at 1 from POINT B on. Always rising.
 */
function growthAt(f) {
    const t = universeTime(f);
    if (t <= GROW_FROM)
        return (RIPPLE * Math.max(0, t)) / GROW_FROM;
    const whole = 1 - Math.exp(-(GROW_TO - GROW_FROM) / GROW_PACE);
    const part = (1 - Math.exp(-(t - GROW_FROM) / GROW_PACE)) / whole;
    return RIPPLE + (1 - RIPPLE) * Math.min(1, part);
}
/** The point of the cycle at which the web has grown to `g` (the inverse of `growthAt`); Infinity if it never does. */
function timeOfGrowth(g) {
    if (!(g <= 1))
        return Infinity;
    if (g <= RIPPLE)
        return (Math.max(0, g) * GROW_FROM) / RIPPLE;
    const whole = 1 - Math.exp(-(GROW_TO - GROW_FROM) / GROW_PACE);
    const part = (g - RIPPLE) / (1 - RIPPLE);
    const inside = 1 - part * whole;
    return inside <= 0 ? GROW_TO : Math.min(GROW_TO, GROW_FROM - GROW_PACE * Math.log(inside));
}
