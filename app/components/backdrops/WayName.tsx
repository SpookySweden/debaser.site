'use client';

import { useEffect, useState } from 'react';
import type { Values } from '../../lib/backdrops/knobs';
import { lineNow, wayOf } from '../../lib/backdrops/seeing/switch';
import { subscribeToSeenIn } from '../../lib/backdrops/seeing/seen-in';

/** How long a way's name stands. */
const NAME_MS = 2_000;

/** HEARTH: as the way of seeing changes, its name in large words for two seconds, one at a time, and a short line under it. Type only, and it takes no press. */
export default function WayName({ values, meters }: { values: Values; meters: readonly { id: string; value: number }[] }) {
  // (Counted, so the next one begins its own two seconds.)
  const [asked, setAsked] = useState(0);
  const [up, setUp] = useState(false);
  useEffect(
    () =>
      subscribeToSeenIn(() => {
        setAsked((n) => n + 1);
        setUp(true);
      }),
    [],
  );
  useEffect(() => {
    if (!up) return;
    const timer = window.setTimeout(() => setUp(false), NAME_MS);
    return () => window.clearTimeout(timer);
  }, [up, asked]);
  return (
    <div role="status" className="way-name z-sky-label max-sm:hidden" data-way-name="">
      {up ? (
        <div className="way-name-field frame bg-hardware">
          <div className="way-name-large">{wayOf(values).label}</div>
          <div className="way-name-line">{lineNow(values, meters)}</div>
        </div>
      ) : null}
    </div>
  );
}
