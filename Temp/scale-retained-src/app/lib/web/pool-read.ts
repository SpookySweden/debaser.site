import { collapsePage, type WebStreamItem } from './dedupe';
import { collapseCollections } from './media-collections';
import { compareFor } from './paging';
import type { WebItem } from './types';

/**
 * MEDIA's whole saved stream in one read (R1130-64 A, 2026-12-05): the same rows `listItems` gives page after page, made at
 * once from everything read. Measured from SERVER on the live site (344 rows): 7 pages one after another took 4.5 s, one read
 * 1.2 s (medians of 3). Pure, so the mock and the Supabase repository give the same rows.
 *
 * Only for a stream that fits: a repository that finds more than `max` rows (stream or media titles) refuses with
 * `POOL_TOO_BIG`, and the feed reads it page by page as before (use-feed-signals.ts `readStreamPool`).
 */
export const POOL_TOO_BIG = 'POOL_TOO_BIG';

/**
 * The pool's rows from the whole stream and the whole media titles, newest first, at most `max`.
 * `siblings`: the stream rows a page's sibling read would find (dedupe.ts `collapsePage`); with the whole stream in hand
 * every copy is already here, so no second read is needed. A media title is never folded into a stream row.
 */
export function assemblePool(stream: readonly WebItem[], siblings: readonly WebItem[], media: readonly WebItem[], max: number): WebStreamItem[] {
  const rows = collapsePage(stream, siblings, siblings);
  const films = collapseCollections(media, media).map((item) => ({ ...item, alsoOn: [] }));
  return [...rows, ...films].sort(compareFor('desc')).slice(0, max);
}
