'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { setShowing, SHOW_KEY, showingNow, showingOnServer, subscribeToShow } from '../../lib/backdrops/show-view';
import { setProbe } from '../../lib/backdrops/probe';
import { siteHidden } from '../../lib/ui/site-hidden';
import type { Act } from '../../lib/backdrops/cyclical/cosmology';

export const useShowing = (): boolean => useSyncExternalStore(subscribeToShow, showingNow, showingOnServer);

/** An act's line without its own name in front: the name stands over it already. */
export const lineUnderName = (act: Act): string => (act.line.startsWith(`${act.name}: `) ? act.line.slice(act.name.length + 2) : act.line);

/**
 * SHOW VIEW's own half (`../../lib/backdrops/show-view.ts`): its key, ESC, the mark on <html> the stylesheet puts the page away
 * by, and the large words. Nothing of the page is moved or closed, only unseen, so it all comes back as it was. ESC while it is up
 * is its own, heard before any window's (they are out of sight, and one would shut unseen). The keyboard goes back to what had it.
 */
export default function ShowView({ act }: { act: Act | null }) {
  const showing = useShowing();
  const had = useRef<HTMLElement | null>(null);

  // S, as V is heard: with nothing held, on the bare page or one of the corner's own keys, and only if nobody else wanted it.
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== SHOW_KEY || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target !== document.body && !(event.target instanceof Element && event.target.matches('[data-omega-show-key], [data-omega-real-key], [data-seen-in]'))) return;
      window.setTimeout(() => {
        if (!event.defaultPrevented) setShowing(!showingNow());
      }, 0);
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      setShowing(false);
    };
  }, []);

  useEffect(() => {
    if (!showing) return;
    const root = document.documentElement;
    const active = document.activeElement;
    had.current = active instanceof HTMLElement && active !== document.body ? active : null;
    root.setAttribute('data-omega-show', 'on');
    // (The sky is all there is to see: it draws on, whatever FILL WINDOW says.)
    root.setAttribute('data-site-hidden', 'on');
    setProbe(null);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      // (WHAT IS REAL's card shuts first.)
      if (document.querySelector('[data-what-real]') !== null) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) setShowing(false);
    };
    window.addEventListener('keydown', escape, { capture: true });
    return () => {
      window.removeEventListener('keydown', escape, { capture: true });
      root.removeAttribute('data-omega-show');
      if (!siteHidden() && !root.hasAttribute('data-sandbox')) root.removeAttribute('data-site-hidden');
      // After the page is in sight again, or the focus would be refused.
      const back = had.current;
      if (back?.isConnected === true && document.activeElement !== back) back.focus({ preventScroll: true });
    };
  }, [showing]);

  if (!showing || act === null) return null;
  return (
    <div className="omega-show z-sky-label bg-hardware" data-sandbox-keep="" data-omega-show-words="">
      <div className="omega-show-name font-strong" data-omega-show-name="">
        {act.name}
      </div>
      <div className="omega-show-line" data-omega-show-line="">
        {lineUnderName(act)}
      </div>
    </div>
  );
}
