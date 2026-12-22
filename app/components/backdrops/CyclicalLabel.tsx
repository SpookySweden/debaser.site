'use client';

import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { labelSpot, probeNow, subscribeToProbe, type LabelBox } from '../../lib/backdrops/probe';

/** What else stands over the sky on the label's layer, for it to keep clear of. */
const OTHERS = '[data-cyclical-readout], [data-sandbox-strip], [data-omega-inspect]';

/**
 * CYCLICAL OMEGA's hover label (SPEC-starfield-3.md, "the hover label"): with the pointer resting half a second on the bare
 * background over a knot or a black hole, a small line of the site's type beside it names what it is (`KNOT 41 · FRICTION ·
 * 12 GALAXIES ALIGHT`). The sky's thread says the words (`Engine.probe`, `../../lib/backdrops/cyclical/sim.ts`); the hookup asks
 * and clears (`CanvasBackdrop.tsx`, `../../lib/backdrops/probe.ts`). Type only, no box art, gone the moment the pointer moves,
 * never taking a click. In the readout's ink with its black edge, so it reads over any dot. Measured before it is seen, and
 * always whole on the screen (`labelSpot`).
 */
export default function CyclicalLabel() {
  const probe = useSyncExternalStore(subscribeToProbe, probeNow, () => null);
  const label = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = label.current;
    if (probe === null || element === null) return;
    const size = element.getBoundingClientRect();
    const bar = parseFloat(document.documentElement.style.getPropertyValue('--bottom-bar')) || 0;
    const boxes: LabelBox[] = [];
    for (const other of document.querySelectorAll(OTHERS)) {
      const box = other.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) boxes.push({ x0: box.left, y0: box.top, x1: box.right, y1: box.bottom });
    }
    const spot = labelSpot(probe, { w: size.width, h: size.height }, { w: window.innerWidth, floor: window.innerHeight - bar }, boxes);
    element.style.setProperty('--spot-x', `${spot.x}px`);
    element.style.setProperty('--spot-y', `${spot.y}px`);
  }, [probe]);
  if (probe === null) return null;
  return (
    <div
      ref={label}
      className="cyclical-label z-sky-label text-label max-sm:hidden"
      aria-hidden="true"
      data-sandbox-keep=""
      data-cyclical-label=""
    >
      {probe.text}
    </div>
  );
}
