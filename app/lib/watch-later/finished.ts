import { isWatched, laterAddress } from './later';

/**
 * "Watched" for WATCH LATER (SPEC-bring-your-history.md, step 2: "finished, 9 tenths or its end, moves to DONE"). Pure, and a tiny
 * bus, so the players that know a video reached its end (a room's own screen: `WatchRoom.tsx`) can say so without importing the
 * list, and `WatchLaterDoneKeeper` hears it with the floating player's own clock.
 *
 * A player that cannot say it finished says nothing, and the line stays where it is: it has its DONE key by hand.
 */

/**
 * Whether a play has been watched to nine tenths, told clock tick by clock tick. A still-live video says its length is where it is
 * (the live edge), so for it nine tenths is true from the first word and means nothing: it counts only when the play was seen
 * BELOW nine tenths first, and its length has stood still since (a live stream's grows). Its end is the end event, which a live never sends.
 * One tracker per play.
 */
export function watchTracker(): (seconds: number, duration: number) => boolean {
  let first: number | null = null;
  let below = false;
  let live = false;
  return (seconds, duration) => {
    if (!Number.isFinite(duration) || duration <= 0) return false;
    if (first === null) first = duration;
    else if (Math.abs(duration - first) > 2) live = true;
    if (!isWatched(seconds, duration)) {
      below = true;
      return false;
    }
    return below && !live;
  };
}

const listeners = new Set<(address: string) => void>();

/** A video (by its link) was played to its end somewhere on the site: the list marks its line DONE if it has one. */
export function noteLinkFinished(link: string | null | undefined): void {
  const address = laterAddress(link ?? null);
  if (address === null) return;
  for (const listener of listeners) listener(address);
}

export function subscribeToFinished(listener: (address: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
