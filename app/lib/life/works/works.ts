/**
 * WHAT THEY LEAVE: the great works of old peoples, as a galaxy's history hands them over (a row a work; nothing here makes one). Pure numbers, no picture:
 * how much of its sun's light a work lets through at a year, and whether its makers still tend it.
 */

/** A row of the history's `works` (the shape agreed with whoever writes the history; years since the history began). */
export type Work = { kind: 'swarm' | 'ring' | 'mark'; sun: number; people: number; from: number; /** the year its makers left it; Infinity: tended */ dark: number; /** the share of its sun's light it takes */ dims: number };

/** A work stands from the year it was built: nobody's leaving takes it away. */
export const stands = (work: Work, year: number): boolean => year >= work.from;
export const tended = (work: Work, year: number): boolean => stands(work, year) && year < work.dark;

/** How much of sun `sun`'s light comes through all that stands round it at `year`, 0 to 1. Dark works take as much as tended ones: the things are still there. */
export function through(works: readonly Work[], sun: number, year: number): number {
  let share = 1;
  for (const work of works) if (work.sun === sun && stands(work, year)) share *= 1 - work.dims;
  return share;
}

/** Years after its makers have gone by which orbits that nobody holds have drifted into one even haze (0: as they left them). Chosen, for the eye. */
export const DRIFTS = 20_000;
export const drifted = (work: Work, year: number): number => (year <= work.dark ? 0 : Math.min(1, (year - work.dark) / DRIFTS));
