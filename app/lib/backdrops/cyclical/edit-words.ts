import type { RowKey } from './edit-model';

/**
 * The EDIT card's keys as one-press action words for the background (SPEC-starfield-3 push 5): the page sends them with
 * `fireBackdropAction`, the sky's thread reads them back (`dive.ts`). Words only, so the page needs none of the sky's code.
 */
export const EDIT_RESET = 'edit-reset';
export const EDIT_CLOSE = 'edit-close';
export const EDIT_FOLLOW = 'edit-follow';
/** BODY EDITOR B8. */
export const EDIT_UNDO = 'edit-undo';
export const EDIT_COPY = 'edit-copy';
export const EDIT_PASTE = 'edit-paste';

/** BODY EDITOR B7: the slider let go of with nothing to keep. */
export const EDIT_LET = 'edit-let';
/** ...a row's value tried while the slider is held: shown, not done. */
export const tryAction = (id: string, key: RowKey, value: number): string => `try|${id}|${key}|${JSON.stringify(value)}`;
/** The rows that are tried first: those that change where a body goes. */
export const TRIED: ReadonlySet<string> = new Set(['speed', 'heading', 'climb', 'distance', 'stretch', 'tilt']);

/** Where the card stands (shares of the window: left, top, right, bottom), told by the page whenever that changes; null: none is open. What the sky points at must not lie under it. No touch. */
export type CardBox = { x0: number; y0: number; x1: number; y1: number };
export const CARD_AT = 'card-at|';
export const cardAtAction = (box: CardBox | null): string => CARD_AT + (box === null ? '' : [box.x0, box.y0, box.x1, box.y1].map((n) => n.toFixed(4)).join(','));
export function readCardAt(action: string): CardBox | null {
  const [x0, y0, x1, y1, more] = action.slice(CARD_AT.length).split(',').map((n) => (n === '' ? Number.NaN : Number(n)));
  return more === undefined && [x0, y0, x1, y1].every(Number.isFinite) && x1 > x0 && y1 > y0 ? { x0, y0, x1, y1 } : null;
}

/** One row set: `edit|<body>|<row>|<value as JSON>`. */
export const editAction = (id: string, key: RowKey, value: number | string | boolean): string => `edit|${id}|${key}|${JSON.stringify(value)}`;

export type EditWord = { id: string; key: RowKey; value: number | string | boolean };

/** An `editAction` word read back, or null (another action, or a value that is not a number, word or switch). */
export function readEditAction(action: string, word: 'edit' | 'try' = 'edit'): EditWord | null {
  if (!action.startsWith(`${word}|`)) return null;
  const [, id, key, raw] = action.split('|');
  if (id === undefined || key === undefined || raw === undefined) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'number' && typeof value !== 'string' && typeof value !== 'boolean') return null;
  return { id, key: key as RowKey, value };
}
