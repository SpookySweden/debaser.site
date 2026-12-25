"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.glowValues = exports.GLOW = void 0;
exports.glowOf = glowOf;
exports.glowIn = glowIn;
const fate_1 = require("./fate");
const hearth_sums_1 = require("./hearth-sums");
const pair_make_1 = require("./pair-make");
const places_1 = require("./places");
const rails_1 = require("./rails");
const surroundings_1 = require("./surroundings");
/**
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): how misty a galaxy is, by its own gas and dust. Nobody chooses it.
 *
 * The glow between suns is their light thrown back by dust. Dust is the ash of dead suns, held in the gas: none in a newborn, the most when 37 in 100 of the gas is left, gone with the last of it. What isn't
 * glow is suns, each a dot: the same light, only gathered. Gas and dust are lost to a crowd and to every meeting alike; how much dust there is besides goes by the galaxy's kind.
 *
 * PURE, and one place: the drawing and the check ask it, and whoever else wants to know (the map, the hover). By patch, so the same at every DETAIL; a moment's answer hangs on nothing before it, so it runs back
 * when time does.
 */
exports.GLOW = {
    /** The one switch. Off: every picture is as it was. */
    on: true,
    /**
     * FOUR ESTIMATES, NOT MEASURED. `thick`: how much light so much dust throws back (the glow is `1 - e^(-thick x dust)`). `holds`: how much of its dust a kind can hold: a dwarf is too light to keep its ash, a
     * giant's gas is too hot for dust. `crowd`: what the thickest knot tears out of a galaxy.
     * How much hangs on them: with dust half as thick (1.5) no galaxy is full (over 80 in 100 glow); twice as thick (6), 41 to 43 in 100 are. As they stand, 16.
     */
    thick: 3,
    holds: { spiral: 1, dwarf: 0.35, giant: 0.08 },
    crowd: 0.8,
};
const MIDDLE = { spin: 0, gap: 1 };
/** The gas its suns have not used up, `x` burn times after its first light: `gasAt`'s (`fate.ts`), the same to the last place in every browser. */
const gasBy = (x) => (x > 0 ? (0, hearth_sums_1.expOf)(-x / fate_1.GLOW.gasLong) : 1);
/** The ash held in so much gas: `e g ln(1 / g)`, 1 at the most. */
const ashBy = (x) => (x > 0 ? (2.718281828459045 * gasBy(x) * x) / fate_1.GLOW.gasLong : 0);
/** A cycle's meetings by galaxy, made once for a list. */
const BY_PATCH = new WeakMap();
function meetingsBy(meetings, patch) {
    let by = BY_PATCH.get(meetings);
    if (by === undefined) {
        by = new Map();
        for (const m of meetings)
            for (const me of [m.i, m.j]) {
                const own = by.get(me);
                if (own === undefined)
                    by.set(me, [m]);
                else
                    own.push(m);
            }
        BY_PATCH.set(meetings, by);
    }
    return by.get(patch) ?? [];
}
/** What the meetings begun by `f` have left it of its gas: each takes its own share, by how much heavier the other is, evenly over the meeting's length. */
function leftBy(cycle, patch, f, burnt, meetings, passOf) {
    const { kind } = (0, places_1.placesOf)(cycle);
    const weight = (p) => surroundings_1.SURROUND.weights[places_1.KIND_IDS[kind[p]]];
    let left = 1;
    for (const m of meetingsBy(meetings, patch)) {
        if (f <= m.start)
            continue;
        const x = burnt(m.start);
        const stays = (0, pair_make_1.discLeft)({ ratio: weight(m.i === patch ? m.j : m.i) / weight(patch), gas: gasBy(x), age: (0, fate_1.ageOf)(x), ...(passOf(m, patch) ?? MIDDLE) });
        left *= 1 + (stays - 1) * (0, pair_make_1.ease)((f - m.start) / Math.max(1e-6, m.len));
    }
    return left;
}
const rounded = (v) => Math.round(v * 1e6) / 1e6;
/**
 * The law, for the galaxy of patch `own` at the moment `f` of its cycle (once a hole has it: as it was then). `meetings`: all of the cycle's (`meetingsOf`), or null while they are not known: then none is
 * counted. `passOf`: how the pass of one lies, where that is known (`pair-map.ts` `passOf`); else the middle one.
 */
function glowOf(cycle, own, f, meetings, passOf = () => null) {
    const patch = (0, rails_1.lifePatchOf)(own);
    const rails = (0, rails_1.patchRailsOf)(cycle);
    const at = Math.min(f, rails.swallow[patch]);
    const burnt = (g) => Math.max(0, (g - rails.ignite[patch]) / Math.max(1e-6, rails.tau[patch]));
    const x = burnt(at);
    const c = Math.min(1, (0, surroundings_1.countAround)(cycle, at, patch) / surroundings_1.SURROUND.full);
    const held = (1 - exports.GLOW.crowd * c * c) * (meetings === null ? 1 : leftBy(cycle, patch, at, burnt, meetings, passOf));
    const dust = exports.GLOW.holds[places_1.KIND_IDS[(0, places_1.placesOf)(cycle).kind[patch]]] * ashBy(x) * held;
    // (To a millionth: what is counted from sums of the browser's own must not differ by their last place.)
    return { gas: rounded(gasBy(x) * held), dust: rounded(dust), glow: rounded(1 - (0, hearth_sums_1.expOf)(-exports.GLOW.thick * dust)) };
}
/** The law's numbers as a galaxy's values carry them to its drawing (as `gasValues` its clouds'; not knobs), and read back: null where there are none. */
const glowValues = ({ gas, dust, glow }) => ({ glowGas: gas, glowDust: dust, glowShare: glow });
exports.glowValues = glowValues;
function glowIn(values) {
    const { glowGas: gas, glowDust: dust, glowShare: glow } = values;
    return exports.GLOW.on && typeof gas === 'number' && typeof dust === 'number' && typeof glow === 'number' ? { gas, dust, glow } : null;
}
