/**
 * THE HOLE IS FAR (Luke, 2026-12-24: "the centeral black hole should feel very far away at the centre, even if you are near the
 * middle, like it would"): a galaxy's great hole at the size its MASS gives it. Four million suns are a dark disc twenty
 * light-minutes across, and the nearest sun stands 5,520 light years off: so from every sun it is far too small to see,
 * and only who goes all the way there, some ninety rolls, finds the hole he knows. Close by nothing is different: how a
 * hole is drawn hangs only on how many of its own radii off it is (`grand.ts`).
 *
 * PURE: no clock, no state. OMEGA's alone: a hole says its true size itself (`Hole.truly`, given by `cyclical/structure.ts`), and
 * STARFIELDPLUS's never do.
 */
import { ARRIVE_AT, grandRadius } from './grand';
import type { Hole } from './universe';

export const HOLE_FAR = {
  /** The one switch. Off, every picture, word and roll is as it was. */
  on: true,
  /**
   * How long the way in is, from the nearest sun to the hole: 1, all of it, as it truly is; 0.5, half as many rolls; 0.25, a quarter.
   * Every distance inside that last gulf is drawn in by the same law (`drawnIn`), so what lies on the way keeps its order and its share of it.
   */
  way: 0.5,
};

/** How big a hole truly is, in its galaxy's units: its dark disc's radius, and the gulf round it, from which on in the way may be shortened. */
export type Truly = { readonly dark: number; readonly gulf: number };

/** Where a thing truly `off` units from the heart is drawn, by how long the way is. */
export const drawnIn = (off: number, gulf: number): number => (HOLE_FAR.way === 1 || off >= gulf || off <= 0 ? off : gulf * (off / gulf) ** HOLE_FAR.way);
/** ...and back: how far off what is drawn there truly is (the corner's figure). */
export const trulyOff = (drawn: number, gulf: number): number => (HOLE_FAR.way === 1 || drawn >= gulf || drawn <= 0 ? drawn : gulf * (drawn / gulf) ** (1 / HOLE_FAR.way));

/** So many of its dark disc's radii off is a hole come to (`ARRIVE_AT`, in its own radii). */
const COME = ARRIVE_AT / (Math.sqrt(27) / 2);
/** A great hole's dark disc, its radius in the galaxy's units, as it is drawn. (A shorter way ends where the true one does: before the hole, the corner's figure true.) */
export const darkOf = (hole: Pick<Hole, 'r' | 'truly'>): number => (hole.truly === undefined ? grandRadius(hole.r) : drawnIn(hole.truly.dark * COME, hole.truly.gulf) / COME);
/** How many times smaller than it was drawn before: a visit to it measures its zooms by the hole, the galaxy round it by this. */
export const heartGear = (hole: Pick<Hole, 'r' | 'truly'>): number => (hole.truly === undefined ? 1 : grandRadius(hole.r) / darkOf(hole));
/** How much of it is drawn, by its dark disc's radius on the screen in cells: none under a quarter of a cell, all of it from one. */
export const shownAt = (cells: number): number => Math.max(0, Math.min(1, (cells - 0.25) / 0.75));
