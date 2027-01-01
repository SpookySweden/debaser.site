'use client';

import { useEffect, useState } from 'react';
import { countStates, daysLain, stateName, wishAreas, type Wish, type WishCount, type Wishes } from '../../lib/ops/live-more';
import { sessionHeaders } from '../../lib/screens/host-client';
import { KEY_FOCUS } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { Fault, Part, Plain } from './parts';

/** The list is long and changes by the day, so it is asked for when the page opens and now and then, not every few seconds. */
const EVERY_MS = 5 * 60_000;

export type WishesSeen = { kind: 'loading' } | { kind: 'none' } | { kind: 'here'; wishes: Wishes; now: string };

async function ask(): Promise<WishesSeen | null> {
  try {
    const headers = await sessionHeaders();
    if (headers === null) return null;
    const response = await fetch('/api/admin/ops?view=wishes', { headers, cache: 'no-store' });
    if (!response.ok) return null;
    const body = (await response.json()) as { here?: boolean; wishes?: Wishes | null; now?: string };
    return body.here === true && body.wishes && body.now ? { kind: 'here', wishes: body.wishes, now: body.now } : { kind: 'none' };
  } catch {
    return null;
  }
}

/**
 * Each state has a fill of its own from the palette, the same in every theme: a flat dye, or two dyes dithered in
 * stripes or squares, so that no two can be taken for each other. The names and counts say it too.
 */
const stripes = (angle: number, first: string, second: string) => `repeating-linear-gradient(${angle}deg, var(${first}) 0 4px, var(${second}) 4px 8px)`;
const FILLS: Record<string, string> = {
  live: 'var(--dye-daffodil)',
  partly: stripes(45, '--dye-daffodil', '--dye-royal-blue'),
  'being built': 'var(--dye-emerald)',
  branch: stripes(90, '--dye-emerald', '--dye-white'),
  off: 'var(--dye-orchid)',
  designed: 'var(--dye-light-blue)',
  nobody: 'var(--dye-rose)',
  'waits for him': 'var(--dye-white)',
  'not wanted': 'var(--dye-ash)',
};
const OTHER_FILL = 'repeating-conic-gradient(var(--dye-white) 0 25%, var(--dye-ash) 0 50%) 0 0 / 8px 8px';
export const fillOf = (state: string): string => FILLS[state] ?? OTHER_FILL;

function Whole({ counts, total }: { counts: WishCount[]; total: number }) {
  return (
    <div className="px-3 pt-3">
      <div role="img" aria-label={counts.map((one) => `${one.name} ${one.count}`).join(', ')} className="flex h-10 gap-0.5">
        {counts.map((one) => (
          <span key={one.state} data-fill={one.state} style={{ width: `${(100 * one.count) / total}%`, background: fillOf(one.state) }} />
        ))}
      </div>
      <ul className="pt-2">
        {counts.map((one) => (
          <li key={one.state} className="flex items-center gap-3 py-1 text-display text-ink" data-state={one.state}>
            <span aria-hidden="true" className="size-6 shrink-0" style={{ background: fillOf(one.state) }} />
            <span className="min-w-0 flex-1 break-words">{one.name}</span>
            <span className="text-headline text-accent-ink">{one.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const capital = (word: string) => `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`;

function One({ wish, nowMs }: { wish: Wish; nowMs: number }) {
  const lain = wish.state === 'nobody' ? daysLain(wish.when, nowMs) : null;
  return (
    <li className="rule-pixel space-y-1 p-2" data-wish={wish.code}>
      <p className="break-words text-display text-ink">{wish.wish}</p>
      {lain === null ? (
        <p className="text-heading text-accent-ink">{stateName(wish.state)}</p>
      ) : (
        <Fault>
          Nobody has it: lain {lain} {lain === 1 ? 'day' : 'days'}
        </Fault>
      )}
      {wish.next === '' || wish.state === 'live' ? null : <p className="break-words text-heading text-ink">Next: {wish.next}</p>}
    </li>
  );
}

export function WishList({ seen }: { seen: WishesSeen }) {
  if (seen.kind !== 'here') {
    return (
      <Part title="YOUR WISHES FOR THE UNIVERSE">
        <Plain>{seen.kind === 'loading' ? 'Loading the list...' : "The list can't be read right now."}</Plain>
      </Part>
    );
  }
  const { wishes, now } = seen;
  const nowMs = Date.parse(now);
  const total = wishes.wishes.length;
  const areas = wishAreas(wishes.wishes).sort((a, b) => b.counts.reduce((n, one) => n + (one.state === 'nobody' ? one.count : 0), 0) - a.counts.reduce((n, one) => n + (one.state === 'nobody' ? one.count : 0), 0));
  return (
    <Part title="YOUR WISHES FOR THE UNIVERSE" count={total}>
      {total === 0 ? (
        <Plain>No wishes written down.</Plain>
      ) : (
        <>
          <Whole counts={countStates(wishes.wishes)} total={total} />
          <div className="px-3 pt-3">
            {areas.map((area) => {
              const forgotten = area.counts.find((one) => one.state === 'nobody')?.count ?? 0;
              return (
                <details key={area.area} className="py-2" data-area={area.area}>
                  <summary {...explain('Shows or hides every wish in this part of the universe.', 'The forgotten ones come first, with how long they have lain.')} className={`w-fit cursor-pointer text-display text-accent-ink ${KEY_FOCUS}`}>
                    [ {capital(area.area)}: {area.wishes.length}
                    {forgotten === 0 ? '' : `, ${forgotten} forgotten`} ]
                  </summary>
                  <ul className="fold-body">
                    {area.wishes.map((wish, at) => (
                      <One key={`${wish.code}-${at}`} wish={wish} nowMs={nowMs} />
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        </>
      )}
    </Part>
  );
}

export default function LiveWishes() {
  const [seen, setSeen] = useState<WishesSeen>({ kind: 'loading' });

  useEffect(() => {
    let gone = false;
    const look = async () => {
      const next = await ask();
      // A miss keeps what is on screen.
      if (!gone && next !== null) setSeen(next);
      else if (!gone) setSeen((was) => (was.kind === 'loading' ? { kind: 'none' } : was));
    };
    void look();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void look();
    }, EVERY_MS);
    return () => {
      gone = true;
      window.clearInterval(timer);
    };
  }, []);

  return <WishList seen={seen} />;
}
