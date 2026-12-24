'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { fireBackdropAction } from '../../lib/backdrops/runtime';

import { crashWhen, fatedWords, GO_ACTION, joinMarks, marksNow, subscribeToMarks, webWords, type MarkOut } from '../../lib/backdrops/marks';

/**
 * CYCLICAL OMEGA's crash marks (TURNS-AND-CRASHES X1; Luke, 2026-12-11: "a subtle red x in thin text or purple to represent
 * future or past collisions, hover over to see the time to and from the collision ticking actively and the bodies involved"):
 * a small thin x where a crash will happen (red) or happened (purple), over the sky. Which marks show is the sky's to say
 * (`../../lib/backdrops/cyclical/crash-log.ts`, `showOf`); this draws them and, on hover, says the time (ticking on between the
 * sky's steps) and the bodies. Type only: the site's inks, no drawn shape. Behind every window and under the corner's words
 * (`z-sky-corner`; Luke, 2026-12-24), as all that is the sky's: pressed and read where no window covers them. Only the words of the
 * one under the pointer lie over the windows, as the pointer's own label does (`CyclicalLabel`): beside a window they'd be cut off.
 * They stand on the ruler's dark strip, solid whatever the mark's own strength, so they read over a cream page.
 */
export default function CyclicalMarks() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const [hover, setHover] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  // The page's clock (ms) as of the last tick: read in an event or an effect, never while drawing.
  const [clock, setClock] = useState(0);
  const down = useRef<{ x: number; y: number; t: number } | null>(null);
  // The hover's clock runs on: five times a second while one is read.
  useEffect(() => {
    if (hover === null) return;
    const timer = window.setInterval(() => {
      setTick((n) => n + 1);
      setClock(performance.now());
    }, 200);
    return () => window.clearInterval(timer);
  }, [hover]);
  if (marks === null || marks.marks.length === 0) return null;
  const since = clock > marks.at ? (clock - marks.at) / 1000 : 0;
  const words = (m: MarkOut): string[] => {
    if (m.web !== undefined) return webWords(m.web, since); // X4's web: a galaxy a great hole takes, on the real clock
    if (m.fated !== undefined) return fatedWords(m.fated, since); // FATED CRASHES (F2): the universe's own, on the cycle's clock
    return [crashWhen(m, marks.rate, since), `${m.words[0]} INTO ${m.words[1]}`, `${m.fast ? 'FAST' : 'SLOW'} · ${m.outcome.toUpperCase()}${m.made > 0 ? ` · ${m.made} LUMPS` : ''}`, 'CLICK TO SEE IT'];
  };
  const joined = joinMarks(marks.marks, marks.cell);
  const read = hover === null ? undefined : joined.find(({ head }) => head.key === hover);
  const place = (m: MarkOut) => ({ left: m.x * marks.cell, top: m.y * marks.cell, opacity: m.strength });
  return (
    <>
      <div className="crash-marks z-sky-corner max-sm:hidden" data-sandbox-keep="" data-crash-marks="" data-tick={tick}>
        {joined.map(({ head: m, count, joined: n, soon }) => (
          <span
            key={m.key}
            className={`crash-mark ${soon ? 'crash-mark-soon' : 'crash-mark-past'}`}
            style={place(m)}
            data-crash-mark={soon ? 'soon' : 'past'}
            data-crash-count={n > 1 || count > 1 ? count : undefined}
            data-explain={m.soon ? 'A CRASH ABOUT TO HAPPEN: HOVER FOR THE COUNTDOWN AND THE TWO BODIES, CLICK TO FLY IN AND WATCH IT' : 'A CRASH THAT HAPPENED: HOVER FOR HOW LONG AGO AND THE TWO BODIES, CLICK TO SEE IT AGAIN OR FLY TO THE PLACE'}
            data-crash-looked={m.looked ? '' : undefined}
            onPointerDown={(event) => {
              down.current = { x: event.clientX, y: event.clientY, t: event.timeStamp };
            }}
            onClick={(event) => {
              // Only a plain click (under 4 px of movement and 300 ms) belongs to the mark; a drag or a hold was meant for the body under it.
              const d = down.current;
              if (d === null || Math.hypot(event.clientX - d.x, event.clientY - d.y) > 4 || event.timeStamp - d.t > 300) return;
              fireBackdropAction('cyclical', GO_ACTION + m.key);
            }}
            onPointerEnter={() => {
              setClock(performance.now());
              setHover(m.key);
            }}
            onPointerLeave={() => setHover((now) => (now === m.key ? null : now))}
          >
            ×{count > 1 ? <span className="crash-mark-count">{count}</span> : null}
          </span>
        ))}
      </div>
      {read === undefined ? null : (
        <div className="crash-marks z-sky-label max-sm:hidden" data-sandbox-keep="">
          <span className={`crash-mark ${read.soon ? 'crash-mark-soon' : 'crash-mark-past'}`} style={{ ...place(read.head), opacity: 1, pointerEvents: 'none' }}>
            <span className="crash-mark-words" data-crash-words="">
              {[...(read.count > 1 ? [`${read.count} CRASHES HERE, THE STRONGEST FIRST:`] : []), ...words(read.head)].join('\n')}
            </span>
          </span>
        </div>
      )}
    </>
  );
}
