'use client';

/**
 * The page's side of keeping finished matches (push 4): each match the reader names finished is handed to `keepFinished`
 * once per account per visit, while the CARDBOT window is open (whichever tab shows). Returns each match's line by key,
 * for LIVE to show under it, and a count that moves when one is newly kept (HISTORY reloads on it).
 */
import { useEffect, useRef, useState } from 'react';
import type { CardbotRepository } from '../deck-shape';
import type { CardIndex } from '../hearthstone/card-facts';
import { loadCards } from '../hearthstone/cards';
import { readPlaying } from '../playing';
import { finishedKey, keepFinished, type KeepWord } from './keeper';
import type { FinishedMatch } from './reader';

export type Kept = { words: Record<string, KeepWord>; newlyKept: number };

export function useKeeper(finished: readonly FinishedMatch[], userId: string | null, ready: boolean, repo: CardbotRepository): Kept {
  const [kept, setKept] = useState<Kept>({ words: {}, newlyKept: 0 });
  const [index, setIndex] = useState<CardIndex | null | undefined>(undefined);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    if (finished.length === 0 || index !== undefined) return;
    // The card facts name a hero's class and check the picked deck; asked for only once a match has finished.
    let live = true;
    loadCards().then((got) => live && setIndex(got));
    return () => {
      live = false;
    };
  }, [finished.length, index]);

  useEffect(() => {
    // Wait for the sign-in and the card facts (null when they couldn't load: the keeper then keeps nothing yet, and says so).
    if (!ready || index === undefined) return;
    for (const f of finished) {
      const key = finishedKey(f);
      if (key === null) continue;
      const mark = `${userId ?? '-'}|${key}`;
      if (handled.current.has(mark)) continue;
      handled.current.add(mark);
      void keepFinished(f, { repo, userId, index, playing: readPlaying() }).then((word) => {
        if (!word) return;
        setKept((was) => ({ words: { ...was.words, [word.key]: word }, newlyKept: was.newlyKept + (word.state === 'saved' ? 1 : 0) }));
      });
    }
  }, [finished, userId, ready, index, repo]);

  return kept;
}
