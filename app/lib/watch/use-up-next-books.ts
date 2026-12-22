'use client';

import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';
import { searchEverywhere } from '../web/everywhere-client';
import type { WebItem } from '../web/types';
import { stopAutoplay } from './up-next-auto';
import { bookCandidates, bookQueries, workOf, type EndedBook } from './up-next-books';
import { endingStore } from './up-next-kept';
import { readLearned } from './up-next-learned';
import { pickCards, playedKeys, type Candidate } from './up-next-pick';
import { formatTaste, leanOf, NOTHING_LEARNED } from './up-next-taste';
import { readThumbs } from './up-next-thumbs';
import type { UpNextState } from './use-up-next';

/**
 * UP NEXT's three books in the reader (SPEC-up-next.md step 5), the reader's own half of `use-up-next.ts`: worked out
 * once when a book is finished, kept for that ending, never reshuffled unless what may be learned from changes
 * (`up-next-kept.ts`). Each reader's are their own, made in their own
 * browser from what they read, play and thumbed. A visitor gets three from the finished book alone, with no thumbs.
 * Nothing here is stored or sent beyond the same searches BOOKS makes.
 */

/** The finished book, and when the reader was there for it (the moment the last page was reached). */
export type FinishedBook = EndedBook & { at: number };

const kept = endingStore();

const settled = async <Value>(read: () => Promise<Value>, otherwise: Value): Promise<Value> => {
  try {
    return await read();
  } catch {
    return otherwise;
  }
};

/** The most books asked about by one search: the pick wants three at most. */
const PER_SEARCH = 12;

async function gatherBooks(ended: EndedBook, userId: string | null): Promise<Candidate[]> {
  const [thumbs, learned] = await Promise.all([
    userId === null ? Promise.resolve([]) : settled(readThumbs, []),
    userId === null ? Promise.resolve(NOTHING_LEARNED) : settled(() => readLearned(userId), NOTHING_LEARNED),
  ]);
  const taste = formatTaste(learned.lessons, 'book');
  const tasteWords = Object.entries(taste.words)
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word)
    .slice(0, 6);
  const asked = bookQueries(ended, tasteWords);
  const found = (
    await Promise.all(
      asked.map(({ job, query }) =>
        searchEverywhere(query, null, 'books')
          .then((page) => page.items.slice(0, PER_SEARCH).map((item) => ({ job, item: item as WebItem })))
          .catch(() => [] as { job: (typeof asked)[number]['job']; item: WebItem }[]),
      ),
    )
  ).flat();
  // A copy of a book read, or of the one just finished, counts against every copy of that book.
  const played = new Set([ended.ref, workOf(ended.ref), ...learned.seen, ...[...learned.seen].map(workOf)]);
  const follows = learned.follows.get(playedKeys(ended.ref).own);
  const clues = { ref: ended.ref, title: ended.title, inReader: true, maker: ended.author };
  return pickCards(clues, bookCandidates(ended, found), {
    played,
    barred: new Set(),
    recentMakers: [ended.author],
    thumbs,
    taste: leanOf(taste),
    follows,
  });
}

/**
 * Null while no book has been finished. Then the cards looked for, shown, or (nothing fitted, or closed) none. The key
 * names the ending: `ending` is the same wherever it is drawn, and AUTOPLAY's stop is kept by it.
 */
export function useUpNextBooks(finished: FinishedBook | null, userId: string | null): UpNextState | null {
  const key = finished === null ? null : `reader:${finished.ref}:${finished.at}:${userId ?? ''}`;
  const found = useSyncExternalStore(
    kept.subscribe,
    () => (key === null ? null : kept.get(key)),
    () => null,
  );
  /** To be looked for: not yet, or again because what may be learned from changed. */
  const wanted = found === null || (!found.closed && found.look === 0);

  const look = useEffectEvent((of: string) => {
    const done = finished === null ? null : kept.start(of);
    if (finished === null || done === null) return;
    void gatherBooks(finished, userId).then(done, () => done([]));
  });

  useEffect(() => {
    if (key !== null && wanted) look(key);
  }, [key, wanted]);

  if (key === null || finished === null) return null;
  const closed = found?.closed ?? false;
  return {
    looking: !closed && (found === null || found.cards === null),
    cards: closed ? [] : (found?.cards ?? []),
    close: () => {
      stopAutoplay(key);
      kept.close(key);
    },
    ending: key,
    endedId: finished.ref,
    rates: userId !== null,
  };
}
