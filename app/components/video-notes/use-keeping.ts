'use client';

import { useEffect } from 'react';
import { keepPlace, keepPutOn } from '../../lib/video-notes/store';
import type { OnNow } from './use-on-now';

/** How far one is, is written down this often: a browser that is shut loses no more than this. */
const EVERY_MS = 5000;

/** Writes down what is put on and how far one gets in it. `account`: whose notebook is open. */
export function useKeeping(account: string | null, on: OnNow | null): void {
  useEffect(() => {
    if (account === null || on === null) return;
    // (One's own room comes back after a reload with what it had on, standing still: that is not putting it on.)
    let begun = !(on.inRoom && on.orders);
    if (begun) keepPutOn(on.entry);
    let now: { seconds: number; duration: number | null } | null = null;
    let kept = 0;
    let keptAt = Date.now();
    const keep = () => {
      if (now === null || Math.abs(now.seconds - kept) < 1) return;
      kept = now.seconds;
      keptAt = Date.now();
      keepPlace(on.key, now.seconds, now.duration);
    };
    const heard = () => {
      const clock = on.clock();
      // (A player says 0 before it has gone to where it was told to start: that is not where one is.)
      if (clock === null || clock.seconds < 1) return;
      if (!begun) {
        if (clock.paused) return;
        begun = true;
        keepPutOn(on.entry);
      }
      now = clock;
      if (clock.paused || Date.now() - keptAt > EVERY_MS) keep();
    };
    const quiet = on.listen(heard);
    window.addEventListener('pagehide', keep);
    return () => {
      quiet();
      window.removeEventListener('pagehide', keep);
      keep();
    };
  }, [account, on]);
}
