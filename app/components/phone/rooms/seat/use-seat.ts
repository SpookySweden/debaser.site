'use client';

import { useSearchParams } from 'next/navigation';
import { createContext, useContext, useSyncExternalStore } from 'react';
import { DiscHomeContext } from '../../../disc/DiscFoot';

/** The way back is this one line: `false` gives everybody the older layout of a room again, and keeps this one (RoomSeat.tsx) to `?try=b`. */
const FOR_ALL: boolean = true;

/** Which room this tab asked for: `?try=0` the older layout, until about 9 January 2027, `?try=a` sketch A, `?try=b` this one. Kept for the tab; `?try=off` ends it. MEDIA's sketches keep theirs under another name. */
export type RoomAsked = '0' | 'a' | 'b';
const KEPT = 'debaser.room.try';
const isOne = (value: string | null): value is RoomAsked => value === '0' || value === 'a' || value === 'b';
const never = () => () => undefined;
const kept = () => {
  try {
    return window.sessionStorage.getItem(KEPT);
  } catch {
    return null;
  }
};

export function useRoomAsked(): RoomAsked | null {
  const asked = useSearchParams()?.get('try') ?? null;
  const before = useSyncExternalStore(never, kept, () => null);
  if (asked !== null && typeof window !== 'undefined')
    try {
      if (isOne(asked)) window.sessionStorage.setItem(KEPT, asked);
      else window.sessionStorage.removeItem(KEPT);
    } catch {
      // Then only the address says so.
    }
  const which = asked ?? before;
  return isOne(which) ? which : null;
}

/** The way out of a room that is somebody else's; null in one's own. */
export const SeatLeave = createContext<(() => void) | null>(null);

/** Whether a room on this phone is the seat: on the record only (the older phone layout at /m keeps its own). */
export function useSeat(): boolean {
  const asked = useRoomAsked();
  return useContext(DiscHomeContext) !== null && asked !== '0' && (FOR_ALL || asked === 'b');
}
