'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { useHeardBefore } from './hear';
import { keptNow, keptOnServer, subscribeKept, type Begun } from './kept';
import Opens from './Opens';
import Pic from './Pic';
import type { Heard } from './sounds';
import { useBegunReading } from './use-places';

/** So many stand there: the newest of each door, last used first. */
const MOST = 8;

/** Above the three doors: what one was in the middle of, whatever it was. One touch, and it goes on where it was. */
export default function AllGoOn({ onWatch, onHear }: { onWatch: (begun: Begun) => void; onHear: (heard: Heard) => void }) {
  const { begun } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const reading = useBegunReading();
  const heard = useHeardBefore().filter((each) => each.thing.kind !== 'song');
  const inside = (thing: { kind: string; title: string; pic?: string }, says: string): ReactNode => (
    <>
      <Pic thing={thing} />
      <b>{thing.title}</b>
      <i>{says}</i>
    </>
  );
  const all: { id: string; when: number; drawn: ReactNode }[] = [
    ...begun.map((each) => ({
      id: each.thing.id,
      when: each.when,
      drawn: (
        <button type="button" onClick={() => onWatch(each)} aria-label={`Go on watching ${each.thing.title}`} data-explain="Goes on with this where you stopped.">
          {inside(each.thing, 'Watch on')}
        </button>
      ),
    })),
    ...reading.map((each) => ({ id: each.id, when: each.when, drawn: <Opens reading={each} label={`Go on reading ${each.title}`}>{inside(each, 'Read on')}</Opens> })),
    ...heard.map((each) => ({
      id: each.thing.id,
      when: each.when,
      drawn: (
        <button type="button" onClick={() => onHear(each)} aria-label={`Go on listening to ${each.thing.title}`} data-explain="Goes on with this where you stopped.">
          {inside(each.thing, 'Listen on')}
        </button>
      ),
    })),
  ]
    .sort((a, b) => b.when - a.when)
    .slice(0, MOST);
  if (all.length === 0) return null;
  return (
    <section className="way-all" aria-label="Go on with">
      <h3>Go on with</h3>
      <ul className="way-goon">
        {all.map((each) => (
          <li key={each.id}>{each.drawn}</li>
        ))}
      </ul>
    </section>
  );
}
