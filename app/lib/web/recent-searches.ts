'use client';

/*
 * Recent searches (MEDIA redesign phase 2): the last few searches made in this browser, shown as keys under the box when it is
 * empty. Kept in this browser only (never the account, never the database) and clearable. One list per kind of screen, because the
 * words differ: MEDIA and the dock's MEDIA window share `debaser.media.recent-searches.v1`; the QUEUE window keeps its own
 * (`debaser.queue.recent-searches.v1`), since its TYPE words (music, books) and `in:your-youtube` mean nothing to MEDIA, and MEDIA's
 * (`type:image`, `in:openverse`) mean nothing to a room. The pure rules (order, one entry per search, the cap) are in search-panel.ts.
 */

import { useSyncExternalStore } from 'react';
import { withRecent, withoutRecent } from './search-panel';

const NONE: readonly string[] = [];

/** One list of recent searches kept under `key`: the same rules and the same keys on the page, a list apiece. */
function recentList(key: string) {
  const listeners = new Set<() => void>();
  let memo: readonly string[] | null = null;

  function read(): readonly string[] {
    try {
      const kept: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
      return Array.isArray(kept) ? kept.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 200).slice(0, 8) : NONE;
    } catch {
      return NONE;
    }
  }

  function write(next: readonly string[]): void {
    memo = next.length > 0 ? next : NONE;
    try {
      if (next.length > 0) window.localStorage.setItem(key, JSON.stringify(next));
      else window.localStorage.removeItem(key);
    } catch {
      // Kept for this visit only: the listeners still hear it.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    /** A search was made: it goes first. */
    remember: (box: string): void => write(withRecent((memo ??= read()), box)),
    /** One recent search taken out. */
    forget: (box: string): void => write(withoutRecent((memo ??= read()), box)),
    /** CLEAR RECENT. */
    forgetAll: (): void => write(NONE),
    /** The recent searches, newest first; none on the server's draw and until the browser has been read. */
    use: (): readonly string[] =>
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useSyncExternalStore(
        subscribe,
        () => (memo ??= read()),
        () => NONE,
      ),
  };
}

const media = recentList('debaser.media.recent-searches.v1');
export const rememberSearch = media.remember;
export const forgetSearch = media.forget;
export const forgetAllSearches = media.forgetAll;
export const useRecentSearches = media.use;

/** SEARCH's own list: it searches the whole site, so its words are a list apart. */
const site = recentList('debaser.search.recent-searches.v1');
export const rememberSiteSearch = site.remember;
export const forgetSiteSearch = site.forget;
export const forgetAllSiteSearches = site.forgetAll;
export const useSiteRecentSearches = site.use;

/** The QUEUE window's own list: its TYPE words and YOUR YOUTUBE are not MEDIA's. */
const queue = recentList('debaser.queue.recent-searches.v1');
export const rememberQueueSearch = queue.remember;
export const forgetQueueSearch = queue.forget;
export const forgetAllQueueSearches = queue.forgetAll;
export const useQueueRecentSearches = queue.use;
