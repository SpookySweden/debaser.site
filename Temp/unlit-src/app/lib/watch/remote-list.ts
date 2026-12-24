'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether REMOTE's list of machines is open, and in which room (R1206-04). Kept here rather than in the key itself
 * (`ScreenToggle.tsx`), because the room draws that key in one of two places, the window's title line or the picture's corner, and
 * moves it between them as it opens, floats, unfolds or goes full screen: each move is a new key, and a list kept inside the old
 * one shut with it. REMOTE pressed in the side panel then opened the room but not its list.
 */
let openIn: string | null = null;
/** The machines are being asked who is there (the list was opened, or TRY AGAIN). */
let asking = false;

const listeners = new Set<() => void>();
/** The rooms whose key is drawn now, one for each key drawn. */
const drawn: string[] = [];

function tell(): void {
  for (const listener of listeners) listener();
}

export function setRemoteListOpen(roomId: string, open: boolean): void {
  const next = open ? roomId : openIn === roomId ? null : openIn;
  if (next === openIn) return;
  openIn = next;
  tell();
}

export function setRemoteAsking(next: boolean): void {
  if (next === asking) return;
  asking = next;
  tell();
}

const askingNow = () => asking;
const no = () => false;

/** The list in this room: open or not, and whether the machines are being asked just now. */
export function useRemoteList(roomId: string): { open: boolean; asking: boolean } {
  const subscribe = useCallback(
    (listener: () => void) => {
      listeners.add(listener);
      drawn.push(roomId);
      return () => {
        listeners.delete(listener);
        drawn.splice(drawn.indexOf(roomId), 1);
        // A key that only moved is drawn in its new place in the same turn. None drawn after it: the room was shut, and its list
        // with it, so the room does not open on a list nobody asked for next time.
        queueMicrotask(() => {
          if (openIn === roomId && !drawn.includes(roomId)) openIn = null;
        });
      };
    },
    [roomId],
  );
  return {
    open: useSyncExternalStore(subscribe, () => openIn === roomId, no),
    asking: useSyncExternalStore(subscribe, askingNow, no),
  };
}
