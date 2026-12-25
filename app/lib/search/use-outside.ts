'use client';

/**
 * One outside search for SEARCH's window: MEDIA's own route, asked once per search, then a page at a time when MORE is
 * pressed. With no `provider`, every platform MEDIA searches by itself; `kino` is films and shows, which that leaves out.
 * `typing` asks for words still being typed; the same words searched with Enter are asked again in full.
 */
import { useCallback, useEffect, useState } from 'react';
import type { WebStreamItem } from '../web/dedupe';
import { searchEverywhere, type EverywherePage } from '../web/everywhere-client';
import type { SourceFacts } from '../web/source-facts';
import { matchesWords, searchWords } from './site-search';

type Held = { for: string; items: WebStreamItem[]; facts: Record<string, SourceFacts>; cursor: string | null; failed: boolean };

/** Every ask of SEARCH's says it wants the sources' facts (`details=1`). */
const ASK = { details: true } as const;
const search = (query: string, cursor: string | null, provider?: 'kino', typing = false) => searchEverywhere(query, cursor, provider, null, 'all', { ...ASK, typing });

/**
 * MEDIA's search mixes live streams in; here one is listed only when the words are in its title or game (SPEC-live-streams.md,
 * Decisions; a Twitch row's `description` is its game). A pasted link asked for that one thing, so it stays.
 */
function listed(page: EverywherePage, query: string): WebStreamItem[] {
  if (page.link !== null) return page.items;
  const typed = searchWords(query);
  return page.items.filter((item) => item.live !== true || matchesWords(typed, item.title, item.description));
}

export type Outside = {
  items: WebStreamItem[];
  /** What their sources also said, by item id. */
  facts: Readonly<Record<string, SourceFacts>>;
  asking: boolean;
  failed: boolean;
  /** The platforms have another page. */
  more: boolean;
  askMore: () => void;
  askingMore: boolean;
};

/** An empty `query` asks nothing. */
export function useOutside(query: string, provider?: 'kino', typing = false): Outside {
  const [held, setHeld] = useState<Held | null>(null);
  const [busyFor, setBusyFor] = useState<string | null>(null);
  useEffect(() => {
    if (query === '') return;
    let live = true;
    search(query, null, provider, typing)
      .then((page) => {
        // One source alone that could not answer says so; among many, the others' answers stand.
        const failed = provider !== undefined && page.items.length === 0 && page.problems.length > 0;
        if (live) setHeld({ for: query, items: listed(page, query), facts: page.facts ?? {}, cursor: page.nextCursor, failed });
      })
      // What the same words already brought while they were typed stays if the full ask fails.
      .catch(() => live && setHeld((was) => (was?.for === query && was.items.length > 0 ? was : { for: query, items: [], facts: {}, cursor: null, failed: true })));
    return () => {
      live = false;
    };
  }, [query, provider, typing]);

  const now = held !== null && held.for === query ? held : null;
  const cursor = now?.cursor ?? null;
  const askingMore = busyFor === query && query !== '';
  const askMore = useCallback(() => {
    if (cursor === null || askingMore) return;
    setBusyFor(query);
    search(query, cursor, provider)
      .then((page) =>
        setHeld((was) => {
          if (was === null || was.for !== query) return was;
          const seen = new Set(was.items.map((item) => item.id));
          return { ...was, items: [...was.items, ...listed(page, query).filter((item) => !seen.has(item.id))], facts: { ...was.facts, ...page.facts }, cursor: page.nextCursor };
        }),
      )
      // What is shown stays, and the key can be pressed again.
      .catch(() => undefined)
      .finally(() => setBusyFor(null));
  }, [query, cursor, provider, askingMore]);

  return { items: now?.items ?? [], facts: now?.facts ?? {}, asking: query !== '' && now === null, failed: now?.failed ?? false, more: cursor !== null, askMore, askingMore };
}
