'use client';

import { subscribeBroughtChanges } from '../history/visits/suggest';
import type { Candidate } from './up-next-pick';

/**
 * UP NEXT's cards, kept by the ending they were worked out for (`use-up-next.ts`, and the reader's `use-up-next-books.ts`):
 * once found, nothing reshuffles them, except a change to what may be learned from (LEARN FROM BROUGHT-IN HISTORY, PAUSE, a
 * site rule, [ X ]; `history/visits/suggest.ts`). Then every set still open is to be worked out again, so nothing learned
 * before stays in it. A closed set stays closed. Only the cards go: nothing playing or queued is touched.
 */

/**
 * `cards` null while they are being looked for. `look`: which looking they belong to; 0 when they are to be looked for again.
 * `unread`: none, because something could not be read: never a final answer (it is looked for again when the cards'
 * place is next drawn, and by [ LOOK AGAIN ]).
 */
export type Kept = { cards: Candidate[] | null; closed: boolean; look: number; unread?: true };

export function endingStore() {
  const kept = new Map<string, Kept>();
  const listeners = new Set<() => void>();
  let listening = false;
  let looks = 0;

  const tell = () => {
    for (const listener of listeners) listener();
  };
  const set = (key: string, value: Kept) => {
    kept.set(key, value);
    tell();
  };
  const relearn = () => {
    for (const [key, held] of kept) if (!held.closed) kept.set(key, { cards: null, closed: false, look: 0 });
    tell();
  };

  return {
    get: (key: string): Kept | null => kept.get(key) ?? null,

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      // Once for this tab and for good: a set kept while nothing was drawing it must not come back as it was.
      if (!listening) {
        listening = true;
        subscribeBroughtChanges(relearn);
      }
      return () => {
        listeners.delete(listener);
      };
    },

    /** Starts looking for an ending's cards: answers where to put them, or null when they are held, looked for or closed. */
    start(key: string): ((cards: Candidate[], unread?: boolean) => void) | null {
      const held = kept.get(key);
      if (held !== undefined && (held.closed || held.look !== 0)) return null;
      const look = ++looks;
      set(key, { cards: null, closed: false, look });
      // A looking that a change has overtaken gives its answer to nobody.
      return (cards, unread) => {
        const now = kept.get(key);
        if (now?.look === look) set(key, { ...now, cards, ...(unread === true ? { unread: true as const } : {}) });
      };
    },

    /** Look for this ending's cards once more (a closed set stays closed). */
    again(key: string): void {
      const held = kept.get(key);
      if (held !== undefined && !held.closed) set(key, { cards: null, closed: false, look: 0 });
    },

    close(key: string): void {
      const held = kept.get(key);
      set(key, { cards: held?.cards ?? null, closed: true, look: held?.look ?? 0 });
    },
  };
}
