'use client';

import { useSyncExternalStore } from 'react';
import { keptNow, keptOnServer, subscribeKept } from './kept';
import Pic from './Pic';
import { PLAYERS, type Now } from './player';
import { lengthWords, type Watch } from './things';
import type { Play } from './WatchView';

/** What one began and did not end, in this browser: one touch and it goes on where it was. Nothing begun, nothing drawn. */
export default function GoOn({ kinds, play }: { kinds: readonly Watch['kind'][]; today: number; play: Play }) {
  const { begun } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const mine = begun.filter((each) => kinds.includes(each.thing.kind));
  if (mine.length === 0) return null;
  return (
    <section aria-label="Go on with">
      <h3>Go on with</h3>
      <div className="way-goon">
        {mine.map(({ thing, season, episode, at, length, player }) => {
          const left = length !== undefined && length > at ? Math.max(1, Math.round((length - at) / 60)) : null;
          const known = PLAYERS.find((each) => each.id === player)?.id ?? PLAYERS[0].id;
          const now: Now = { thing, from: at, player: known, ...(thing.kind === 'show' ? { season: season ?? 1, episode: episode ?? 1 } : {}) };
          return (
            <button key={thing.id} type="button" data-wide={thing.kind === 'video' || undefined} onClick={() => play(now, [])} aria-label={`Go on with ${thing.title}`} data-explain="Goes on with this where you stopped.">
              <Pic thing={thing} />
              <em aria-hidden="true" style={{ '--way-done': length === undefined ? 0 : Math.min(1, at / length) } as React.CSSProperties} />
              <b>{thing.title}</b>
              <i>{thing.kind === 'show' ? `Season ${season ?? 1}, episode ${episode ?? 1}` : left === null ? 'Just begun' : `${lengthWords(left)} left`}</i>
            </button>
          );
        })}
      </div>
    </section>
  );
}
