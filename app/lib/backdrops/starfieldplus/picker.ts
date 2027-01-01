/**
 * THE PICKER (docs/lanes/picker/REPORT.md): a system one can read and pick from. The one place its switches are. All off: every picture is as it was, cell for cell.
 *   `on`      all its parts, for one tab: `?picker=1`
 *   WORLDS    OMEGA's setting of that name (`PICKER_SET`, told by `dive.ts`): all its parts
 *   `lines`   the orbits as dots that never come apart (`orbit-dots.ts`), and the picked world's as one unbroken line: alone, without the rest
 *   `solid`   with the lines: every orbit unbroken, not only the picked world's
 *   `bright`  with the lines: how much brighter than its orbit's own light the picked world's line is
 *   `names`   a numeral on each world, the whole name on the picked or pointed at one (`../cyclical/system-names.ts`)
 *   `list`    the sun and its worlds as keys at the left (`../cyclical/system-says.ts`, `SystemList.tsx`)
 *   `glide`   a pick comes nearer, or goes farther, by the same share every moment (`world-way.ts`)
 */
export const PICKER = { on: false as boolean, lines: false as boolean, names: false as boolean, list: false as boolean, glide: false as boolean, solid: false as boolean, bright: 2 };
/** `hushed`: put away by its own key, or the page set out for a room: neither list nor names. */
export const PICKER_SET = { on: false as boolean, hushed: false as boolean };

export const pickerHas = (part: 'lines' | 'names' | 'list' | 'glide'): boolean => PICKER.on || PICKER_SET.on || PICKER[part];

/**
 * Where the last picture wrote its names (`../cyclical/system-names.ts`), so that a name is its world: pointed at and clicked as the world is (`hands-picks.ts`). Of one sky, `of`.
 * `p`: the world, -1 the sun. Kept in place: nothing is made for a picture.
 */
const MOST_NAMED = 40;
export const NAMED = { of: null as object | null, n: 0, k: -1, p: new Int8Array(MOST_NAMED), at: new Int16Array(MOST_NAMED * 4) };
export function named(p: number, x0: number, y0: number, x1: number, y1: number): void {
  if (NAMED.n >= MOST_NAMED) return;
  NAMED.p[NAMED.n] = p;
  NAMED.at.set([x0, y0, x1, y1], NAMED.n * 4);
  NAMED.n += 1;
}
/** Whose name is under a spot of sky `of`: a world's number, -1 the sun's, -2 none. */
export function nameUnder(of: object, x: number, y: number): number {
  // (Switched off, no name is there, whatever the last picture wrote.)
  if (NAMED.of !== of || !pickerHas('names')) return -2;
  for (let n = 0; n < NAMED.n; n += 1) {
    const at = n * 4;
    if (x >= NAMED.at[at] - 1 && x < NAMED.at[at + 2] + 1 && y >= NAMED.at[at + 1] - 1 && y < NAMED.at[at + 3] + 1) return NAMED.p[n];
  }
  return -2;
}
