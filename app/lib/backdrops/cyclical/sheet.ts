/**
 * Whether the map goes round. It does (what leaves one side comes in at the other), but for THE DRAWING OUT (`MASS`, drawing-in.ts): there it is
 * drawn out from one side, a sheet with a near side and a far one, and nothing is the shorter way round. Every place of the map is folded and
 * measured through here. `flat` is set as the universe is stepped and as it is drawn. Pure sums, nothing imported, so any file may.
 */
export const SHEET = { flat: false };

/** `ask`, of a map that goes round, whatever this moment's does (THE BLOCK's room). */
export function goingRound<T>(ask: () => T): T {
  const { flat } = SHEET;
  SHEET.flat = false;
  try {
    return ask();
  } finally {
    SHEET.flat = flat;
  }
}

/** `v` brought into the first `span` of a side that goes round; on a flat sheet, as it is. */
export const foldOn = (v: number, span: number): number => (SHEET.flat ? v : v - span * Math.floor(v / span));
/** The way from one place to another: the short way round, or on a flat sheet the only one. */
export const wayOn = (d: number, span: number): number => (SHEET.flat ? d : d - span * Math.round(d / span));
