'use client';

import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';
import { stopAutoplay } from './up-next-auto';
import { gatherUpNext, type GatherInput } from './up-next-gather';
import { endedEntry, type Candidate } from './up-next-pick';
import type { WatchQueueEntry, WatchRoomRead } from './types';

/**
 * UP NEXT's cards for this browser (SPEC-up-next.md step 3). They are worked out when the queue ends, once, and kept
 * for that ending: nothing reshuffles them, and a room window opened again shows the same three. In a live room every
 * browser works out its own; why a card is there never leaves it. Nothing here is stored or sent.
 */

/** `cards` null while they are being looked for. */
type Kept = { cards: Candidate[] | null; closed: boolean };

const kept = new Map<string, Kept>();
const listeners = new Set<() => void>();

function keep(key: string, value: Kept): void {
  kept.set(key, value);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** A moment between two rows can read as an ending: the looking starts only once it has stayed one this long. */
const SETTLE_MS = 700;

/** `ending` names this ending wherever its cards are drawn; `endedId` is the entry that ran out; `rates`, whether this
 * viewer has thumbs (a guest has none). */
export type UpNextState = { looking: boolean; cards: Candidate[]; close: () => void; ending: string; endedId: string; rates: boolean };

/**
 * Null when the queue has not ended. At an ending it is always there, with nothing to draw before the looking starts,
 * after a close, or when nothing fitted: the screen keeps the cards' place, so its keys do not move under a pointer.
 *
 * `allowed`: no PLAY FOR YOU, loop or following (`cardsAllowed`). `ready`: the site's own files have been read.
 * `ran`: the ending the player bar names (`barEnded`), in place of the room's own; the same ending has the same cards.
 */
export function useUpNext(input: Omit<GatherInput, 'ended' | 'read'> & { read: WatchRoomRead; allowed: boolean; ready: boolean; ran?: WatchQueueEntry | null }): UpNextState | null {
  const { read, userId, allowed, ready, ran } = input;
  const ended = !allowed ? null : ran === undefined ? endedEntry(read) : ran;
  const key = ended === null ? null : `${read.room.id}:${ended.id}:${ended.playIndex ?? ''}:${userId ?? ''}`;
  const found = useSyncExternalStore(
    subscribe,
    () => (key === null ? null : (kept.get(key) ?? null)),
    () => null,
  );

  const look = useEffectEvent((of: string) => {
    if (ended === null || kept.has(of)) return;
    keep(of, { cards: null, closed: false });
    const done = (cards: Candidate[]) => keep(of, { cards, closed: kept.get(of)?.closed ?? false });
    void gatherUpNext({ read, ended, userId, itemsById: input.itemsById, shelf: input.shelf }).then(done, () => done([]));
  });

  useEffect(() => {
    if (key === null || !ready) return;
    const timer = window.setTimeout(() => look(key), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [key, ready]);

  if (key === null || ended === null) return null;
  const closed = found?.closed ?? false;
  return {
    looking: !closed && found !== null && found.cards === null,
    cards: closed ? [] : (found?.cards ?? []),
    close: () => {
      stopAutoplay(key);
      keep(key, { cards: found?.cards ?? null, closed: true });
    },
    ending: key,
    endedId: ended.id,
    rates: userId !== null,
  };
}
