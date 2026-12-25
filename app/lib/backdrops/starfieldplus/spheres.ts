/**
 * SCALE-STRETCH cards 7 and 9 (G2 THE TRUE SUN, G3 THE TRUE MOONS), the pure part: the spheres (17.3 "Spheres") and the angle
 * helpers the proofs read. Like `stretch.ts` nothing here reads a clock, keeps state or knows a depth: every function is of where
 * things are, nothing else, and nothing is allocated (results are written into `out`).
 *
 * THE PROBLEM. `stretch.ts`'s ramps widen what hangs on a sun or a planet. A thing that hangs on neither (a thrown body, a sister
 * planet on a crossing orbit, a captured lump) is drawn by its sun's ramp alone, so two things that touch in today's space (where
 * physics stays) are drawn their whole offset x SUN / (STARS x SUN) apart while their sizes were divided by STARS x SUN: a crash
 * drawn 52 radii from what it hit.
 *
 * THE SPHERE. Each world has a sphere round it in today's space: its `reach` (the surface, or the rings' edge) inside, `span` x
 * `reach` outside. A thing within a world's sphere is drawn at that world's drawn centre plus its own true offset from the world
 * (widening 1: they touch where they touch), blended with where the ordinary law would draw it by the sphere's weight, which is 1
 * inside, 0 outside, smooth between (no step, no kink at either edge). Out of every sphere it is drawn exactly as `seen` draws it.
 *
 * WHO ANCHORS. Of two worlds close together the BIGGER one anchors (equal sizes: the lower id), and only it draws the smaller
 * through its sphere: the smaller is drawn by its anchor's place, the anchor's place by its own sun's ramp, so there is never a
 * loop. A sun anchors anything near it (a body falling in is drawn lying on the disc, to its own radius). A moon on a planet's
 * rail is not a case for a sphere: it is `moonRamp`'s. A sphere is all in out to the two surfaces touching (anchor reach plus the
 * thing's radius), so what lies on a world is drawn exactly on it.
 */

import type { Vec } from './universe';
import { MOONS_WIDTH, moonRamp, RATIOS, SUN_WIDTH, sizeSeen, sunRamp, type Ratios } from './stretch';

/** The ratios OMEGA draws (SCALE-STRETCH 17.1 asks for 211, 52, 18; `SUN_WIDTH` is the one number the width on is, in stretch.ts). G2 and G3 set `RATIOS` to these; the checks read them from here. */
export const TRUE_RATIOS: Readonly<Ratios> = { STARS: 211, SUN: SUN_WIDTH, MOONS: MOONS_WIDTH };
/** A giant's moons go this many times out (6), not 18 (SCALE-STRETCH 17.1). */
export const GIANT_MOONS = 6;
/** A world over this radius (today's space) is a giant: universe.ts gives the same ones four moons. */
export const GIANT_RADIUS = 0.6;
/** How wide a sphere is, in its world's reach: the blend runs from 1 reach (all in) to this many (all out). */
export const SPHERE_SPAN = 4;

/** The MOONS ratio a world takes: a giant's 6 or everyone else's `moons` (18). */
export function moonsOf(planetRadius: number, moons: number = TRUE_RATIOS.MOONS): number {
  return planetRadius > GIANT_RADIUS ? Math.min(moons, GIANT_MOONS) : moons;
}

/** Smooth in `t` from 0 to 1, flat at both ends. */
function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * A sphere's weight at distance `d` from its world's centre: 1 at `inner` and inside, 0 at `outer` and beyond, smooth between.
 */
export function sphereWeight(d: number, inner: number, outer: number): number {
  if (!(d > inner)) return 1;
  if (d >= outer) return 0;
  return 1 - ease((d - inner) / (outer - inner));
}

/** A world a thing may be drawn through: where it is and where it is drawn. */
export type Anchor = {
  /** Its own number; breaks a tie between worlds of one size (the lower id anchors). */
  id: number;
  /** Today's offset from the sun, the space the thing is placed in. */
  at: Vec;
  /** Where it is drawn (galaxy units): what `seen` gave it. */
  drawn: Vec;
  /** Its radius in today's space. */
  radius: number;
  /** How far its touching reaches (its radius, or its rings' edge): the sphere is all in out to here, plus the thing's own radius. */
  reach: number;
  /** A sun: it anchors whatever comes near it, however big (a dwarf is smaller than a giant). */
  sun?: boolean;
  /** How big it and all about it is drawn (TRUE SIZES 2: `true-bodies.ts` `worldShare`); absent: 1. */
  share?: number;
};

