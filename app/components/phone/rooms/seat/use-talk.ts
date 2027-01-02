'use client';

import { useMemo, type RefObject } from 'react';
import type { Playable } from '../../../../lib/watch/playable';
import type { WatchMessage, WatchQueueEntry } from '../../../../lib/watch/types';
import { useModeration } from '../../../ModerationProvider';
import { newestFirst, spoken, spokenAgain, type Spoken } from './spoken';
import { useAgain } from './use-again';

/**
 * What stands in the talk, the newest first: what was said in this room, and the comments of other evenings that have come again. Made
 * again only when something is said, not each time the clock moves. `entry`: what is on, for who may hear of other evenings.
 */
export function useTalk(messages: WatchMessage[], entry: WatchQueueEntry | undefined, me: string | null, videoRef: RefObject<Playable | null>): Spoken[] {
  const { shows } = useModeration();
  const again = useAgain(entry, messages, videoRef);
  const play = entry?.id ?? null;
  return useMemo(() => {
    const now = new Date();
    const said = messages.filter((message) => shows('room_line', message.id, message.authorId, message.hidden)).map((message) => spoken(message, me, now));
    const come = play === null ? [] : again.flatMap(({ line, since }) => spokenAgain(line, me, since, play, now) ?? []);
    return newestFirst([...said, ...come]);
  }, [messages, again, shows, me, play]);
}

/** The name of every play, by its id, kept while the names are the same. */
export function useNames(rows: readonly { id: string; name: string }[]): ReadonlyMap<string, string> {
  const all = JSON.stringify(rows.map((row) => [row.id, row.name]));
  return useMemo(() => new Map(JSON.parse(all) as [string, string][]), [all]);
}
