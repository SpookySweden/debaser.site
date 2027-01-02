'use client';

import { useEffect, useState } from 'react';
import type { OnNow } from './use-on-now';

/** So much has to go by on its clock before a video has begun. */
const MOVED_SECONDS = 0.2;
/** A player that never says its time is taken to have begun after this. */
const SILENT_MS = 20_000;

/**
 * Whether what is on has begun. Until then the keys stay away from the player: what stands under it may be the one line that says
 * how to start it.
 */
export function useBegun(on: OnNow | null): boolean {
  const [begun, setBegun] = useState<string | null>(null);
  useEffect(() => {
    if (on === null) return;
    const { mark } = on;
    if (!on.tells) {
      const wait = window.setTimeout(() => setBegun(mark), SILENT_MS);
      return () => window.clearTimeout(wait);
    }
    let first: number | null = null;
    const heard = () => {
      const clock = on.clock();
      if (clock === null) return;
      // (One's own room comes back after a reload in the middle of something, standing still: that has begun, and no line is there.)
      if (on.inRoom && clock.seconds >= 1) setBegun(mark);
      if (clock.paused) return;
      first ??= clock.seconds;
      if (clock.seconds > first + MOVED_SECONDS) setBegun(mark);
    };
    const look = window.setTimeout(heard, 0);
    const quiet = on.listen(heard);
    return () => {
      window.clearTimeout(look);
      quiet();
    };
  }, [on]);
  return on !== null && begun === on.mark;
}
