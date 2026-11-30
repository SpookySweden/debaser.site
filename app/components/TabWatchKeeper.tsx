'use client';

import { useEffect } from 'react';
import { takeTabWatches } from '../lib/watch/tab-watches';
import { useAuth } from './AuthProvider';

/**
 * MEDIA IN ORDINARY TABS (SPEC-up-next.md step 8). Draws nothing. While someone is signed in, it takes what the DEBASER extension
 * noted in this browser (only ever while its own switch is on) onto their account: as the page opens, as it comes back into view,
 * and every ten minutes. Without the extension, or with its switch off, it gets nothing and keeps nothing.
 */
const EVERY_MS = 10 * 60_000;

export default function TabWatchKeeper() {
  const { user } = useAuth();
  const id = user?.id ?? null;

  useEffect(() => {
    if (id === null) return;
    const take = () => {
      if (document.visibilityState === 'visible') void takeTabWatches();
    };
    take();
    const timer = window.setInterval(take, EVERY_MS);
    document.addEventListener('visibilitychange', take);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', take);
    };
  }, [id]);

  return null;
}
