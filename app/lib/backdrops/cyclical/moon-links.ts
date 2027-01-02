import type { Free, Sandbox } from '../starfieldplus/powers';

/**
 * MOON HOLD: which free bodies are moons held by their planet (`edit-live.ts`'s `holdMoons`), kept on the bodies themselves
 * so a saved scene holds its moons when it is loaded (`scene-live.ts` saves the links as `held` and `moonOf`). A moon's link
 * names its planet and every body of its system as it was taken off its rails (its sister moons and its sun among them).
 * Pure: no clock, no Math.random.
 */
export type MoonLink = { planet: Free; system: readonly Free[]; k: number };

const LINKS = new WeakMap<Free, MoonLink>();
const HELD = new WeakMap<Sandbox, Set<Free>>();

/** `moon` held by `link.planet` in sandbox `sb`, from now on. */
export function linkMoon(sb: Sandbox, moon: Free, link: MoonLink): void {
  LINKS.set(moon, link);
  HELD.set(sb, (HELD.get(sb) ?? new Set()).add(moon));
}

/** `moon` held by nothing any more (a world that goes round its sun again). */
export function unlinkMoon(sb: Sandbox, moon: Free): void {
  LINKS.delete(moon);
  HELD.get(sb)?.delete(moon);
}

/** The moon's link, if it is a held moon. */
export const moonLinkOf = (f: Free): MoonLink | undefined => LINKS.get(f);

/** The held moons of a sandbox (undefined: none ever). */
export const heldMoons = (sb: Sandbox): ReadonlySet<Free> | undefined => HELD.get(sb);
