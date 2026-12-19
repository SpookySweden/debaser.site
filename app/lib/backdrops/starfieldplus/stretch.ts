/**
 * SCALE-STRETCH card 3, G0 THREE RULERS, ALL AT 1: the pure law (SCALE-STRETCH.md 17.3). Nothing here reads a clock, keeps state
 * or knows a depth: `seen` is a function of where a thing is, nothing else. With every ratio at 1 it returns the very numbers
 * it was given (the same sums in the same order as today's drawing), so G0 changes no dot; G1 to G3 only change numbers.
 *
 *   drawn(body) = its sun's galaxy place                       (never stretched)
 *               + orbit offset from the sun  x S(r)            S: 1 at the sun's surface, rising to SUN by 2 sun radii
 *               + offset from its planet     x M(r)            M: 1 out to the rings' edge, rising to MOONS by the first moon
 *   and all of that system's drawing, sizes included, divided by STARS x SUN (galaxy units).
 *
 * The ramps are for touching: physics stays in today's space, so what touches there (a body on its sun, a moon on its world's
 * rings) touches on the screen, because the widening is exactly 1 at a surface and the whole offset is divided by STARS x SUN.
 *
 * TODO (G-spheres, not G0, 17.3 "Spheres"): a thing near a world it is not on the rail of (a thrown body, a sister planet on a
 * crossing orbit, a captured lump) is drawn by that world's ramp, blended in at the edge of the world's sphere, so a crash
 * between two worlds is drawn where they meet. No code yet: `seen` takes only a body's own sun and own planet.
 */

import type { Vec } from './universe';

export type Ratios = {
  /** How much smaller a whole system is drawn inside the same galaxy (TRUE SKIES: 211). */
  STARS: number;
  /** How much wider the orbits are against the bodies (52). */
  SUN: number;
  /** How much further out the moons are against their planet (18, giants 6). */
  MOONS: number;
  /**
   * G2: drawn in the system's own ruler (the frame, or the camera inside the system), where bodies keep today's sizes: the orbits and
   * moons are widened by their ramps and NOTHING divides by SUN (and STARS is 1 there). Absent or false: the galaxy's ruler, where the
   * whole system, sizes included, is divided by STARS x SUN.
   */
  FRAME?: boolean;
};

/** The three rulers. All 1 for G0; the owning lane sets them (G1 STARS, G2 SUN, G3 MOONS). */
export const RATIOS: Ratios = { STARS: 1, SUN: 1, MOONS: 1 };

/**
 * G1 THE STAR GULF: the STARS ruler's true value (TRUE SKIES, 17.1) and its switch. Off, RATIOS.STARS stays 1 and nothing moves
 * (every picture as before, dot for dot); `gearStars(true)` sets RATIOS.STARS to STARS_TRUE. Every reader of the ruler (this
 * file's law, starfieldplus/sim.ts's galaxy camera and zoomMost, CYCLICAL's road.ts cap and dive.ts's light-years) reads
 * RATIOS.STARS, so the depth and the drawing never disagree.
 */
export const STARS_TRUE = 211;
export function gearStars(on: boolean): void {
  RATIOS.STARS = on ? STARS_TRUE : 1;
}
/** G1 is on (2026-12-18): OMEGA draws the stars at their true distances; plain STARFIELDPLUS never reads it (starsOf). */
gearStars(true);

/** Smooth in `t` from 0 to 1, flat at both ends (no step, no kink where it meets the flat part). */
function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * S: how much wider than today a body's orbit offset from its sun is drawn, by its distance `r` from the sun's centre (today's
 * space). 1 at the sun's surface and inside it, `sun` (the ratio) from 2 sun radii out, smooth between.
 */
export function sunRamp(r: number, sunRadius: number, sun: number = RATIOS.SUN): number {
  if (!(r > sunRadius)) return 1;
  const end = sunRadius * 2;
  if (r >= end) return sun;
  return 1 + (sun - 1) * ease((r - sunRadius) / (end - sunRadius));
}

/**
 * M: how much further out than today a moon's offset from its planet is drawn, by its distance `r` from the planet's centre.
 * 1 out to the rings' edge (or the surface for a ringless world), `moons` (the ratio) from the first moon's orbit out, smooth
 * between. A planet with no gap between its rings and its first moon (`firstMoon <= ringEdge`) steps at the ring edge.
 */
export function moonRamp(r: number, ringEdge: number, firstMoon: number, moons: number = RATIOS.MOONS): number {
  if (!(r > ringEdge)) return 1;
  if (r >= firstMoon) return moons;
  return 1 + (moons - 1) * ease((r - ringEdge) / (firstMoon - ringEdge));
}

/** The sun's own place and size in galaxy units and today's: the only parts of a system `seen` reads of it. */
export type SunPlace = { x: number; y: number; z: number; radius: number };

