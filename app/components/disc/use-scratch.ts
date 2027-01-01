'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { scratch, scratchOn, subscribeToScratch, type ScratchFrom, type ScratchState } from '../../lib/disc/scratch';
import { floatingClock, floatingState, orderFloating, subscribeToFloating, subscribeToFloatingClock, takesOrders } from '../../lib/ui/floating-player';
import { useMusicPlayer } from '../MusicPlayerProvider';

const ROUND_BUZZ_MS = 5;

/** The video that is on, while it plays and can be told to go low: `volume:muted`, so that its ticking clock changes nothing. */
function videoNow(): string {
  const { entry } = floatingState();
  const clock = floatingClock();
  if (entry === null || clock === null || clock.paused || clock.volume === null || !takesOrders(entry)) return '';
  return `${clock.volume}:${clock.muted === true ? 1 : 0}`;
}

/** Tells the scratch (`app/lib/disc/scratch.ts`) what is playing, and the record what the scratch does. Nothing at all while it is not `alive`. */
export function useScratch(alive: boolean, onSay: (state: ScratchState, from: ScratchFrom | null) => void, buzz: (ms: number) => void) {
  const player = useMusicPlayer();
  const { playing, volume, duration, seek, audioElement, track, room } = player;
  const src = track?.src ?? null;
  const guest = room !== null && room !== undefined && !room.hosting;
  const on = useSyncExternalStore(subscribeToScratch, scratchOn, () => false);
  const clock = useSyncExternalStore(subscribeToFloatingClock, videoNow, () => '');
  const entry = useSyncExternalStore(subscribeToFloating, videoNow, () => '');
  const video = clock === '' ? '' : entry;

  useEffect(() => {
    if (!alive) return;
    scratch.onSay = onSay;
    scratch.onRound = () => buzz(ROUND_BUZZ_MS);
    const hide = () => {
      if (document.hidden) scratch.drop();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      scratch.drop();
      scratch.onSay = () => undefined;
      scratch.onRound = () => undefined;
    };
  }, [alive, onSay, buzz]);

  useEffect(() => {
    if (!alive) return;
    const [loud, muted] = video.split(':');
    scratch.follow(
      { audio: audioElement(), src, playing, volume, length: Number.isFinite(duration) ? duration : 0, guest, seek },
      video === '' ? null : { volume: Number(loud), muted: muted === '1', order: (to, quiet) => orderFloating({ volume: to, muted: quiet }) },
    );
  }, [alive, on, video, audioElement, src, playing, volume, duration, guest, seek]);
}
