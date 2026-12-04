'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useForum } from './ForumProvider';

/** The browser's idle moment, or a short timer where it has none (Safari). */
type IdleHandle = { cancel: () => void };
function whenIdle(run: () => void): IdleHandle {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 5000 });
    return { cancel: () => window.cancelIdleCallback(id) };
  }
  const id = window.setTimeout(run, 1500);
  return { cancel: () => window.clearTimeout(id) };
}

/**
 * MEDIA made ready before the press (R1130-64 step 3, app/lib/web/media-warm.ts): on any page but MEDIA itself, once FORUM's
 * own read has landed (its fresh board, not the kept one; R1130-53 and R1130-65 first) and the browser is next idle.
 * Draws nothing.
 */
export default function MediaWarm() {
  const { ready, fromKept } = useForum();
  const pathname = usePathname() ?? '';
  const onMedia = pathname === '/media' || pathname.startsWith('/media/');
  useEffect(() => {
    if (!ready || fromKept || onMedia) return;
    // Loaded only then, so every page's first load carries none of MEDIA's reading code.
    const idle = whenIdle(() => void import('../lib/web/media-warm').then(({ warmMedia }) => warmMedia()).catch(() => undefined));
    return () => idle.cancel();
  }, [ready, fromKept, onMedia]);
  return null;
}
