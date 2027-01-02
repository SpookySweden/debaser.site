'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { keepKind } from '../way/kept';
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
 * such addresses, and leads to these. `?try=off` shows the list everywhere, for this tab, until `?try=m`; `?try=a|b|c` one of the
 * three sketches.
 */
export default function MediaTry({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  // (As the page was opened: the list writes its own address while one uses it, and must not be taken away for that.)
  const [asks] = useState(() => [...(params?.keys() ?? [])].some((key) => key !== 'try'));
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
  if (!asks) return <MediaWay />;
  return (
    <>
      <p className="phone-media-line">
        {/* (Where one was last is let go: the three stand there, not the view one came from. On the way down: the record takes the press there, and this line is gone before it comes up again.) */}
        <Link href="/m/media" onClickCapture={() => keepKind(null)} className="inline-flex min-h-tap items-center underline" data-media-way data-explain="Goes to MEDIA's first page, where you choose to watch, read or listen.">
          ‹ Watch, read, listen
        </Link>
      </p>
      {children}
    </>
  );
}
