/**
 * OMEGA-STRUCTURE GALAXY-VIEW V1 GRAINS (the design: `GALAXY-VIEW.md`): the stars a galaxy shows from OUTSIDE. A galaxy's picture
 * from far off is its 96 to 320 systems, one cell each: no brightness makes that draw arms. The grains are the galaxy's other
 * suns: thousands of faint single cells, seeded, never visitable, drawn only from outside, in the galaxy's own units (the same
 * frame as `layout.ts`'s systems). PORTABLE: pure, seeded, no clock, no browser, no `Math.random`.
 *
 * This file's first commit is the TYPE only (what a portrait carries, for V4 in `starfieldplus/sim.ts` to be built against);
 * the maker follows in the next.
 */

/** A galaxy's grains, as parallel arrays (15 bytes a grain). `x`, `y`, `z`: the galaxy's units, the heart at the origin. */
export type Grains = {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** The sun's heat, 0 (red) to 255 (blue-white): `sunColour`'s own scale (heat 0 to 1). */
  readonly heat: Uint8Array;
  /** 0 to 255: the grain's distance from the middle over the galaxy's radius (the wave reads it). */
  readonly rank: Uint8Array;
  /** An index into `GRAIN_LIGHT`: how much of its ink the grain shows. */
  readonly light: Uint8Array;
};
