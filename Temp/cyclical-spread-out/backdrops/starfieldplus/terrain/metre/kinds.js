"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.kindOf = kindOf;
exports.pileAt = pileAt;
exports.hardAt = hardAt;
const noise_1 = require("../noise");
const deep_1 = require("../grown/deep");
const grid_1 = require("../grown/grid");
const field_1 = require("./field");
const KINDS = {
    wet: { name: 'wet', life: 3, soil: 1, bare: false, blocks: 1 },
    dry: { name: 'dry', life: 2, soil: 0.45, bare: false, blocks: 1 },
    mats: { name: 'mats', life: 1, soil: 0.3, bare: false, blocks: 1 },
    ice: { name: 'ice', life: 0, soil: 0, bare: true, blocks: 1 },
    bare: { name: 'bare', life: 0, soil: 0, bare: true, blocks: 1 },
};
/** Younger than this a wet world has no roots yet. */
const ROOTS = 0.1;
function kindOf(w) {
    if (w.kind === 'desert')
        return KINDS.dry;
    if (w.kind === 'ice')
        return KINDS.ice;
    if (w.kind === 'temperate' || w.kind === 'ocean')
        return w.age < ROOTS ? KINDS.mats : KINDS.wet;
    return KINDS.bare;
}
/** ROCK lies in beds, hard and soft by turns, one pile through the whole world: so many metres hold one of each. */
const BED = 110;
const TILT = 0.05;
const tilts = new WeakMap();
function tiltOf(w) {
    let t = tilts.get(w);
    if (t === undefined) {
        const r = (n) => ((0, noise_1.hash32)(w.seed, 801, n) / 4294967296) * 2 - 1;
        t = { x: r(1) * TILT * deep_1.RADIUS, y: r(2) * TILT * deep_1.RADIUS, z: r(3) * TILT * deep_1.RADIUS };
        tilts.set(w, t);
    }
    return t;
}
/** How far up the pile of beds a place is (a unit point, and metres over the sea). */
function pileAt(w, x, y, z, high) {
    const t = tiltOf(w);
    return high + t.x * x + t.y * y + t.z * z + 22 * (0, field_1.grain)(w, 3, 1900, x, y, z);
}
/** How hard the stone is there, 0 to 1; it goes over from bed to bed within two metres. */
function hardAt(w, pile) {
    const i = Math.floor(pile / BED);
    const r = (n) => (0, noise_1.hash32)(w.seed, i, n) / 4294967296;
    const from = (i + 0.1 + 0.3 * r(811)) * BED;
    const thick = 18 + 26 * r(812);
    const edge = Math.min(pile - from, from + thick - pile);
    const soft = 0.12 * r(813);
    return soft + (0.7 + 0.3 * r(814) - soft) * (0, grid_1.clamp)(edge / 2 + 0.5, 0, 1);
}
