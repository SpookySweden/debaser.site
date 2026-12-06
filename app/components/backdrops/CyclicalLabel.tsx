'use client';

import { useSyncExternalStore, type CSSProperties } from 'react';
import { probeNow, subscribeToProbe } from '../../lib/backdrops/probe';

/**
 * CYCLICAL OMEGA's hover label (SPEC-starfield-3.md, "the hover label"): with the pointer resting half a second on the bare
 * background over a knot or a black hole, a small line of the site's type beside it names what it is (`KNOT 41 · FRICTION ·
 * 12 SUNS BURNING`). The sky's thread says the words (`Engine.probe`, `../../lib/backdrops/cyclical/sim.ts`); the hookup asks
 * and clears (`CanvasBackdrop.tsx`, `../../lib/backdrops/probe.ts`). Type only, no box art, gone the moment the pointer moves,
 * never taking a click. In the readout's ink with its black edge, so it reads over any dot.
 */
export default function CyclicalLabel() {
  const probe = useSyncExternalStore(subscribeToProbe, probeNow, () => null);
  if (probe === null) return null;
  return (
    <div
      className="cyclical-label z-sky-label text-label max-sm:hidden"
      aria-hidden="true"
      data-sandbox-keep=""
      data-cyclical-label=""
      style={{ '--at-x': `${probe.x}px`, '--at-y': `${probe.y}px` } as CSSProperties}
    >
      {probe.text}
    </div>
  );
}
