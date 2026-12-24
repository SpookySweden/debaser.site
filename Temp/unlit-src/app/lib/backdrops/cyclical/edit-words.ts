import type { RowKey } from './edit-model';

/**
 * The EDIT card's keys as one-press action words for the background (SPEC-starfield-3 push 5): the page sends them with
 * `fireBackdropAction`, the sky's thread reads them back (`dive.ts`). Words only, so the page needs none of the sky's code.
 */
export const EDIT_RESET = 'edit-reset';
export const EDIT_CLOSE = 'edit-close';
export const EDIT_FOLLOW = 'edit-follow';

/** One row set: `edit|<body>|<row>|<value as JSON>`. */
export const editAction = (id: string, key: RowKey, value: number | string | boolean): string => `edit|${id}|${key}|${JSON.stringify(value)}`;

export type EditWord = { id: string; key: RowKey; value: number | string | boolean };

/** An `editAction` word read back, or null (another action, or a value that is not a number, word or switch). */
export function readEditAction(action: string): EditWord | null {
  if (!action.startsWith('edit|')) return null;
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
