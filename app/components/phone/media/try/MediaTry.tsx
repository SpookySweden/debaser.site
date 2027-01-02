'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useSyncExternalStore, type ReactNode } from 'react';
import type { Which } from './TryMedia';

/** THE SWITCH: MEDIA on the record asks first what one wants to do, for everybody. `false` gives everybody the list as it was. */
const ASKS_FIRST = true;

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
 * Stands before MEDIA on the record. Its plain address is the view that asks first what one wants to do (`way/`). An address that
 * asks for something (words, a kind, LIVE, YOUR YOUTUBE) has the list as it was (`children`), which answers it: the new view has no
 * such addresses. `?try=off` shows the list everywhere, for this tab, until `?try=m`; `?try=a|b|c` one of the three sketches.
 */
export default function MediaTry({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const asked = params?.get('try') ?? null;
  const before = useSyncExternalStore(never, kept, () => null);
  if (asked !== null && typeof window !== 'undefined')
    try {
      window.sessionStorage.setItem(KEPT, isOne(asked) ? asked : 'off');
    } catch {
      // Then only the address says so.
    }
  const which = asked ?? before ?? (ASKS_FIRST ? 'm' : null);
  if (!isOne(which)) return children;
  if (which !== 'm') return <TryMedia which={which} />;
  return [...(params?.keys() ?? [])].some((key) => key !== 'try') ? children : <MediaWay />;
}
