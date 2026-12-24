/**
 * What PREFERENCES' BACKGROUND list marks (R1206-20): the reader's OWN saved background is the chosen row; while a profile's
 * look is worn, the drawn background (a different one) carries a small tag that it is theirs. The store side of
 * `BackdropChoice`, with no hook of its own: the component hands `subscribe` and `backdropRowsSnapshot` to React.
 */
import { backdropState, savedBackdropState, subscribeToBackdrop, type BackdropId } from './backdrop-slot';

export type BackdropRows = {
  /** The reader's own background: the pressed row. */
  saved: BackdropId;
  /** The background as drawn: the reader's own, or a worn one. */
  drawn: BackdropId;
};

/** Hears the reader's own background change and a worn one go on or off. */
export const subscribe = subscribeToBackdrop;

let last: BackdropRows | null = null;

/** The same object until the saved or the worn background changes, as a store snapshot must be. */
export function backdropRowsSnapshot(): BackdropRows {
  const saved = savedBackdropState().id;
  const drawn = backdropState().id;
  if (last === null || last.saved !== saved || last.drawn !== drawn) last = { saved, drawn };
  return last;
}

/** Which row is pressed (the reader's own) and which carries the tag (the drawn one, when it is not the reader's own). */
export function backdropRowMarks(rows: BackdropRows, rowId: BackdropId): { pressed: boolean; tagged: boolean } {
  return { pressed: rowId === rows.saved, tagged: rowId === rows.drawn && rows.drawn !== rows.saved };
}
