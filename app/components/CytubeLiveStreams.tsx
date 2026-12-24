'use client';

import { useEffect, useMemo, useState } from 'react';
import { keptAccountOf, recall, remember } from '../lib/kept/kept';
import { useCatalogue } from '../lib/media/catalogue';
import { useNow } from '../lib/ui/use-now';
import { listedRooms } from '../lib/watch/music-rooms';
import { withSeries } from '../lib/watch/rules';
import { getWatchRepository } from '../lib/watch/repository';
import type { LiveRoom, PrivateRoomLine, RoomOrigin, WatchLink, WatchQueueEntry } from '../lib/watch/types';
import { useLiveRooms } from '../lib/watch/use-music-room';
import { useAuth } from './AuthProvider';
import { useModeration } from './ModerationProvider';

/** One live room on the CYTUBE page's LIVE tab. */
/** `link`: what is on, when it is a link, so MEDIA's room rows can show its picture (WebLiveRooms.tsx). */
export type LiveStreamRow = { roomId: string; hostId: string; hostName: string; name: string | null; title: string; kind: RoomOrigin; link: WatchLink | null };

/**
 * The live rooms, for the LIVE tab (SPEC-cytube.md: "the same list as the QUEUES tab: one source, not a copy"):
 * `useLiveRooms` and `listedRooms`, exactly what QUEUES reads (SPEC-music-queues.md), so music rooms and video
 * streams alike, in its order. Null until the first answer; coming back, the list it showed last until the new one is in
 * (Luke, 2026-12-23).
 */
/**
 * The ROOM tab's private rooms this person isn't in (SPEC-privacy-phase-3.md): counts and no link, read every little while, since nothing tells
 * an outsider when they change.
 */
export function usePrivateRoomLines(): PrivateRoomLine[] {
  const account = keptAccountOf(useAuth().user?.id);
  const [lines, setLines] = useState<PrivateRoomLine[]>(() => recall<PrivateRoomLine[]>(account, 'private-rooms') ?? []);
  useEffect(() => {
    let alive = true;
    const read = () =>
      void getWatchRepository()
        .listPrivateRooms()
        .then((next) => {
          if (!alive) return;
          remember(account, 'private-rooms', next);
          setLines(next);
        })
        .catch(() => undefined);
    read();
    // Not from a hidden tab (PERF).
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') read();
    }, 20000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [account]);
  return lines;
}

export function useLiveStreams(): LiveStreamRow[] | null {
  const { rooms, error } = useLiveRooms();
  const catalogue = useCatalogue();
  const now = useNow(5000);
  const titles = useMemo(() => new Map(catalogue.items.map((item) => [item.id, item.title])), [catalogue.items]);
  const account = keptAccountOf(useAuth().user?.id);
  const { blocked } = useModeration();
  const rows = useMemo(() => (rooms === null ? null : liveRows(listedRooms(rooms, now), titles)), [rooms, now, titles]);
  // A read that failed answers with no rooms: that is not an answer to keep, or to put in the last one's place.
  const answered = rows !== null && !(error !== null && rows.length === 0);
  useEffect(() => {
    if (answered) remember(account, 'live-rooms', rows);
  }, [account, answered, rows]);
  if (answered) return rows;
  const last = recall<LiveStreamRow[]>(account, 'live-rooms');
  return last?.filter((row) => !blocked.has(row.hostId)) ?? rows;
}

function titleOf(entry: WatchQueueEntry | null, titles: Map<string, string>): string {
  if (entry === null) return '';
  return entry.link !== null ? withSeries(entry, entry.link.title) : (titles.get(entry.mediaItemId ?? '') ?? 'A FILE');
}

export function liveRows(rooms: readonly LiveRoom[], titles: Map<string, string>): LiveStreamRow[] {
  return rooms.map(({ room, current }) => ({
    roomId: room.id,
    hostId: room.hostId,
    hostName: room.originalHostLabel,
    name: room.name,
    title: titleOf(current, titles),
    kind: room.origin,
    link: current?.link ?? null,
  }));
}
