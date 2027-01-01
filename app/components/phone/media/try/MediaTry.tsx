'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import type { Which } from './TryMedia';

const TryMedia = dynamic(() => import('./TryMedia'), { ssr: false });
const MediaWay = dynamic(() => import('../way/MediaWay'), { ssr: false });

const KEPT = 'debaser.media.try';
const isOne = (value: string | null): value is Which | 'm' => value === 'a' || value === 'b' || value === 'c' || value === 'm';
const never = () => () => undefined;
const kept = () => {
  try {
    return window.sessionStorage.getItem(KEPT);
  } catch {
    return null;
  }
};

/**
 * Stands before MEDIA on the record (`children`). `?try=a|b|c` shows one of the three sketches instead, `?try=m` the view that asks first what one wants to do, for this tab only, and
 * keeps showing it while the parts in the head turn (their addresses do not say `try`); `?try=off` ends it. Everybody else has
 * MEDIA as it is.
 */
export default function MediaTry({ children }: { children: ReactNode }) {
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
  if (!isOne(which)) return children;
  return which === 'm' ? <MediaWay>{children}</MediaWay> : <TryMedia which={which} />;
}
