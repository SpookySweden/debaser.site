'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/** Brings the whole record, as HOME in the head does. Given by DiscShell; null where there is no record (`/m`). */
export const DiscHomeContext = createContext<(() => void) | null>(null);

/** So far down one reads on and the line goes; so far up again it comes. */
const DOWN = 24;
const UP = 28;

/**
 * The line at a place's foot, in the thumb's reach (docs/disc.md, "The foot line"): what the place gives it on the left, HOME, and
 * what it gives on the right. It goes while one reads down and comes again on turning up a little, or at the page's end. It lies in
 * the page and not over the record, so it goes with the page when that is pulled. Put it last in the place's page.
 */
export default function DiscFoot({ left, right, stays = false }: { left: ReactNode; right?: ReactNode; /** For a place where it lies over nothing. */ stays?: boolean }) {
  const line = useRef<HTMLDivElement>(null);
  const home = useContext(DiscHomeContext);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const page = line.current?.closest('.disc-page');
    if (stays || page === null || page === undefined) return;
    let turned = page.scrollTop;
    let last = turned;
    let finger = false;
    const mine = () => {
      finger = true;
    };
    const read = () => {
      const now = page.scrollTop;
      // The spot where the direction changed; from there the way is measured.
      if (now > last !== last > turned) turned = last;
      last = now;
      const ended = now + page.clientHeight > page.scrollHeight - 60;
      if (now < 40 || ended) setAway(false);
      else if (!finger) return;
      else if (now - turned > DOWN) setAway(true);
      else if (turned - now > UP) setAway(false);
    };
    page.addEventListener('scroll', read, { passive: true });
    for (const each of ['touchstart', 'wheel', 'keydown']) page.addEventListener(each, mine, { passive: true });
    return () => {
      page.removeEventListener('scroll', read);
      for (const each of ['touchstart', 'wheel', 'keydown']) page.removeEventListener(each, mine);
    };
  }, [stays]);

  return (
    <div ref={line} className="disc-foot" data-away={away || undefined} inert={away} data-disc-foot>
      {left}
      {home !== null ? (
        <button type="button" className="disc-foot-word disc-foot-home" onClick={home} aria-label="Home: back to the whole record" data-disc-foot-home data-explain="Goes back to the whole record.">
          HOME
        </button>
      ) : null}
      {right}
    </div>
  );
}
