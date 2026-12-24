/** Where a card stands on the page. */
export type Spot = { left: number; top: number; width: number };

/** Cards whose tops differ by less than this stand in one row. */
const SAME_ROW = 4;

/**
 * Which card an arrow goes to in a GRID list (MEDIA-DESIGN 5a and "keyboard only, grid view"): LEFT and RIGHT along the list's
 * order, UP and DOWN to the card in the next row nearest under this one's middle, HOME and END to the ends of the row. Read from
 * where the cards stand, so a full-width row among them is simply a row of one. It stays put at the edges.
 */
export function moveByPlace(spots: readonly Spot[], from: number, key: string): number {
  const here = spots[from];
  if (here === undefined) return from;
  if (key === 'ArrowRight') return Math.min(from + 1, spots.length - 1);
  if (key === 'ArrowLeft') return Math.max(from - 1, 0);
  const row = (top: number) => spots.flatMap((spot, index) => (Math.abs(spot.top - top) < SAME_ROW ? [index] : []));
  if (key === 'Home') return row(here.top)[0];
  if (key === 'End') return row(here.top).at(-1) ?? from;
  if (key !== 'ArrowDown' && key !== 'ArrowUp') return from;
  const tops = spots.map((spot) => spot.top).filter((top) => (key === 'ArrowDown' ? top >= here.top + SAME_ROW : top <= here.top - SAME_ROW));
  if (tops.length === 0) return from;
  const middle = here.left + here.width / 2;
  const away = (index: number) => Math.abs(spots[index].left + spots[index].width / 2 - middle);
  return row(key === 'ArrowDown' ? Math.min(...tops) : Math.max(...tops)).reduce((best, index) => (away(index) < away(best) ? index : best));
}
