import { nextIndex, previousIndex } from '../audio/format';
import { screenIsBlank } from './blank-screen';
import { playedSinceCleared } from './music-rooms';
import { upcoming } from './rules';
import type { WatchQueueEntry, WatchRoomRead } from './types';

/**
 * UP NEXT on the player bar (SPEC-up-next.md step 4): when the bar's queue runs out it stops, and shows the same three
 * cards a stream room does, above itself. It used to walk on down the shelf.
 *
 * The first part is pure: what the bar does when a song ends with nothing queued, and which of your room's plays that
 * ending was. The second is one note kept in this page's memory ("the bar has just run out on this song"), so the cards
 * show for an ending that happened while you were here, and not again after a reload. Nothing is stored or sent.
 */

/**
 * What the bar does when what it plays ends on its own and nothing is queued. Repeat, following and your other device
 * are decided before this is asked (MusicPlayerProvider.tsx): none of them gets here.
 *
 * - `walk`: on to that place on the shelf. A list pressed as one (a web audiobook's chapters, a TAG list) plays through
 *   to its own end; and with PLAY FOR YOU on, the shelf carries on as it always did.
 * - `stop`: the queue has ended.
 */
export type BarEnd = { do: 'walk'; to: number } | { do: 'stop' };

export function barEnd(state: {
  /** The shelf's files, by address, in order. */
  shelf: readonly string[];
  /** The place on the shelf of what ended. */
  at: number;
  /** The files of the list last pressed as one, in its order; empty when what was last pressed was one thing. */
  list: readonly string[];
  /** PLAY FOR YOU is running. */
  radio: boolean;
}): BarEnd {
  const ended = state.shelf[state.at];
  const inList = ended === undefined ? -1 : state.list.indexOf(ended);
  if (inList >= 0 && inList + 1 < state.list.length) {
    const to = state.shelf.indexOf(state.list[inList + 1]);
    if (to >= 0) return { do: 'walk', to };
  }
  if (state.radio && state.shelf.length > 1) return { do: 'walk', to: (state.at + 1) % state.shelf.length };
  return { do: 'stop' };
}

/**
 * The place on the shelf beside the one that is on, for NEXT (1) and back (-1). `held`: the list that was put on to be kept to
 * (MEDIA on the phone), in its order; null for anything else, and then, as ever, the shelf's own next, round and round. In a list kept
 * to it is the list's own, the very one its end goes on to (`barEnd`), and at either end of it the place one is at. Pure.
 */
export function besideOnShelf(shelf: readonly string[], at: number, held: readonly string[] | null, way: 1 | -1): number {
  const here = held === null || shelf[at] === undefined ? -1 : held.indexOf(shelf[at]);
  if (held === null || here < 0) return way === 1 ? nextIndex(at, shelf.length) : previousIndex(at, shelf.length);
  const to = held[here + way] === undefined ? -1 : shelf.indexOf(held[here + way]);
  return to < 0 ? at : to;
}

/**
 * Your room's entry for the song the bar ran out on: the last thing played here, with nothing waiting. Null when
 * something waits, something else has been on since, or the room never had that song (a profile's own song).
 *
 * Your room keeps the ended song as "on" (paused) while its window is not drawn, and goes black while it is: either is
 * the same ending, and gives the same entry.
 */
export function barEnded(read: Pick<WatchRoomRead, 'room' | 'queue'>, src: string): WatchQueueEntry | null {
  if (read.room.endedAt !== null || upcoming(read.queue).length > 0) return null;
  const played = playedSinceCleared(read);
  const last = played[played.length - 1];
  if (last === undefined || last.link?.url !== src) return null;
  if (!screenIsBlank(read.room, read.queue) && read.room.currentEntryId !== last.id) return null;
  return last;
}

/* --- the note ------------------------------------------------------------------------------------------------- */

let ranOut: string | null = null;
let ranOutAt: number | null = null;
const listeners = new Set<() => void>();

/** The address of the song the bar has just run out on, or null. */
export const barRanOut = (): string | null => ranOut;

/** When it ran out, for AUTOPLAY (up-next-auto.ts): null with `barRanOut`. */
export const barRanOutAt = (): number | null => ranOutAt;

export function subscribeToBarRanOut(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The bar says its queue has ended (`src`), or that something plays or waits again (null). */
export function noteBarRanOut(src: string | null): void {
  if (src === ranOut) return;
  ranOut = src;
  ranOutAt = src === null ? null : Date.now();
  for (const listener of listeners) listener();
}
