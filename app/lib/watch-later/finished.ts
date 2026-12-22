import { laterAddress } from './later';

/**
 * "Watched" for WATCH LATER (SPEC-bring-your-history.md, step 2: "finished, 9 tenths or its end, moves to DONE"). Pure, and a tiny
 * bus, so the players that know a video reached its end (a room's own screen: `WatchRoom.tsx`) can say so without importing the
 * list, and `WatchLaterDoneKeeper` hears it with the floating player's own clock.
 *
 * A player that cannot say it finished says nothing, and the line stays where it is: it has its DONE key by hand.
 */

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
