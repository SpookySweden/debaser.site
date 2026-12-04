import { createWindowSlot } from '../ui/window-slot';
import type { WebStreamItem } from './dedupe';

/**
 * THE MEDIA window (R1202-12 THE DOCK step 5, SPEC-dock.md; Luke, 2026-12-02: "add a few more like media, forum, account,
 * etc and have them each open uniquely curated windows suiting to their purpose and contents, os remaining as the old
 * way"). The dock's MEDIA key opens it over whatever page is up, and it shows more as it grows:
 *   small  - what is playing now, your playlists, and a search line that searches MEDIA in OS;
 *   wider  - adds the newest finds, with their pictures;
 *   big    - nearly the whole MEDIA stream: the search runs in the window, more finds a screen at a time, the live rooms.
 * It is built from MEDIA's parts, never the page's own stream (WebStream writes the address, keeps one copy of its place
 * in a module and listens to the whole document, so a second one would fight the page). Its open-or-shut lives here,
 * apart from every page (the FORUM window's way, `../forum/forum-window.ts`). `?mediawin=1` on any page opens it (`?media=`
 * is already the stream room's word, `../watch/watch-window.ts`).
 */

export type MediaWindowState = { open: boolean };

const SHUT: MediaWindowState = { open: false };
const slot = createWindowSlot<MediaWindowState>(SHUT);

export const mediaWindowState = slot.state;
export const mediaWindowServerState = (): MediaWindowState => SHUT;
export const subscribeToMediaWindow = slot.subscribe;

export function openMediaWindow(): void {
  if (!slot.state().open) slot.set({ open: true });
}

export function closeMediaWindow(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleMediaWindow(): void {
  if (slot.state().open) closeMediaWindow();
  else openMediaWindow();
}

export const MEDIA_WINDOW_PARAM = 'mediawin';
export const MEDIA_WINDOW_HREF = `/media?${MEDIA_WINDOW_PARAM}=1`;

/**
 * The page's own part of an address (`?` dropped): without the window's word, so the MEDIA page never keeps `?mediawin=1`
 * as the address plain /media takes back (WebStream, M14). Untouched when the word isn't there.
 */
export function pageAddress(search: string): string {
  const bare = search.replace(/^\?/, '');
  if (!mediaWindowRequested(bare)) return bare;
  const rest = new URLSearchParams(bare);
  rest.delete(MEDIA_WINDOW_PARAM);
  return rest.toString();
}

export function mediaWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get(MEDIA_WINDOW_PARAM) !== null;
}

/** The window's box: small on its first opening, a column beside the page; it grows by hand or by FILL. */
export const MEDIA_WINDOW = { size: { w: 400, h: 560 }, min: { w: 320, h: 300 } } as const;

/** The window's three sizes, read off the width its body has (the FORUM window's breaks, so the two grow alike). */
export type MediaTier = 'small' | 'wider' | 'big';
export const MEDIA_TIER_WIDER = 560;
export const MEDIA_TIER_BIG = 900;

export function mediaTier(width: number): MediaTier {
  if (width >= MEDIA_TIER_BIG) return 'big';
  if (width >= MEDIA_TIER_WIDER) return 'wider';
  return 'small';
}

/** How many finds a screen holds: a strip of pictures at the wider size, a page of them when big (MEDIA's own 12). */
export const MEDIA_FINDS_WIDER = 6;
export const MEDIA_FINDS_PAGE = 12;

/**
 * The finds the window has read, a screen at a time. `retry`: where the read that failed started (null: the first screen), so
 * TRY AGAIN reads that screen again and keeps what is shown.
 */
export type Finds<T extends { id: string } = WebStreamItem> = { items: T[]; next: string | null; busy: boolean; failed: boolean; asked: boolean; retry: string | null };
export const NO_FINDS: Finds<never> = { items: [], next: null, busy: false, failed: false, asked: false, retry: null };

/**
 * A read starting at `cursor`. A new search (or the first screen) starts empty, so a search that fails never leaves the last
 * one's finds and its next screen under its own heading; MORE (a cursor) keeps the screens already read.
 */
export function findsReading<T extends { id: string }>(now: Finds<T>, cursor: string | null): Finds<T> {
  if (cursor === null) return { items: [], next: null, busy: true, failed: false, asked: true, retry: null };
  return { ...now, busy: true, failed: false, asked: true, retry: null };
}

/** The answer to a read from `cursor`: a first screen replaces, a further one is added, and a find already shown is not added twice. */
export function findsLanded<T extends { id: string }>(now: Finds<T>, cursor: string | null, page: { items: T[]; nextCursor: string | null }): Finds<T> {
  const had = new Set(cursor === null ? [] : now.items.map((item) => item.id));
  const added = page.items.filter((item) => !had.has(item.id));
  return { items: cursor === null ? page.items : [...now.items, ...added], next: page.nextCursor, busy: false, failed: false, asked: true, retry: null };
}

/** A read from `cursor` that failed: what was shown stays, and TRY AGAIN reads from the same place. */
export function findsFailed<T extends { id: string }>(now: Finds<T>, cursor: string | null): Finds<T> {
  return { ...now, busy: false, failed: true, asked: true, retry: cursor };
}

/**
 * The finds the window shows: only rows with a picture (the wider size is "the newest finds with pictures"), in the
 * stream's own order, each once. Rows without one wait for the page.
 */
export function findsWithPictures(items: readonly WebStreamItem[], cap: number): WebStreamItem[] {
  const seen = new Set<string>();
  const out: WebStreamItem[] = [];
  for (const item of items) {
    if (out.length >= cap) break;
    if (seen.has(item.id) || typeof item.thumbnailUrl !== 'string' || item.thumbnailUrl.length === 0) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}
