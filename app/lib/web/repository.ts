import { isSupabaseConfigured } from '../supabase/client';
import type { WebStreamItem, WebStreamPage } from './dedupe';
import { getMockWebRepository } from './mock-web-repository';
import { getSupabaseWebRepository } from './supabase-web-repository';
import { withoutShorts } from './shorts-client';
import type { WebItem, WebPlatform, WebSource } from './types';

/**
 * Where /web reads its stream from, by the same switch as the other features. Default is the mock, so the
 * site runs with no backend. Once the `web_items` migration is pushed and the ingest has run, set
 *
 *   NEXT_PUBLIC_WEB_DATA_SOURCE=supabase
 *
 * in `.env.local` (and in Vercel or `.env.production`) to read the `web_items` / `web_sources` tables.
 */
export type WebDataSource = 'mock' | 'supabase';

export const WEB_DATA_SOURCE: WebDataSource =
  process.env.NEXT_PUBLIC_WEB_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : 'mock';

export type ListWebItemsInput = {
  /** Opaque, from a previous page's `nextCursor`. Omitted for the first page. */
  cursor?: string | null;
  limit?: number;
};

export type SearchWebItemsInput = ListWebItemsInput & {
  /** What the reader typed. Only its words are used (`searchWords` in search.ts); none means no results. */
  query: string;
  /** `from:` creators (search.ts `authorList`): only their items, either of them. Words, a creator, or both. */
  from?: readonly string[];
  /** VIBE (search-intent.ts): an item matches with ANY of the words rather than all of them. */
  anyWord?: boolean;
  /** DATE oldest first (SPEC-web-sort.md): `published_at` then `id` ascending. Absent: newest first, as ever. */
  oldestFirst?: boolean;
};

/**
 * Reads only. Ingest (fetching from platforms) is server-side and never goes through this.
 *
 * Both lists are rows (`WebStreamItem`): copies of one work on several platforms come back as one row with
 * the others in `alsoOn` (dedupe.ts). Searching keeps the same order and the same cursors.
 */
export type WebRepository = {
  readonly source: WebDataSource;
  listItems(input: ListWebItemsInput): Promise<WebStreamPage>;
  /**
   * The whole plain stream in one read: the same rows `listItems` gives page after page (MEDIA's feed pool, R1130-64 A;
   * pool-read.ts). Refuses with `POOL_TOO_BIG` when there are more than `max` rows; then it is read page by page.
   */
  listPool(max: number): Promise<WebStreamItem[]>;
  searchItems(input: SearchWebItemsInput): Promise<WebStreamPage>;
  listSources(): Promise<WebSource[]>;
  /**
   * One item by `web_items.id`, for a forum thread filed under it (app/lib/web/bridges.ts). Null when it
   * is hidden or gone; throws when the read itself fails, which a thread must not take for "gone".
   */
  getItem(id: string): Promise<WebItem | null>;
  /**
   * Friends' servers' rows for these title ids (`media:tmdb-movie-123`), for a KINO row's WATCH list: only titles with a copy on
   * a listed server. Throws when the read itself fails.
   */
  mediaTitles(ids: readonly string[]): Promise<WebItem[]>;
  /** The titles friends' servers list (MOVIES and SHOWS, JELLYFIN): newest arrival first, at most `max`. */
  serverTitles(max: number): Promise<WebItem[]>;
  /** Claude's words for these items (`web_item_tags`), by item id. An item not tagged yet is simply absent. */
  itemWords(ids: readonly string[]): Promise<Map<string, string[]>>;
  /**
   * One item by its platform and the platform's own id, for a song's cover card in a room (SPEC-music-queues.md):
   * a WEB audio track names only those. Null when it is not in the stream (never saved, hidden or gone).
   */
  getItemByExternal(platform: WebPlatform, externalId: string): Promise<WebItem | null>;
};

export function getWebRepository(): WebRepository {
  return withoutShortsRepository(WEB_DATA_SOURCE === 'supabase' ? getSupabaseWebRepository() : getMockWebRepository());
}

/**
 * The stream as read, without YouTube Shorts (shorts-client.ts; Luke, 2026-11-14: "excluded from the results entirely"):
 * rows saved before Shorts were left out are dropped as they are read, so nothing in the database changes. A page may come
 * back shorter than asked; its cursor is the same.
 */
const cleaned = new WeakMap<WebRepository, WebRepository>();
function withoutShortsRepository(inner: WebRepository): WebRepository {
  const known = cleaned.get(inner);
  if (known) return known;
  const outer: WebRepository = {
    ...inner,
    listItems: async (input) => {
      const page = await inner.listItems(input);
      return { ...page, items: await withoutShorts(page.items) };
    },
    listPool: async (max) => withoutShorts(await inner.listPool(max)),
    searchItems: async (input) => {
      const page = await inner.searchItems(input);
      return { ...page, items: await withoutShorts(page.items) };
    },
    // `getItem` is left as it is: the music bar and a room's queue read a saved item back by it, and what is already playing
    // or queued is never taken away (Luke: "make sure the shorts thing doesnt affect any music on youtube at all").
  };
  cleaned.set(inner, outer);
  return outer;
}
