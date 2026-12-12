'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { fireBackdropAction } from '../../lib/backdrops/runtime';

import { fatedWords, GO_ACTION, marksNow, spanWords, subscribeToMarks, type MarkOut } from '../../lib/backdrops/marks';

/**
 * CYCLICAL OMEGA's crash marks (TURNS-AND-CRASHES X1; Luke, 2026-12-11: "a subtle red x in thin text or purple to represent
 * future or past collisions, hover over to see the time to and from the collision ticking actively and the bodies involved"):
 * a small thin x where a crash will happen (red) or happened (purple), over the sky. Which marks show is the sky's to say
 * (`../../lib/backdrops/cyclical/crash-log.ts`, `showOf`); this draws them and, on hover, says the time (ticking on between the
 * sky's steps) and the bodies. Type only: the site's inks, no drawn shape.
 */
export default function CyclicalMarks() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const [hover, setHover] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // The hover's clock runs on: five times a second while one is read.
  useEffect(() => {
    if (hover === null) return;
    const timer = window.setInterval(() => setTick((n) => n + 1), 200);
    return () => window.clearInterval(timer);
  }, [hover]);
  if (marks === null || marks.marks.length === 0) return null;
  const since = (performance.now() - marks.at) / 1000;
  const words = (m: MarkOut): string[] => {
    if (m.fated !== undefined) return fatedWords(m.fated, since); // FATED CRASHES (F2): the universe's own, on the cycle's clock
    const ago = m.ago + marks.rate * since;
    const when = m.soon ? `IN ${m.about === true ? 'ABOUT ' : ''}${spanWords(Math.max(0, -ago))}` : `${spanWords(ago)} AGO`;
    return [`CRASH ${when}`, `${m.words[0]} INTO ${m.words[1]}`, `${m.fast ? 'FAST' : 'SLOW'} · ${m.outcome.toUpperCase()}${m.made > 0 ? ` · ${m.made} LUMPS` : ''}`, 'CLICK TO SEE IT'];
  };
  return (
    <div className="crash-marks z-sky-label max-sm:hidden" data-sandbox-keep="" data-crash-marks="" data-tick={tick}>
      {marks.marks.map((m) => (
        <span
          key={m.key}
          className={`crash-mark ${m.soon ? 'crash-mark-soon' : 'crash-mark-past'}`}
          style={{ left: m.x * marks.cell, top: m.y * marks.cell, opacity: m.strength }}
          data-crash-mark={m.soon ? 'soon' : 'past'}
          data-crash-looked={m.looked ? '' : undefined}
          onClick={() => fireBackdropAction('cyclical', GO_ACTION + m.key)}
          onPointerEnter={() => setHover(m.key)}
          onPointerLeave={() => setHover((now) => (now === m.key ? null : now))}
        >
          ×
          {hover === m.key ? (
            <span className="crash-mark-words" data-crash-words="">
              {words(m).join('\n')}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}
