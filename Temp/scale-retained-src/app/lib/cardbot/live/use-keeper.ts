'use client';

/**
 * The page's side of keeping finished matches (push 4): each match the reader names finished goes to a `MatchKeeper`
 * (one for each account signed in here), while the CARDBOT window is open (whichever tab shows). Returns each match's
 * line by key, for LIVE to show under it, and a count that moves when one is newly kept (HISTORY reloads on it).
 */
import { useEffect, useRef, useState } from 'react';
import type { CardbotRepository } from '../deck-shape';
import { loadCards } from '../hearthstone/cards';
import { readPlaying } from '../playing';
import { MatchKeeper, type KeepWord } from './keeper';
import type { FinishedMatch } from './reader';

export type Kept = { words: Record<string, KeepWord>; newlyKept: number };

export function useKeeper(finished: readonly FinishedMatch[], userId: string | null, ready: boolean, repo: CardbotRepository): Kept {
  const [kept, setKept] = useState<Kept>({ words: {}, newlyKept: 0 });
  const keeper = useRef<MatchKeeper | null>(null);

  useEffect(() => {
    // Wait for the sign-in to be known.
    if (!ready) return;
    const mine = new MatchKeeper({
      repo,
      userId,
      cards: loadCards,
      playing: readPlaying,
      say: (word) => setKept((was) => ({ words: { ...was.words, [word.key]: word }, newlyKept: was.newlyKept + (word.state === 'saved' ? 1 : 0) })),
      later: (run, ms) => window.setTimeout(run, ms),
      cancel: (timer) => window.clearTimeout(timer as number),
    });
    keeper.current = mine;
    return () => {
      mine.stop();
      keeper.current = null;
    };
  }, [userId, ready, repo]);

  useEffect(() => {
    keeper.current?.keep(finished);
  }, [finished, userId, ready, repo]);

  return kept;
}
