import { upcoming, withSeries } from './rules';
import type { WatchQueueEntry } from './types';

/**
 * What the bar and the room say about what waits (R1206-11; Luke's list, 2026-12-19). Pure.
 *
 * NOTHING QUEUED is said only when nothing waits. Both used to decide it from something else: the bar from its own track
 * (none is on it until a press since 2026-12-05, whatever the queue holds), the room from the next thing's title (a file
 * from FILES has none here until the catalogue is read).
 */
export const NOTHING_QUEUED = 'NOTHING QUEUED';

/** How many things wait, in words. */
export function queuedWords(waiting: number): string {
  return waiting === 0 ? NOTHING_QUEUED : `${waiting} QUEUED`;
}

/** The next thing's name, an episode with its series; null only when nothing waits. `fileTitle`: a FILES file's title by its id. */
export function nextUpTitle(queue: readonly WatchQueueEntry[], fileTitle: (id: string) => string | undefined): string | null {
  const next = upcoming([...queue])[0];
  if (next === undefined) return null;
  const title = next.link !== null ? next.link.title : next.mediaItemId === null ? undefined : fileTitle(next.mediaItemId);
  return withSeries(next, title === undefined || title.trim().length === 0 ? 'A FILE FROM FILES' : title);
}
