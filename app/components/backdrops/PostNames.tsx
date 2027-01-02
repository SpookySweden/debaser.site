'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { CHART_ON, chartAsked, MAP_ON, mapAsked, placeNames, POST_ACTION, type PostSays } from '../../lib/backdrops/post-names';
import { fireBackdropAction } from '../../lib/backdrops/runtime';

/** Once asked for in the address it stays, whatever a window does to the address. The chart asks for the map it is drawn on. */
let wantedOnce = false;
let chartOnce = false;
const asked = () => {
  chartOnce ||= chartAsked(window.location.search);
  return (wantedOnce ||= chartOnce || mapAsked(window.location.search));
};
/** What of the page's own stands over the sky: no word goes under it. */
const KEPT = '[data-cyclical-readout], [data-dock], .cyclical-ruler-name';
/** How often that is said again until the sky answers (its thread may still be starting). */
const AGAIN_MS = 700;

/**
 * THE GALAXY'S MAP (docs/lanes/galaxy-map/BRIEF.md): its words, over the sky and behind every window: a galaxy's great suns, two of its arms, its heart, what nobody has charted, its ruler. What stands there and where is the
 * sky's to say (`../../lib/backdrops/cyclical/post-map.ts`); here each is measured and put beside its own thing, off the others (`placeNames`). They come with the map and go with the first roll. Type only. A great sun's
 * name takes a click, as the sun does; the wheel over it is the sky's.
 */
export default function PostNames() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const box = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const now = marks?.posts;
  const answered = now !== undefined;
  useEffect(() => {
    if (!asked()) return;
    // (The map may be on already, by the settings: the sky has answered, and is told of the chart this once.)
    if (answered) {
      if (chartOnce) fireBackdropAction('cyclical', CHART_ON);
      return;
    }
    const say = () => {
      if (chartOnce) fireBackdropAction('cyclical', CHART_ON);
      fireBackdropAction('cyclical', MAP_ON);
    };
    say();
    const timer = window.setInterval(say, AGAIN_MS);
    return () => window.clearInterval(timer);
  }, [answered]);
  const cell = marks?.cell ?? 1;
  // (Gone, the last ones stand while they fade.)
  const [last, setLast] = useState<PostSays | null>(null);
  const up = now !== undefined && now.names.length > 0;
  if (up && now !== last) setLast(now);
  const says = up ? now : last;
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null || says === null || says === undefined) return;
    const spans = new Map([...element.querySelectorAll<HTMLElement>('[data-post-name]')].map((each) => [each.dataset.postName, each]));
    const bar = parseFloat(document.documentElement.style.getPropertyValue('--bottom-bar')) || 0;
    const kept = [...document.querySelectorAll(KEPT)].map((each) => each.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => ({ x: r.x / cell, y: r.y / cell, w: r.width / cell, h: r.height / cell }));
    const placed = placeNames(says, (name) => { const size = spans.get(name.id)?.getBoundingClientRect(); return { w: (size?.width ?? 0) / cell, h: (size?.height ?? 0) / cell }; }, window.innerWidth / cell, window.innerHeight / cell, bar / cell, kept);
    for (const span of spans.values()) span.dataset.placed = 'no';
    for (const { name, x, y } of placed) {
      const span = spans.get(name.id);
      if (span === undefined) continue;
      span.style.setProperty('--post-x', `${Math.round(x * cell)}px`);
      span.style.setProperty('--post-y', `${Math.round(y * cell)}px`);
      span.dataset.placed = 'yes';
    }
  }, [says, cell]);
  if (says === null || says === undefined) return null;
  return (
    <div ref={box} className="crash-marks z-sky-name max-sm:hidden" data-sandbox-keep="" data-post-names="" data-up={up ? 'yes' : 'no'} data-all={says.all === true ? 'yes' : 'no'}>
      {says.names.map((name) => (
        <span
          key={name.id}
          className={`post-name post-name-${name.kind}`}
          data-post-name={name.id}
          data-explain={name.star === undefined ? undefined : 'ONE OF THIS GALAXY’S GREAT SUNS: CLICK, THEN ROLL IN TO GO THERE'}
          onPointerDown={(event) => {
            down.current = { x: event.clientX, y: event.clientY };
          }}
          onClick={(event) => {
            // (A drag that ends on it was for the sky.)
            const from = down.current;
            if (name.star !== undefined && up && from !== null && Math.hypot(event.clientX - from.x, event.clientY - from.y) <= 4) fireBackdropAction('cyclical', POST_ACTION + name.star);
          }}
        >
          {name.text}
        </span>
      ))}
    </div>
  );
}
