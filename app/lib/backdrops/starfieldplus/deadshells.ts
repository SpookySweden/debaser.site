/**
 * LIVING SKY, the shells round dead suns wired: which suns of the galaxy drawn have died, when, and their gas
 * (`cyclical/remnants.ts`) put with the galaxy's clouds, so the gas drawing renders it. Nothing is drawn here.
 *
 * A sun dies as it turns dwarf with the galaxy's age (`sim.ts` `ageStars`: when the age passes its own draw over the share of
 * suns a whole age takes), so a shell lies round a sun drawn as a dwarf. How long ago, in years: a whole age is `span` of the
 * cycle, so a shell grows for a while after the sun goes out and fades as the galaxy ages on. Every sun here is under 8 suns in
 * mass (`universe.ts`: 0.6 to 3.2), so each leaves a shell and a small ring, as a white dwarf does.
 */
import { remnantsOf, type RemnantGalaxy, type RemnantSun } from '../cyclical/remnants';
import type { Cloud } from './nebulae';

/** The share of the cycle a galaxy's whole age (0 to 1) is taken as: 50 billion years. */
export const DEAD_SPAN = 0.5;

export type DeadSuns = {
  systems: readonly { x: number; y: number; z: number; mass: number }[] | null;
  galaxy: RemnantGalaxy | null;
  /** The last lists joined, and the join (kept: the gas drawing reuses its work only for the same array). */
  from: readonly Cloud[] | null;
  shells: readonly Cloud[] | null;
  out: readonly Cloud[];
};

export const newDeadSuns = (): DeadSuns => ({ systems: null, galaxy: null, from: null, shells: null, out: [] });

export type DeadInput = {
  /** The galaxy's suns, how many of them the sim draws, and each one's own age draw (0 to 1). */
  systems: readonly { x: number; y: number; z: number; mass: number }[];
  count: number;
  drawOf: (k: number) => number;
  /** The share of suns that have died at age 1 (`sim.ts` AGE_DWARFS). */
  dwarfs: number;
  /** The galaxy's age, 0 to 1 (undefined: it has none, and no sun has died of it). */
  age: number | undefined;
  radius: number;
  seed: number;
};

/** `clouds` with the dead suns' shells after them (marked extra: they never take the galaxy's own clouds' room; unbent: see `nebulae.ts`). */
export function withShells(d: DeadSuns, clouds: readonly Cloud[], input: DeadInput): readonly Cloud[] {
  const { systems, age } = input;
  if (!(age !== undefined && age > 0)) return clouds;
  const count = Math.min(systems.length, input.count);
  if (d.systems !== systems || d.galaxy === null || d.galaxy.seed !== input.seed || d.galaxy.radius !== input.radius || d.galaxy.suns.length !== count) {
    const suns: RemnantSun[] = [];
    for (let k = 0; k < count; k += 1) {
      const s = systems[k];
      suns.push({ x: s.x, y: s.y, z: s.z, mass: s.mass, fate: { ignite: 0, tau: (input.drawOf(k) / input.dwarfs) * DEAD_SPAN, swallow: Infinity } });
    }
    d.systems = systems;
    d.galaxy = { kind: 'giant', seed: input.seed, radius: input.radius, suns };
  }
  const shells = remnantsOf(d.galaxy, Math.min(1, age) * DEAD_SPAN);
  if (shells.length === 0) return clouds;
  if (d.from !== clouds || d.shells !== shells) {
    d.from = clouds;
    d.shells = shells;
    d.out = [...clouds, ...shells.map((c) => ({ ...c, extra: true, unbent: true }))];
  }
  return d.out;
}
