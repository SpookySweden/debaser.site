'use client';

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { CYCLE_MINUTES } from '../../lib/backdrops/cyclical/cycle';
import { readoutAt } from '../../lib/backdrops/cyclical/readout';
import { backdropMeters, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { backdropValues, subscribeToBackdropScenes } from '../../lib/backdrops/store';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';

/**
 * CYCLICAL OMEGA's corner readout (SPEC-starfield-2.md, "The phase readout"; Luke's "CYCLICAL OMEGA + phase readout"): the
 * cycle and its phase, the time into it, and ENTROPY, POTENTIAL and FRICTION as text-cell bars. Since push 4b (Luke, asked
 * behind the windows or above them: "3b", a small corner label above them) it is a small two-line label in the bottom-left
 * corner, over every docked window (`z-sky-label`) on the player's own black screen field, under the menus, the floating video
 * and dialogues (the same layer number, earlier in the page), letting every click through to the window under it. At POINT B
 * the clock reads `TIME —` and the strips hold still with the sky. Shown only while CYCLICAL OMEGA is the background and its
 * READOUT knob is on, and not under 640 wide (the phone's layout comes in its own pass). Type only: nothing drawn. With
 * PARALLEL on (push 4) the label names the main timeline (the first pane) and panes 2 to 4 each have a line at their own
 * corner, which stays in the sky behind the windows, beside the dividers (`--pane`: how far across the screen it starts).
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
      <div className="cyclical-readout cyclical-readout-label z-sky-label frame bg-hardware text-label max-sm:hidden" aria-hidden="true" data-cyclical-readout="">
        <div>{lines.title}</div>
        <div data-cyclical-clock="">{lines.status}</div>
      </div>
      {lines.panes.slice(1).map((line, j) => (
        <div
          key={j}
          className="cyclical-readout cyclical-readout-pane z-backdrop text-label max-sm:hidden"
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
