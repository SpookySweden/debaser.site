'use client';

import Opens from './Opens';
import Pic from './Pic';
import { useBegunReading } from './use-places';

/** The books or the old papers one is in the middle of: one touch, and the reader opens at the page. */
export default function ReadGoOn({ kind }: { kind: 'book' | 'paper' }) {
  const mine = useBegunReading().filter((each) => each.kind === kind).slice(0, 12);
  if (mine.length === 0) return null;
  return (
    <section aria-label="Go on reading">
      <h3>Go on reading</h3>
      <div className="way-goon">
        {mine.map((each) => (
          <Opens key={each.id} reading={each} label={`Go on reading ${each.title}`}>
            <Pic thing={each} />
            <em aria-hidden="true" style={{ '--way-done': (each.done ?? 0) / 100 } as React.CSSProperties} />
            <b>{each.title}</b>
            <i>{each.done === null ? 'Opened' : each.done < 1 ? 'Just begun' : `${Math.round(each.done)}% read`}</i>
          </Opens>
        ))}
      </div>
    </section>
  );
}