/**
 * Where a thing is drawn (written into `out`): `own` is where `seen` drew it by its own sun's ramp, `at` its offset from the sun in
 * today's space, `radius` its radius, `id` its own number (never an anchor of itself), `shrink` STARS x SUN. Each anchor bigger than
 * the thing (or as big, with a lower id) pulls it by its weight toward `anchor.drawn + (at - anchor.at) / shrink`; with several
 * pulling at once the pulls are shared out so the sum never passes 1. No anchor near: `out` is `own`, exactly.
 */
export function seenNear(own: Vec, at: Vec, radius: number, id: number, anchors: readonly Anchor[], shrink: number, out: Vec): Vec {
  let total = 0;
  let px = 0;
  let py = 0;
  let pz = 0;
  for (let n = 0; n < anchors.length; n += 1) {
    const a = anchors[n];
    if (a.id === id) continue;
    if (!(a.sun === true || a.radius > radius || (a.radius === radius && a.id < id))) continue;
    const dx = at.x - a.at.x;
    const dy = at.y - a.at.y;
    const dz = at.z - a.at.z;
    // (All in out to where the two surfaces touch, so a thing lying on a world is drawn exactly on it, not nearly.)
    const inner = a.reach + radius;
    const w = sphereWeight(Math.sqrt(dx * dx + dy * dy + dz * dz), inner, inner * SPHERE_SPAN);
    if (w <= 0) continue;
    total += w;
    px += w * (a.drawn.x + (dx * (a.share ?? 1)) / shrink - own.x);
    py += w * (a.drawn.y + (dy * (a.share ?? 1)) / shrink - own.y);
    pz += w * (a.drawn.z + (dz * (a.share ?? 1)) / shrink - own.z);
  }
  if (total <= 0) {
    out.x = own.x;
    out.y = own.y;
    out.z = own.z;
    return out;
  }
  const share = 1 / Math.max(1, total);
  out.x = own.x + px * share;
  out.y = own.y + py * share;
  out.z = own.z + pz * share;
  return out;
}

const DEG = 180 / Math.PI;

/** The angle (degrees) a ball of `radius` fills at `distance` from its middle: 2 atan(radius / distance). */
export function angleOf(radius: number, distance: number): number {
  return 2 * Math.atan(radius / distance) * DEG;
}

/**
 * The angle the sun fills, in degrees, from a world `distance` from its middle (today's space) round a sun of radius `sunRadius`,
 * as the drawing at ratios `k` shows it: the drawn sun's radius over the drawn distance (`stretch.ts`: STARS cancels).
 */
export function sunAngleAt(sunRadius: number, distance: number, k: Ratios = RATIOS): number {
  const shrink = k.STARS * k.SUN;
  return angleOf(sizeSeen(sunRadius, k), (distance * sunRamp(distance, sunRadius, k.SUN)) / shrink);
}

/**
 * The angle a moon of `moonRadius` fills, in degrees, standing on the ground (the surface nearest it) of a world of `planetRadius`,
 * for a moon `moonA` out (today's space) as drawn at ratios `k`, with `ringEdge` and `firstMoon` the world's ramp.
 */
export function moonAngleFromGround(moonRadius: number, planetRadius: number, moonA: number, ringEdge: number, firstMoon: number, k: Ratios = RATIOS): number {
  const shrink = k.STARS * k.SUN;
  const far = (moonA * moonRamp(moonA, ringEdge, firstMoon, k.MOONS)) / shrink;
  return angleOf(moonRadius / shrink, far - planetRadius / shrink);
}

/** The angle a world of `planetRadius` fills, in degrees, from the middle of its moon `moonA` out, as drawn at ratios `k`. */
export function planetAngleFromMoon(planetRadius: number, moonA: number, ringEdge: number, firstMoon: number, k: Ratios = RATIOS): number {
  const shrink = k.STARS * k.SUN;
  return angleOf(planetRadius / shrink, (moonA * moonRamp(moonA, ringEdge, firstMoon, k.MOONS)) / shrink);
}
