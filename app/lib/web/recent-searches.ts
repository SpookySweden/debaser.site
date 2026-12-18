'use client';

/*
 * Recent searches (MEDIA redesign phase 2): the last few searches made in this browser, shown as keys under the box when it is
 * empty. Kept in this browser only (never the account, never the database), clearable, and the same list for the MEDIA page, the
 * QUEUE window and the dock's MEDIA window. The pure rules (order, one entry per search, the cap) are in search-panel.ts.
 */

import { useSyncExternalStore } from 'react';
import { withRecent, withoutRecent } from './search-panel';

const KEY = 'debaser.media.recent-searches.v1';
const NONE: readonly string[] = [];
const listeners = new Set<() => void>();
let memo: readonly string[] | null = null;

function read(): readonly string[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 200).slice(0, 8) : NONE;
  } catch {
    return NONE;
  }
}

function write(next: readonly string[]): void {
  memo = next.length > 0 ? next : NONE;
  try {
    if (next.length > 0) window.localStorage.setItem(KEY, JSON.stringify(next));
    else window.localStorage.removeItem(KEY);
  } catch {
    // Kept for this visit only: the listeners still hear it.
  }
  listeners.forEach((listener) => listener());
}

/** A search was made: it goes first. */
export function rememberSearch(box: string): void {
  write(withRecent(memo ??= read(), box));
}

/** One recent search taken out. */
export function forgetSearch(box: string): void {
  write(withoutRecent(memo ??= read(), box));
}

/** CLEAR RECENT. */
export function forgetAllSearches(): void {
  write(NONE);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The recent searches, newest first; none on the server's draw and until the browser has been read. */
export function useRecentSearches(): readonly string[] {
  return useSyncExternalStore(
    subscribe,
    () => (memo ??= read()),
    () => NONE,
  );
}
