"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dwarfClassOf = exports.forgetDwarfs = exports.DWARFS = void 0;
exports.dwarfsOf = dwarfsOf;
exports.litAt = litAt;
exports.dwarfInk = dwarfInk;
const engine_1 = require("../engine");
const rails_1 = require("./rails");
const places_1 = require("./places");
/**
 * UV1b DWARFS, TWO WAYS (GALAXY-LIFE 16.6): a dwarf galaxy is not a steady cell. One that still burns sparkles: it swells to blue-white
 * for a few seconds at a time, more often the harder it burns, and between is its own colour; a spent one is a steady dim cell in its
 * own red. (A dwarf is a void's galaxy: `places.ts`.) Pure: the moment comes from the caller, never from chance, so two visitors at the
 * same moment see the same cells lit. Giants and spirals are never touched. Cost: a few multiplies for each dwarf, nothing allocated.
 */
exports.DWARFS = {
    on: true,
    /** Potential (what it has left, 0 to 1) under which a dwarf is spent: salmon and redder on the ramp. */
    spentBelow: 0.25,
    /** How much potential it takes to go out: its light over this much above `spentBelow`, its dimming over this much below. */
    goesOut: 0.05,
    /** And how much it must have burnt since its first suns for its light to be whole: one that lights in a lit spell swells up too, and never blinks on. */
    comesOn: 0.02,
    /** A lit spell is one slot long (ms); the slot's own luck says whether it is lit. */
    slotMs: 4000,
    /** How long the light takes to come up or go down at a slot's edge (ms): a slow swell, so the field never flickers. */
    swellMs: 1500,
    /** The share of slots lit: from a dwarf barely burning to one burning fully. */
    chance: { least: 0.12, most: 0.7 },
    /** How near its luck a dwarf's chance must come to be part lit: as its burn moves, a spell fades in or out and never cuts. */
    soft: 0.08,
    /** The brightest a burning dwarf rests at (`luma`), so its light always has room to show: a duller one rests as it always was. */
    rest: 160,
    /** A spent one's steady dim. */
    spentDim: 0.9,
    /** The colour a lit dwarf goes toward, and how far at full light. */
    blueWhite: (0, engine_1.pixel)(200, 222, 255),
    toward: 0.9,
};
const KEPT = new WeakMap();
/** A cut of THE BLOCK filled anew (`block-cut.ts`): which of its galaxies are dwarfs is asked again. */
const forgetDwarfs = (cycle) => void KEPT.delete(cycle);
exports.forgetDwarfs = forgetDwarfs;
/** Made once a cycle (read it once a frame, not once a dot). */
function dwarfsOf(cycle) {
    const kept = KEPT.get(cycle);
    if (kept)
        return kept;
    const places = (0, places_1.placesOf)(cycle);
    const m = cycle.matter;
    const out = { is: new Uint8Array(m.n), seed: new Int32Array(m.n), phase: new Float32Array(m.n) };
    for (let i = 0; i < m.n; i += 1) {
        const patch = (0, places_1.patchIndexOf)(m.qx[i], m.qy[i]);
        if (places.kind[patch] !== 0)
            continue;
        out.is[i] = 1;
        out.seed[i] = (0, rails_1.hash)(patch, 17);
        out.phase[i] = ((0, rails_1.hash)(patch, 91) & 1023) / 1024;
    }
    KEPT.set(cycle, out);
    return out;
}
/** Which matter dots of a cycle are dwarfs (1). */
const dwarfClassOf = (cycle) => dwarfsOf(cycle).is;
exports.dwarfClassOf = dwarfClassOf;
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t) => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
/** A dwarf's luck in one slot, 0 to 1 (two whole numbers in, no list made: `hash` takes a list). */
function luckOf(seed, slot) {
    let h = Math.imul(seed ^ slot, 0x5bd1e995);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/**
 * How lit a burning dwarf is at `moment` (ms), 0 to 1: its slot's luck against its chance, swelling into the next slot's over `swellMs`
 * at the slot's end. `seed` and `phase` are its own (`dwarfsOf`; the phase so the slots do not change together), `burn` its burning, 0 to 1.
 */
function litAt(seed, phase, burn, moment) {
    const chance = exports.DWARFS.chance.least + (exports.DWARFS.chance.most - exports.DWARFS.chance.least) * clamp(burn);
    const at = moment / exports.DWARFS.slotMs + phase;
    const slot = Math.floor(at);
    const now = clamp((chance - luckOf(seed, slot)) / exports.DWARFS.soft + 0.5);
    const into = (at - slot) * exports.DWARFS.slotMs - (exports.DWARFS.slotMs - exports.DWARFS.swellMs);
    if (into <= 0)
        return now;
    const next = clamp((chance - luckOf(seed, slot + 1)) / exports.DWARFS.soft + 0.5);
    return now + (next - now) * smooth(into / exports.DWARFS.swellMs);
}
/**
 * Dwarf `dot`'s ink. `ink` is its steady colour (what it has left, how hard it burns and how hard it is stirred); `burn` its own burning,
 * 0 to 1, without the stirring, so a stroke of FRICTION never switches it on or off; `stirred` the stirring there, 0 to 1, which shows
 * as bright as it always did. One not alight yet is its steady colour; a spent one that colour a little dimmer, steady; a burning one
 * rests at most `rest` bright and comes up blue-white while lit. `calm` (reduced motion, or time not at its own pace): no light comes up.
 */
function dwarfInk(ink, of, dot, potential, burn, stirred, moment, calm) {
    if (burn <= 0.02)
        return ink;
    const { spentBelow, goesOut } = exports.DWARFS;
    const bright = luma(ink);
    const most = exports.DWARFS.rest + (255 - exports.DWARFS.rest) * stirred;
    const base = bright > most ? (0, engine_1.shade)(ink, most / bright) : ink;
    if (potential <= spentBelow)
        return (0, engine_1.shade)(base, 1 - (1 - exports.DWARFS.spentDim) * clamp((spentBelow - potential) / goesOut));
    if (calm)
        return base;
    const light = litAt(of.seed[dot], of.phase[dot], burn, moment) * clamp((potential - spentBelow) / goesOut) * smooth((1 - potential) / exports.DWARFS.comesOn);
    return light <= 0 ? base : (0, engine_1.mix)(base, exports.DWARFS.blueWhite, light * exports.DWARFS.toward);
}
