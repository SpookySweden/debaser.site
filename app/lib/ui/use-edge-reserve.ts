'use client';

import { useLayoutEffect, useSyncExternalStore, type RefObject } from 'react';
import { footHides, footHidesOnServer, subscribeToFootHide } from './foot-hide';

/** The reserves of the foot: the ones that say 0 while it hides. */
const FOOT_NAMES: ReadonlySet<string> = new Set(['--bottom-bar', '--music-top', '--stream-box']);

/**
 * Publishes how much of the screen a fixed strip covers at one edge, as a CSS variable on `<html>`.
 *
 * Two strips are pinned over the page: the guest fault across the top (`--top-bar`, ./GuestPrompt.tsx)
 * and the docked player across the foot (`--bottom-bar`, ./MusicPlayer.tsx). The page window
 * (./SiteWindow.tsx) keeps a spacer that tall at each end, so its title and its taskbar sit beside the
 * strips instead of behind them. While a strip is not drawn its variable is unset and the window falls
 * back to the room it always kept.
 *
 * Measured rather than written down, because both strips wrap at narrow widths and follow the type dial.
 * The observer catches the strip changing size; the resize listener catches the screen changing under a
 * strip that did not (a bottom strip's top moves when the screen gets shorter).
 *
 * `--music-top` is the third: how far up the screen the music player reaches in whichever shape it is in
 * (the bar, the phone card or the folded tile), so the stream's TV box can sit just above its ♪. And
 * `--stream-box` is how far up that TV box reaches, so the page window's foot clears it too. `--start-bar`
 * is how far up the window's START bar reaches, which the floating player keeps clear of.
 */
export function useEdgeReserve(
  strip: RefObject<HTMLElement | null>,
  name: '--top-bar' | '--bottom-bar' | '--music-top' | '--stream-box' | '--start-bar',
  drawn: boolean,
  /** A strip that never hides with the foot (the phone's own bars): it always says what it covers. */
  stands = false,
): void {
  // THE FOOT HIDES (./foot-hide.ts): while the reader has the dock and the player bar hiding, the foot's strips take no room
  // from anything, risen or not (they come up over the page), so each says 0. What it really covers goes to a second name
  // (`--held-music-top`...) for the foot's own parts, which still stand on one another when they rise (the dock on the bar).
  const hides = useSyncExternalStore(subscribeToFootHide, footHides, footHidesOnServer) && FOOT_NAMES.has(name) && !stands;

  useLayoutEffect(() => {
    const element = strip.current;
    if (!drawn || element === null) return;

    const root = document.documentElement;
    const held = `--held${name.slice(1)}`;
    const publish = () => {
      const box = element.getBoundingClientRect();
      // A strip the page has hidden (the START bar on a phone) has no size, and covers nothing.
      const covered = box.height === 0 ? 0 : name === '--top-bar' ? box.bottom : window.innerHeight - box.top;
      const size = `${Math.ceil(Math.max(0, covered))}px`;
      if (hides) {
        root.style.setProperty(name, '0px');
        root.style.setProperty(held, size);
      } else root.style.setProperty(name, size);
    };

    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    window.addEventListener('resize', publish);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publish);
      root.style.removeProperty(name);
      root.style.removeProperty(held);
    };
  }, [strip, name, drawn, hides]);
}
