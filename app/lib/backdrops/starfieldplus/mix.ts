/**
 * COLOURS MIX's RAINBOW SYSTEMS (Luke, 2026-12-11: "one in 50 systems, rainbow and much more common inside black hole
 * vaults"). MIX itself (OMEGA's default: the suns and planets as SKY has them, the rest as RAINBOW) is `sim.ts`'s renderStars;
 * this is the now-and-then whole system that keeps rainbow suns and planets in it.
 *
 * Which system is a rainbow one is seeded by the system itself (its name and its sun's mass, fixed when the universe is made,
 * not its place, which EDIT can move), so it is the same one every frame, at every distance, in every browser.
 */
import type { StarSystem } from './universe';

/** One system in `wild` keeps rainbow suns and planets; inside a black hole's sealed vault one in `vault`. */
export const MIX = { wild: 1 / 50, vault: 1 / 4 };
/** One system in how many, for words. */
export const wildOneIn = (): number => Math.round(1 / MIX.wild);

/**
 * THE VAULTS' HOOK: the galaxy states that lie inside a sealed vault (dark matter's, `cyclical/darkmatter.ts`). Whoever builds
 * a galaxy marks it here (`inVault`), and its rainbow systems are then `MIX.vault` of them. Unmarked: `MIX.wild`.
 */
const vaulted = new WeakSet<object>();
export function inVault(galaxy: object, inside: boolean): void {
  if (inside) vaulted.add(galaxy);
  else vaulted.delete(galaxy);
}

/** Each system's own roll, 0 to 1, worked out once. */
const rolls = new WeakMap<StarSystem, number>();
function rollOf(system: StarSystem): number {
  let roll = rolls.get(system);
  if (roll === undefined) {
    let h = 2166136261;
    for (let n = 0; n < system.name.length; n += 1) h = Math.imul(h ^ system.name.charCodeAt(n), 16777619);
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
export function wildAt(galaxy: object, system: StarSystem): boolean {
  return rollOf(system) < (vaulted.has(galaxy) ? MIX.vault : MIX.wild);
}
