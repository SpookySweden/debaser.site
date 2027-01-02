'use client';

import { useEffect } from 'react';
import { floatingClock, floatingState, subscribeToFloating, subscribeToFloatingClock } from '../../lib/ui/floating-player';
import { videoKey, worthKeeping } from '../../lib/video-notes/book';
import { keepPlace, keepPutOn } from '../../lib/video-notes/store';

/** How far one is, is written down this often: a browser that is shut loses no more than this. */
const EVERY_MS = 5000;

/** Writes down what the site's one player plays and how far one gets in it. `account`: whose notebook is open. */
export function useKeeping(account: string | null): void {
  useEffect(() => {
    if (account === null) return;
    let play = 0;
    let now: { key: string; seconds: number; duration: number | null } | null = null;
    let kept = 0;
    let keptAt = 0;
    const keep = () => {
      if (now === null || Math.abs(now.seconds - kept) < 1) return;
      kept = now.seconds;
      keptAt = Date.now();
      keepPlace(now.key, now.seconds, now.duration);
    };
    const heard = () => {
      const { entry } = floatingState();
      if (entry?.play !== play) {
        keep();
        now = null;
        kept = 0;
        keptAt = Date.now();
        play = entry?.play ?? 0;
        if (worthKeeping(entry)) keepPutOn(entry);
      }
      const clock = floatingClock();
      // (A player says 0 before it has gone to where it was told to start: that is not where one is.)
      if (!worthKeeping(entry) || clock === null || clock.seconds < 1) return;
      now = { key: videoKey(entry), seconds: clock.seconds, duration: Number.isFinite(clock.duration) ? clock.duration : null };
      if (clock.paused || Date.now() - keptAt > EVERY_MS) keep();
    };
    heard();
    const quiet = [subscribeToFloating(heard), subscribeToFloatingClock(heard)];
    window.addEventListener('pagehide', keep);
    return () => {
      for (const each of quiet) each();
      window.removeEventListener('pagehide', keep);
      keep();
    };
  }, [account]);
}
