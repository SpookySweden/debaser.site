/**
 * ONE BLACK HOLE (`one-hole.ts`, `one-hole-map.ts`), its switch by itself, so that a page can read it without carrying the holes. On for everybody since 2 January 2027 (Luke: "the exmaples look good kep working"), for OMEGA alone; with it all that is
 * the new holes': their rings, the bend behind them, THE SHARED PULSE and its light going outward. Off: every picture is as it was before them. For a week an address with `?holes=0` shows the old ones in that tab, to compare.
 */
export const ONE_HOLE = { on: true };
/** Whether this tab shows the old ones: once asked for it stays, whatever a window does to the address. */
export const OLD_HOLES = { tab: false };
export const oldHolesAsked = (search: string): boolean => new URLSearchParams(search).get('holes') === '0';
/** What the corner says in such a tab. */
export const OLD_WORDS = 'THE BLACK HOLES AS THEY WERE, TO COMPARE, FOR A WEEK · THE NEW ONES: THE SAME ADDRESS WITHOUT ?holes=0';
