'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { WHOLE, WHOLE_ACROSS, wholeAsked } from '../../lib/backdrops/cyclical/whole-words';
import { backdropMeters, fireBackdropAction, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';

/**
 * THE WHOLE's switch on the page (`../../lib/backdrops/cyclical/whole-journey.ts`): with `?whole=1` at the end of the address the sky is told that the way past the whole map is wanted, again now and then, for its thread may still be starting,
 * or start again. Without it this is nothing at all. Its words are the corner's (`CyclicalReadout.tsx`).
 */
const AGAIN_MS = 700;
const TIMES = 6;
const noAsk = () => () => undefined;
/** Once asked for it stays, whatever a window does to the address. */
let wantedOnce = false;
const asked = () => (wantedOnce ||= wholeAsked(window.location.search));

export default function OmegaWhole() {
  const wanted = useSyncExternalStore(noAsk, asked, () => false);
  const on = useSyncExternalStore(subscribeToBackdrop, backdropState, () => null)?.id === 'cyclical' && wanted;
  useEffect(() => {
    if (!on) return;
    let said = 0;
    const tell = () => {
      if (said < TIMES || said % 8 === 0) fireBackdropAction('cyclical', WHOLE.on);
      said += 1;
    };
    tell();
    const timer = window.setInterval(tell, AGAIN_MS);
    return () => window.clearInterval(timer);
  }, [on]);
  // While one is past the map the line about the map, along the top, steps aside (`globals.css`).
  const away = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters).some((meter) => meter.id === WHOLE_ACROSS);
  useEffect(() => {
    if (!on || !away) return;
    document.documentElement.setAttribute('data-omega-whole', 'on');
    return () => document.documentElement.removeAttribute('data-omega-whole');
  }, [on, away]);
  return null;
}
