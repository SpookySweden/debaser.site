'use client';

import { useEffect } from 'react';
import { bringToFront, handMoving, layoutReady, liveWindow, setWindowRect, windowLayoutState, windowMinSize, type WindowRect } from '../ui/window-layout';
import { besideRoom, MEDIA_WINDOW, MEDIA_WINDOW_ID } from './media-window';

/** Your room's window in the layout store (`WatchWindow.tsx`, layoutId "room"). */
const ROOM = 'room';
/** How often the room is looked at while it opens and fits itself to its picture (`room-fit.ts`, about a sixth of a second). */
const LOOK_MS = 100;
/** The room's box unchanged for this many looks is settled: its fit is over. */
const SETTLED_LOOKS = 3;
/** Past this after the room opened it is taken as it is (still fitting). */
const MOST_MS = 3000;
/** A room this slow to open (a slow connection reading its window) is waited for no longer: MEDIA just comes to the front. */
const OPEN_MOST_MS = 15000;

function sameRect(a: WindowRect, b: WindowRect): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

/**
 * WATCHING beside your room (R1205-10 stage 2): a pressed video opens your room's window, which comes up on top of the MEDIA
 * window. Once the room has opened and fitted itself, the two are set side by side (`besideRoom`) and MEDIA comes to the front,
 * so the video and WATCHING are both in sight. Once per thing watched (the page is drawn anew for each). A window the reader
 * maximised is left as it is; MEDIA only comes to the front.
 */
export function useBesideRoom(): void {
  useEffect(() => {
    const started = performance.now();
    let opened: number | null = null;
    let last: WindowRect | null = null;
    let steady = 0;
    const timer = window.setInterval(() => {
      if (!layoutReady() || handMoving()) return;
      const media = liveWindow(MEDIA_WINDOW_ID);
      if (media === undefined || !media.open) return;
      const room = liveWindow(ROOM);
      const now = performance.now();
      if (room === undefined || !room.open) {
        if (now - started > OPEN_MOST_MS) {
          window.clearInterval(timer);
          bringToFront(MEDIA_WINDOW_ID);
        }
        return;
      }
      opened ??= now;
      const late = now - opened > MOST_MS;
      steady = last !== null && sameRect(last, room.rect) ? steady + 1 : 0;
      last = room.rect;
      if (steady < SETTLED_LOOKS && !late) return;
      window.clearInterval(timer);
      if (room.restore === null && media.restore === null) {
        const placed = besideRoom(room.rect, media.rect, windowLayoutState().viewport.w, windowMinSize(ROOM) ?? { w: 560, h: 420 }, MEDIA_WINDOW.min);
        if (placed !== null) {
          setWindowRect(ROOM, placed.room);
          setWindowRect(MEDIA_WINDOW_ID, placed.media);
        }
      }
      bringToFront(MEDIA_WINDOW_ID);
    }, LOOK_MS);
    return () => window.clearInterval(timer);
  }, []);
}
