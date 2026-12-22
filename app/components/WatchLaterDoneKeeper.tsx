'use client';

import { useEffect } from 'react';
import { floatingClock, floatingState, onFloatingEnded, subscribeToFloatingClock } from '../lib/ui/floating-player';
import { subscribeToFinished, watchTracker } from '../lib/watch-later/finished';
import { laterAddress } from '../lib/watch-later/later';
import { markDone } from '../lib/watch-later/store';
import { useAuth } from './AuthProvider';

/**
 * WATCH LATER's DONE (SPEC-bring-your-history.md, step 2). Draws nothing. A video of the list that is watched to nine tenths, or to its
 * end, moves to the list's DONE part, kept 30 days (the database's nightly job takes it out then).
 *
 * What it hears: the floating player's own clock (YouTube and Vimeo say how long they are and where they are; our own files do),
 * its end, and a room's screen reaching its end (`finished.ts`). A player that says neither leaves the line where it is, with its
 * DONE key. It never reads the list: a video that is not on it matches nothing, so one write is all a finish costs.
 */
export default function WatchLaterDoneKeeper() {
  const { user, status } = useAuth();
  const me = user !== null && status === 'signed-in' && user.email !== '' ? user.id : null;

  useEffect(() => {
    if (me === null) return;
    // One finish per play (the clock speaks four times a second).
    const told = new Set<number>();
    // One tracker per play: a video that is still live has its length at its place, so it is not watched at nine tenths (`watchTracker`).
    const trackers = new Map<number, ReturnType<typeof watchTracker>>();
    const addressOfScreen = () => {
      const link = floatingState().entry?.room?.link;
      return link === undefined ? null : laterAddress(link.url);
    };
    const offClock = subscribeToFloatingClock(() => {
      const clock = floatingClock();
      if (clock === null || told.has(clock.play)) return;
      const tracker = trackers.get(clock.play) ?? watchTracker();
      trackers.set(clock.play, tracker);
      if (!tracker(clock.seconds, clock.duration)) return;
      const address = addressOfScreen();
      if (address === null) return;
      told.add(clock.play);
      void markDone(me, address);
    });
    const offEnded = onFloatingEnded(() => {
      const address = addressOfScreen();
      if (address !== null) void markDone(me, address);
    });
    const offRoom = subscribeToFinished((address) => void markDone(me, address));
    return () => {
      offClock();
      offEnded();
      offRoom();
    };
  }, [me]);

  return null;
}
