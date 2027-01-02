'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { roomScreenSound, subscribeToRoomScreenSound } from '../../lib/audio/room-screen-sound';
import { floatingClock, floatingState, orderFloating, subscribeToFloating, subscribeToFloatingClock, takesOrders, type FloatingEntry } from '../../lib/ui/floating-player';
import { videoKey, worthKeeping } from '../../lib/video-notes/book';
import { ownRoomState, subscribeToOwnRoom } from '../../lib/watch/own-room-client';
import { floatingForLink } from '../../lib/watch/own-screen';
import type { Playable } from '../../lib/watch/playable';
import { currentEntry } from '../../lib/watch/rules';
import type { WatchLinkKind } from '../../lib/watch/types';
import { useWatchRoom } from '../../lib/watch/use-watch-room';
import { subscribeToWatchWindow, watchWindowServerState, watchWindowState } from '../../lib/watch/watch-window';

export type Clock = { seconds: number; duration: number | null; paused: boolean };

/** The video that is on, wherever on the site it plays: what it is, where it is, and how to tell it what to do. */
export type OnNow = {
  /** A new one each time something is put on. */
  mark: string;
  entry: FloatingEntry;
  key: string;
  inRoom: boolean;
  /** Whether it can be paused and moved from here. */
  orders: boolean;
  /** Whether its player ever says where it is. */
  tells: boolean;
  /** Null while its player has not said, or never does. */
  clock: () => Clock | null;
  listen: (listener: () => void) => () => void;
  order: (order: 'pause' | 'play' | { seek: number }) => void;
};

/** In the site's one player (`app/lib/ui/floating-player.ts`). */
function inPlayer(entry: FloatingEntry): OnNow {
  return {
    mark: `player:${entry.play}`,
    entry,
    key: videoKey(entry),
    inRoom: false,
    orders: takesOrders(entry),
    tells: entry.player.kind === 'file' || (entry.player.kind === 'frame' && entry.player.timeFrom !== null),
    clock: () => {
      const said = floatingClock();
      if (said === null || said.play !== entry.play) return null;
      return { seconds: said.seconds, duration: Number.isFinite(said.duration) ? said.duration : null, paused: said.paused };
    },
    listen: subscribeToFloatingClock,
    order: orderFloating,
  };
}

const TOLD = ['play', 'playing', 'pause', 'seeked', 'timeupdate', 'loadedmetadata'] as const;

/** On the screen of one's own room, by the player the room shares with the sound graph. */
function inOwnRoom(element: Playable | null, entry: FloatingEntry): OnNow {
  return {
    mark: entry.id,
    entry,
    key: videoKey(entry),
    inRoom: true,
    orders: element !== null,
    tells: element !== null,
    clock: () => (element === null || element.readyState === 0 || !Number.isFinite(element.currentTime) ? null : { seconds: element.currentTime, duration: element.duration > 0 && Number.isFinite(element.duration) ? element.duration : null, paused: element.paused }),
    listen: (listener) => {
      for (const type of TOLD) element?.addEventListener(type, listener);
      return () => {
        for (const type of TOLD) element?.removeEventListener(type, listener);
      };
    },
    order: (order) => {
      if (element === null) return;
      if (order === 'pause') element.pause();
      else if (order === 'play') void element.play().catch(() => undefined);
      else element.currentTime = order.seek;
    },
  };
}

const nothing = () => null;

/**
 * On a computer PLAY hands most videos to one's own room, whose screen is a player of its own (`MusicRoomKeeper.tsx`). Only one's
 * own room is listened to: in somebody else's a pause would be everybody's. One of the site's own files in the room has no link to
 * know it by, and is passed over.
 */
function useOwnRoomVideo(): OnNow | null {
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, ownRoomState).roomId;
  const shown = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const here = own !== null && shown.open && shown.focus?.kind === 'room' && shown.focus.roomId === own;
  const { read } = useWatchRoom(here ? own : null, { follow: false });
  const screen = useSyncExternalStore(subscribeToRoomScreenSound, roomScreenSound, nothing);
  const row = here && read ? currentEntry(read) : undefined;
  const on = screen !== null;
  const element = screen?.element ?? null;
  const id = row?.id ?? '';
  const url = row?.link?.url ?? '';
  const kind: WatchLinkKind | null = row?.link?.kind ?? null;
  const title = row?.link?.title ?? '';
  return useMemo(() => {
    if (!on || kind === null || kind === 'audio') return null;
    const entry = floatingForLink({ url, kind, title }, `room:${id}`, window.location.origin);
    return entry === null || entry.shape !== 'video' ? null : inOwnRoom(element, { ...entry, play: 0, home: window.location.pathname });
  }, [on, element, id, url, kind, title]);
}

/** What is on now, or null. */
export function useOnNow(): OnNow | null {
  const playing = useSyncExternalStore(subscribeToFloating, () => floatingState().entry, nothing);
  const room = useOwnRoomVideo();
  const player = useMemo(() => (worthKeeping(playing) ? inPlayer(playing) : null), [playing]);
  return player ?? room;
}
