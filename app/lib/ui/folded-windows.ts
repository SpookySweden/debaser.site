/**
 * The windows with a dock button, folded away (Luke, 2026-12-25: "tabs like the media tab here should have a collapse button,
 * which saves your place").
 *
 * A folded window is still open and still drawn, only out of sight (`DockWindow`), so its words, filters, open item and scroll
 * are where they were. Its dock button, and anything that opens it on something new, brings it back; `×` still closes it, and
 * then it opens fresh. It lasts for this visit only: nothing here is saved, and nothing pops up by itself after a reload.
 *
 * Importing nothing but types, so each window's own open-or-shut store can use it.
 */

import type { DockKey } from './dock';

export type FoldKey = Extract<DockKey, 'media' | 'forum' | 'account' | 'arcade' | 'music' | 'queue' | 'history' | 'desk' | 'search' | 'modules'>;

/** Folded just now. A new set on every change, as `useSyncExternalStore` needs. */
let folded: ReadonlySet<string> = new Set();
/** The windows drawn just now as windows that can fold (a desktop): a phone's sheet cannot, and its key shuts it. */
const drawn = new Set<FoldKey>();
const listeners = new Set<() => void>();
const NONE: ReadonlySet<string> = new Set();

function set(next: ReadonlySet<string>): void {
  folded = next;
  for (const listener of listeners) listener();
}

export function subscribeToFolded(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const foldedWindows = (): ReadonlySet<string> => folded;
export const foldedOnServer = (): ReadonlySet<string> => NONE;
export const isFolded = (key: FoldKey): boolean => folded.has(key);

export function foldWindow(key: FoldKey): void {
  if (!drawn.has(key) || folded.has(key)) return;
  set(new Set([...folded, key]));
}

/** Brings it back. True when it was folded, so that a key that would otherwise shut an open window knows it only unfolds. */
export function unfoldWindow(key: FoldKey): boolean {
  if (!folded.has(key)) return false;
  const next = new Set(folded);
  next.delete(key);
  set(next);
  return true;
}

/** A window drawn where it can fold. The answer is its goodbye: closed (or gone narrow), it is not folded any more. */
export function mayFold(key: FoldKey): () => void {
  drawn.add(key);
  return () => {
    drawn.delete(key);
    unfoldWindow(key);
  };
}

/** The dock's button for a window: shut, it opens; open, it folds away; folded, it comes back as it was. */
export function pressDockWindow(key: FoldKey, open: boolean, toggle: () => void): void {
  if (unfoldWindow(key)) return;
  if (open && drawn.has(key)) foldWindow(key);
  else toggle();
}
