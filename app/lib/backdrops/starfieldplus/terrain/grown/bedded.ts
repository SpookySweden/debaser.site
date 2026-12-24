/**
 * CANYONS IN BEDS: its one switch, in a file of its own that imports nothing. What draws the picture and bakes the tiles reads it here and loads nothing of the beds' laws while it is off; and a helper
 * thread may read it: from `switch.ts` it could not, for that starts the helper, whose bundle would hold itself without end (the build stands still).
 */

/** OFF: the grown land as it is, sample for sample. It asks for `GROWN.rain` (`switch.ts`) too. (`strata.ts` passes it on.) */
export const GROWN = { beds: false as boolean };
