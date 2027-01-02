'use client';

import { useEffect, useSyncExternalStore, type RefObject } from 'react';
import { AUTO_DOTS } from '../../lib/backdrops/cyclical/auto-near';
import { REAL_FOOT, realColumns } from '../../lib/backdrops/cyclical/real-words';
import { backdropMeters, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/**
 * WHAT IS REAL: the card OMEGA's corner opens. Type only, on the player's black field, over the sky and the windows. ESC or its
 * [ CLOSE ] shuts it (ESC is its own, heard before the windows' and SHOW VIEW's), and the keyboard goes back to the key.
 */
export default function WhatIsReal({ minutes, close, opener }: { minutes: number; close: () => void; opener: RefObject<HTMLButtonElement | null> }) {
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) close();
    };
    window.addEventListener('keydown', escape, { capture: true });
    const key = opener.current;
    return () => {
      window.removeEventListener('keydown', escape, { capture: true });
      key?.focus({ preventScroll: true });
    };
  }, [close, opener]);
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const oneIn = meters.find((meter) => meter.id === 'one-in')?.value;
  const larger = meters.some((meter) => meter.id === AUTO_DOTS);
  return (
    <div className="what-real z-sky-label frame bg-hardware text-title" role="dialog" aria-label="WHAT IS REAL" data-escape-first="" data-sandbox-keep="" data-what-real="">
      <div className="what-real-head">
        <h2 className="font-strong">WHAT IS REAL</h2>
        <button type="button" className={`${PLATE} [--key-ink:var(--color-sun)]`} onClick={close} data-what-real-close="" {...explain('Shuts this card and gives the keyboard back to the key that opened it.', 'ESC does it too')}>
          [ CLOSE ]
        </button>
      </div>
      <div className="what-real-columns">
        {realColumns(minutes, oneIn, larger).map((column) => (
          <section key={column.title} aria-label={column.title} data-what-real-column={column.title}>
            <h3 className="font-strong">{column.title}</h3>
            <ul>
              {column.lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p data-what-real-foot="">{REAL_FOOT}</p>
    </div>
  );
}
