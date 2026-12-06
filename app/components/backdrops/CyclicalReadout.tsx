'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { CYCLE_MINUTES } from '../../lib/backdrops/cyclical/cycle';
import { readoutAt } from '../../lib/backdrops/cyclical/readout';
import { backdropMeters, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { backdropValues, subscribeToBackdropScenes } from '../../lib/backdrops/store';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';

/**
 * CYCLICAL OMEGA's corner readout (SPEC-starfield-2.md, "The phase readout"; Luke's "CYCLICAL OMEGA + phase readout"): in
 * the bottom-left corner of the desktop, behind every window, in the site's small type and the theme's ink, the cycle and its
 * phase, the time into it, and ENTROPY, POTENTIAL and FRICTION as text-cell bars. At POINT B the clock reads `TIME —` and the
 * strips hold still with the sky. Shown only while CYCLICAL OMEGA is the background and its READOUT knob is on. Type only:
 * nothing drawn. Mount it after the background's canvas, which shares its layer (`z-backdrop`).
 */
export default function CyclicalReadout() {
  // Read as a plain name: this file is typechecked before 'cyclical' joins the list of backgrounds (the hookup is its own commit).
  const id: string = useSyncExternalStore(subscribeToBackdrop, backdropState, backdropState).id;
  const values = useSyncExternalStore(subscribeToBackdropScenes, () => (id === 'cyclical' ? backdropValues('cyclical') : null), () => null);
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const shown = id === 'cyclical' && values !== null && values.readout !== 'off';
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!shown) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [shown]);
  if (!shown || now === null) return null;
  const minutes = typeof values.minutes === 'number' ? values.minutes : CYCLE_MINUTES.default;
  const lines = readoutAt(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null);
  return (
    <div className="cyclical-readout z-backdrop text-label" aria-hidden="true" data-cyclical-readout="">
      <div>{lines.title}</div>
      <div data-cyclical-clock="">{lines.clock}</div>
      {lines.strips.map((s) => (
        <div key={s.id} className="cyclical-readout-strip">
          <span>{s.label}</span>
          <span>{s.bar}</span>
        </div>
      ))}
    </div>
  );
}
