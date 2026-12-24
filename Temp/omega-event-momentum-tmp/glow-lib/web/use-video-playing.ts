'use client';

import { useSyncExternalStore } from 'react';
import { floatingClock, floatingState, subscribeToFloating, subscribeToFloatingClock } from '../ui/floating-player';
import { currentEntry } from '../watch/rules';
import { useWatchRoom } from '../watch/use-watch-room';
import { subscribeToWatchWindow, watchWindowState } from '../watch/watch-window';
import { videoPlaying } from './hover-preview';

/** The server draws nothing playing. */
const nothing = () => null;
const screenShape = () => floatingState().entry?.shape ?? null;
const screenPaused = () => floatingClock()?.paused ?? null;
/** The room the stream window shows, if it shows one. */
const roomShown = () => {
  const shown = watchWindowState();
  return shown.open && shown.focus?.kind === 'room' ? shown.focus.roomId : null;
};

/**
 * Whether a video plays anywhere on the page (`videoPlaying` in hover-preview.ts): the MEDIA window's cards preview only while
 * none does (R1205-10 stage 6). Reads the floating player, its clock, and the shown room's copy, which its window keeps current.
 */
export function useVideoPlaying(): boolean {
  const shape = useSyncExternalStore(subscribeToFloating, screenShape, nothing);
  const paused = useSyncExternalStore(subscribeToFloatingClock, screenPaused, nothing);
  const roomId = useSyncExternalStore(subscribeToWatchWindow, roomShown, nothing);
  const { read } = useWatchRoom(roomId, { follow: false });
  const on = read ? currentEntry(read) : undefined;
  return videoPlaying({
    screen: shape === null ? null : shape === 'video' ? 'video' : 'other',
    screenPaused: paused,
    room: read ? { playing: read.room.isPlaying, video: on !== undefined && on.link?.kind !== 'audio' && on.link?.kind !== 'picture' } : null,
  });
}
