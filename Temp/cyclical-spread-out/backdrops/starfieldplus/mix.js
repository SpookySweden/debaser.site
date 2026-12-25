"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MIX = void 0;
exports.inVault = inVault;
exports.wildAt = wildAt;
/** One system in `wild` keeps rainbow suns and planets; inside a black hole's sealed vault one in `vault`. */
exports.MIX = { wild: 1 / 50, vault: 1 / 4 };
/**
 * THE VAULTS' HOOK: the galaxy states that lie inside a sealed vault (dark matter's, `cyclical/darkmatter.ts`). Whoever builds
 * a galaxy marks it here (`inVault`), and its rainbow systems are then `MIX.vault` of them. Unmarked: `MIX.wild`.
 */
const vaulted = new WeakSet();
function inVault(galaxy, inside) {
    if (inside)
        vaulted.add(galaxy);
    else
        vaulted.delete(galaxy);
}
/** Each system's own roll, 0 to 1, worked out once. */
const rolls = new WeakMap();
function rollOf(system) {
    let roll = rolls.get(system);
    if (roll === undefined) {
        let h = 2166136261;
        for (let n = 0; n < system.name.length; n += 1)
            h = Math.imul(h ^ system.name.charCodeAt(n), 16777619);
        h = Math.imul(h ^ Math.round(system.mass * 1e6), 16777619);
        h ^= h >>> 15;
        h = Math.imul(h, 0x2c1b3c6d);
        h ^= h >>> 12;
        roll = (h >>> 0) / 4294967296;
        rolls.set(system, roll);
    }
    return roll;
}
/** Whether `system` keeps rainbow colours in MIX, in this galaxy state. */
function wildAt(galaxy, system) {
    return rollOf(system) < (vaulted.has(galaxy) ? exports.MIX.vault : exports.MIX.wild);
}
