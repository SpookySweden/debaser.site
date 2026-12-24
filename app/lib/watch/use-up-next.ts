'use client';

import { useEffect, useEffectEvent, useSyncExternalStore } from 'react';
import { upcoming } from './rules';
import { autoPlayed, stopAutoplay } from './up-next-auto';
import { gatherUpNext, learnEnding, type GatherInput, type Gathered } from './up-next-gather';
import { endingStore } from './up-next-kept';
import { endedEntry, type Candidate } from './up-next-pick';
import type { WatchQueueEntry, WatchRoomRead } from './types';

/**
 * UP NEXT's cards for this browser (SPEC-up-next.md step 3). They are worked out when the queue ends, once, and kept
 * for that ending: nothing reshuffles them, and a room window opened again shows the same three, unless what may be
 * learned from changes (`up-next-kept.ts`). In a live room every browser works out its own; why a card is there never
 * leaves it. Nothing here is stored or sent.
 */

const kept = endingStore();

/** A moment between two rows can read as an ending: the looking starts only once it has stayed one this long. */
const SETTLE_MS = 700;

/**
 * A looking that could not be read is made again, further apart, each waiting longer on what it asks: all inside the two
 * minutes in which AUTOPLAY may still start (up-next-auto.ts).
 */
const TRIES: readonly { after: number; wait: number }[] = [
  { after: 0, wait: 7_000 },
  { after: 3_000, wait: 12_000 },
  { after: 8_000, wait: 16_000 },
  { after: 15_000, wait: 20_000 },
];
/** This long before its end, what comes after is looked for, so the cards are there as it ends. */
const AHEAD_SECONDS = 20;
/** What a thing is, is asked once it has run this long. */
const LEARN_SECONDS = 3;

/** Starts looking for an ending's cards, if nobody is and it is not already had. */
function look(key: string, input: GatherInput): void {
  const done = kept.start(key);
  if (done === null) return;
  void (async () => {
    let found: Gathered = { cards: [], unread: true };
    for (const turn of TRIES) {
      if (turn.after > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, turn.after));
        // Closed meanwhile, or to be looked for afresh: this looking is over.
        const now = kept.get(key);
        if (now === null || now.closed || now.look === 0) break;
      }
      found = await gatherUpNext(input, turn.wait).catch(() => ({ cards: [], unread: true }));
      if (!found.unread) break;
    }
    done(found.cards, found.unread);
  })();
}

const keyOf = (roomId: string, entry: WatchQueueEntry, userId: string | null) => `${roomId}:${entry.id}:${entry.playIndex ?? ''}:${userId ?? ''}`;

/**
 * What is on, while it plays: what it is is asked once it has run a few seconds, and within its last 20 s, with nothing
 * waiting behind it, what comes after is looked for. The cards are still drawn only at its end.
 */
export function useUpNextAhead(input: Omit<GatherInput, 'ended'> & { on: WatchQueueEntry | null; seconds: number; duration: number; allowed: boolean; ready: boolean }): void {
  const { read, userId, on, seconds, duration, allowed, ready } = input;
  const id = on?.id ?? null;
  const running = ready && allowed && on !== null && seconds >= LEARN_SECONDS;
  const near = running && Number.isFinite(duration) && duration > 0 && duration - seconds <= AHEAD_SECONDS && upcoming(read.queue).length === 0;
  const gatherInput = (ended: WatchQueueEntry): GatherInput => ({ read, ended, userId, itemsById: input.itemsById, shelf: input.shelf });
  const learn = useEffectEvent(() => {
    if (on === null) return;
    // It runs, so it was no pick that would not play.
    autoPlayed(on);
    void learnEnding(gatherInput(on)).catch(() => undefined);
  });
  const ahead = useEffectEvent(() => {
    if (on !== null) look(keyOf(read.room.id, on, userId), gatherInput(on));
  });
  useEffect(() => {
    if (running) learn();
  }, [running, id]);
  useEffect(() => {
    if (near) ahead();
  }, [near, id]);
}

/** `ending` names this ending wherever its cards are drawn; `endedId` is the entry that ran out; `rates`, whether this
 * viewer has thumbs (a guest has none). `empty`: there are no cards and why, for the one line in their place; `again`
 * looks once more. A book's cards (use-up-next-books.ts) say neither. */
export type UpNextState = { looking: boolean; cards: Candidate[]; close: () => void; ending: string; endedId: string; rates: boolean; empty?: 'none' | 'unread' | null; again?: () => void };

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
  const key = ended === null ? null : keyOf(read.room.id, ended, userId);
  const found = useSyncExternalStore(
    kept.subscribe,
    () => (key === null ? null : kept.get(key)),
    () => null,
  );
  /** To be looked for: not yet, or again because what may be learned from changed. */
  const wanted = found === null || (!found.closed && found.look === 0);

  const lookNow = useEffectEvent((of: string) => {
    if (ended !== null) look(of, { read, ended, userId, itemsById: input.itemsById, shelf: input.shelf });
  });

  // A set that could not be read is not an answer: drawn afresh (or an ending that was looked for ahead), it is looked for again.
  useEffect(() => {
    if (key !== null && kept.get(key)?.unread === true) kept.again(key);
  }, [key]);

  useEffect(() => {
    if (key === null || !ready || !wanted) return;
    const timer = window.setTimeout(() => lookNow(key), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [key, ready, wanted]);

  if (key === null || ended === null) return null;
  const closed = found?.closed ?? false;
  return {
    looking: !closed && found !== null && found.cards === null,
    cards: closed ? [] : (found?.cards ?? []),
    close: () => {
      stopAutoplay(key);
      kept.close(key);
    },
    ending: key,
    endedId: ended.id,
    rates: userId !== null,
    empty: !closed && found !== null && found.cards !== null && found.cards.length === 0 ? (found.unread === true ? 'unread' : 'none') : null,
    again: () => {
      // A press is a press: asked for by hand, the picks do not then start by themselves.
      stopAutoplay(key);
      kept.again(key);
    },
  };
}
