'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import type { Which } from './TryRoom';

const TryRoom = dynamic(() => import('./TryRoom'), { ssr: false });

const KEPT = 'debaser.room.try';
const isOne = (value: string | null): value is Which => value === 'a' || value === 'b';
const never = () => () => undefined;
const kept = () => {
  try {
    return window.sessionStorage.getItem(KEPT);
  } catch {
    return null;
  }
};

/**
 * Stands before a room on the record (`children`). `?try=a|b` shows one of the two sketches instead, for this tab only; `?try=off`
 * ends it. Everybody else has the room as it is. (MEDIA's sketches keep theirs under another name: neither opens the other's.)
 */
export default function RoomTry({ children }: { children: ReactNode }) {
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
  return isOne(which) ? <TryRoom which={which} /> : children;
}
