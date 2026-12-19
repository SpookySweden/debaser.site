'use client';

import { useRef, useSyncExternalStore } from 'react';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { STORM_ACTION } from '../../lib/backdrops/starfieldplus/storms';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';

/**
 * STORMS YOU CAN FOLLOW (R1205-20): the names of the storms on the planet followed, by their dotted rings, inside CYCLICAL
 * OMEGA's systems (STARFIELDPLUS is frozen and sends none). Where each is and how much of it shows is the sky's to say
 * (`../../lib/backdrops/starfieldplus/storms.ts`); a click rides it. Type only: the site's own ink. In its own `Contained`
 * (`Backdrops.tsx`): a bad name breaks only the names.
 */
export default function StormTags() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const sky = useSyncExternalStore(subscribeToBackdrop, backdropState, backdropState).id;
  const down = useRef<{ x: number; y: number } | null>(null);
  const storms = marks?.storms ?? [];
  if (marks === null || storms.length === 0) return null;
  return (
    <div className="crash-marks z-sky-label max-sm:hidden" data-sandbox-keep="" data-storm-tags="">
      {storms.map((storm) => (
        <span
          key={storm.name}
          className="storm-tag text-label"
          // (Whole pixels: a name that moves by parts of one shimmers.)
          style={{ left: Math.round(storm.x * marks.cell), top: Math.round(storm.y * marks.cell), opacity: storm.light }}
          data-storm-tag={storm.name}
          data-storm-riding={storm.riding && !storm.over ? '' : undefined}
          data-explain="A STORM ON THIS PLANET: CLICK TO RIDE IT, DOWN INTO THE AIR UNDER IT AND ALONG WITH IT AS IT MOVES. DRAG, OR PRESS ESC, TO LET GO"
          onPointerDown={(event) => {
            down.current = { x: event.clientX, y: event.clientY };
          }}
          onClick={(event) => {
            // (A drag that ends on it was for the sky.)
            const from = down.current;
            if (from !== null && Math.hypot(event.clientX - from.x, event.clientY - from.y) <= 4) fireBackdropAction(sky, STORM_ACTION + storm.name);
          }}
          onWheel={(event) => {
            if (Math.abs(event.deltaY) >= 1) fireBackdropAction(sky, event.deltaY < 0 ? 'wheel-in' : 'wheel-out');
          }}
        >
          {`STORM ${storm.name}${storm.over ? ' IS OVER' : ''}`}
        </span>
      ))}
    </div>
  );
}