/** What a body hangs on: its planet's rings' edge and its first moon's distance (both in today's space). */
export type Hang = {
  ringEdge: number;
  firstMoon: number;
  /** This world's own MOONS (G3: a giant's 6, the rest's 18); absent: the ratio's. */
  moons?: number;
};

/**
 * Where a body is drawn, written into `out` (nothing is allocated; inputs are never written). `orbit` is its offset from its
 * sun in today's space (a planet's own place, or the planet's for a moon), `moon` its offset from its planet (all zeros for a
 * planet, a sun's own point, or anything that hangs on the sun alone), `hang` the planet's rings and first moon.
 *
 * The sums run in the order today's drawing runs them, (sun + orbit) + moon, so at every ratio 1 the result is `===` the
 * input's, coordinate for coordinate.
 */
export function seen(sun: SunPlace, orbit: Vec, moon: Vec, hang: Hang, out: Vec, k: Ratios = RATIOS): Vec {
  const shrink = k.FRAME === true ? k.STARS : k.STARS * k.SUN;
  const ro = Math.sqrt(orbit.x * orbit.x + orbit.y * orbit.y + orbit.z * orbit.z);
  const s = sunRamp(ro, sun.radius, k.SUN);
  const rm = Math.sqrt(moon.x * moon.x + moon.y * moon.y + moon.z * moon.z);
  const m = moonRamp(rm, hang.ringEdge, hang.firstMoon, hang.moons ?? k.MOONS);
  const px = sun.x + (orbit.x * s) / shrink;
  const py = sun.y + (orbit.y * s) / shrink;
  const pz = sun.z + (orbit.z * s) / shrink;
  out.x = px + (moon.x * m) / shrink;
  out.y = py + (moon.y * m) / shrink;
  out.z = pz + (moon.z * m) / shrink;
  return out;
}

/** A length of a system's own (a body's radius, a ring's width) as drawn in galaxy units: divided by STARS x SUN. */
export function sizeSeen(length: number, k: Ratios = RATIOS): number {
  return length / (k.FRAME === true ? k.STARS : k.STARS * k.SUN);
}

/** SCALE-STRETCH G2 THE TRUE SUN: the SUN ruler's true value (17.1: the orbits 52 times wider against the bodies; 18 rolls). */
export const SUN_TRUE = 52;
/**
 * G2's own switch, apart from the STARS gear's (`gearStars`): `RATIOS.SUN` is 1 until this is called (it is, below, 2026-12-19),
 * and `trueSun(true)` sets it to `SUN_WIDTH`. Everything that reads the ruler (`seen`, `stretched`, the frame's spread `starsOf`) reads
 * `RATIOS.SUN`, so this one call turns them all on together. It is meant for the STARS gear on (the roll budget counts both).
 */
export function trueSun(on: boolean): void {
  RATIOS.SUN = on ? SUN_WIDTH : 1;
}
/**
 * THE ONE NUMBER (Luke, 2026-12-19, "as close as we can get to artistic realism while still being mostly communicable"): how many times wider than today
 * OMEGA draws every system's orbits against its bodies. `SUN_TRUE` (52) is the true figure; at 52 the whole-system view has no planet in it (planets-how-far-2:
 * under half a cell), so the width on is 4 (the coordinator, 2026-12-19: "4 goes" unless he says the full 52). 52 stays one edit away: change this line.
 */
export const SUN_WIDTH = 4;

/** SCALE-STRETCH G3 THE TRUE MOONS: the MOONS ruler's true value (17.1: a world's moons 18 times as far out against it; a giant's 6, `spheres.ts` `moonsOf`). */
export const MOONS_TRUE = 18;
/**
 * G3's own switch, apart from the STARS gear's and SUN's: `RATIOS.MOONS` is 1 until this is called (it is, below, 2026-12-19), and
 * `trueMoons(true)` sets it to `MOONS_WIDTH`. `stretched` and the rails, the moon halo and a planet visit's framing read it.
 */
export function trueMoons(on: boolean): void {
  RATIOS.MOONS = on ? MOONS_WIDTH : 1;
}
/** The moons' width on: as far as the orbits' (their true 18 at most): 4 with the orbits at 4, a giant's `GIANT_MOONS` never over it. */
export const MOONS_WIDTH = Math.min(MOONS_TRUE, SUN_WIDTH);
/**
 * G2 and G3 are on (Luke, 2026-12-19, looking at the live site: "most planets still close to star"; the coordinator's word): OMEGA draws the planets at
 * their true distance from their star and the moons at theirs; plain STARFIELDPLUS (frozen) never reads either (`sunIn` and `moonsIn` in sim.ts).
 */
trueSun(true);
trueMoons(true);
