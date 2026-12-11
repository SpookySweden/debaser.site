'use client';

/** Small things CARDBOT's tabs share: the fault chip, and a list of cards that takes one press of Tab, not one a card. */

import { useState, type KeyboardEvent } from 'react';

/** A refusal or an error in words (docs/design.md: faults are Rose chips). */
export const FAULT = 'w-fit bg-bubble-pale px-1 text-label text-ink-bar';

/**
 * A card's thin picture, its right 168 of 256: nearly half of HearthstoneJSON's are blank white at the left, by up to 75
 * (82 counting the other flat edges), measured over 590 cards. The same crop for all, so a list's pictures line up.
 */
export const STRIP = 'aspect-[168/59] w-auto shrink-0 object-cover object-right';

/** What a row of `useRowStop`'s list spreads onto itself. */
export type RowStop = { tabIndex: 0 | -1; onFocus: () => void };

/** Up, down, Home and End walk a list's rows. Reads the focus from the list's own page, so it works in FLOAT too. */
function walkRows(event: KeyboardEvent<HTMLElement>) {
  const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(':scope > li[tabindex]'));
  const at = rows.indexOf(event.currentTarget.ownerDocument.activeElement as HTMLElement);
  if (at === -1) return;
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: rows.length - 1 }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  rows[to]?.focus();
}

/**
 * One Tab stop for a list of rows: the first, or the one last focused; the arrows move between them. `keys` are the rows
 * that can be pointed at, in order; a row that leaves the list gives the stop back to the first.
 */
export function useRowStop(keys: readonly string[]): { list: { onKeyDown: typeof walkRows }; row: (key: string) => RowStop } {
  const [last, setLast] = useState<string | null>(null);
  const stop = last !== null && keys.includes(last) ? last : (keys[0] ?? null);
  return {
    list: { onKeyDown: walkRows },
    row: (key) => ({ tabIndex: key === stop ? 0 : -1, onFocus: () => setLast(key) }),
  };
}
