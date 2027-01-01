'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import type { Which } from './TryMedia';

const PhoneMedia = dynamic(() => import('../PhoneMedia'));
const TryMedia = dynamic(() => import('./TryMedia'), { ssr: false });

const KEPT = 'debaser.media.try';
const isOne = (value: string | null): value is Which => value === 'a' || value === 'b' || value === 'c';
const never = () => () => undefined;
const kept = () => {
  try {
    return window.sessionStorage.getItem(KEPT);
  } catch {
    return null;
  }
};

/**
 * MEDIA on the record. `?try=a|b|c` shows one of the three sketches instead, for this tab only, and keeps showing it while
 * the dome turns (its parts' addresses do not say `try`); `?try=off` ends it. Everybody else has MEDIA as it is.
 */
export default function MediaScreen() {
  const asked = useSearchParams().get('try');
  const before = useSyncExternalStore(never, kept, () => null);
  if (asked !== null && typeof window !== 'undefined')
    try {
      if (isOne(asked)) window.sessionStorage.setItem(KEPT, asked);
      else window.sessionStorage.removeItem(KEPT);
    } catch {
      // Then only the address says so.
    }
  const which = asked ?? before;
  return isOne(which) ? <TryMedia which={which} /> : <PhoneMedia />;
}
