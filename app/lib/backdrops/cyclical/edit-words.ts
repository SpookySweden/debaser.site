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
