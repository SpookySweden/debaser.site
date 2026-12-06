'use client';

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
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
 * nothing drawn. Mount it after the background's canvas, which shares its layer (`z-backdrop`). With PARALLEL on (push 4) the
 * title shows once and each pane has its own line at its own corner (`--pane`: how far across the screen the pane starts).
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
  const asked = Number(values.parallel);
  const panes = asked === 2 || asked === 3 || asked === 4 ? asked : 1;
  const lines = readoutAt(now, minutes, meters.some((meter) => meter.id === 'entropy') ? meters : null, panes, values.spread === 'step');
  return (
    <>
      <div className="cyclical-readout z-backdrop text-label" aria-hidden="true" data-cyclical-readout="">
        <div>{lines.title}</div>
        {lines.panes.length > 0 && <div data-cyclical-pane="0">{lines.panes[0]}</div>}
        <div data-cyclical-clock="">{lines.clock}</div>
        {lines.strips.map((s) => (
          <div key={s.id} className="cyclical-readout-strip">
            <span>{s.label}</span>
            <span>{s.bar}</span>
          </div>
        ))}
      </div>
      {lines.panes.slice(1).map((line, j) => (
        <div
          key={j}
          className="cyclical-readout cyclical-readout-pane z-backdrop text-label"
          aria-hidden="true"
          data-cyclical-pane={j + 1}
          style={{ '--pane': (j + 1) / panes } as CSSProperties}
        >
          {line}
        </div>
      ))}
    </>
  );
}
