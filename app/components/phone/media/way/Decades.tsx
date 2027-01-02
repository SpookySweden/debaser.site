'use client';

import { useEffect, useRef } from 'react';
import { FILM_DECADES } from '../../../../lib/web/films';
import { Waiting } from './Kino';
import Pic from './Pic';
import type { Watch } from './things';
import { askFilms, useList } from './use-lists';
import { useHeld } from './use-held';

/** Films or series of ten years at a time, the best known first: a wall of their covers. */
export default function Decades({ part, onPlay }: { part: 'movies' | 'shows'; onPlay: (thing: Watch, among: readonly Watch[]) => void }) {
  const [decade, setDecade] = useHeld('kino:decade', 1980);
  const list = useList(`kino:${part}:${decade}`, (page, signal) => askFilms(part, '', page, signal, 'tmdb', decade));
  const row = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row.current && on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, []);
  return (
    <>
      <p ref={row} className="way-words way-slide" role="group" aria-label="Of which years">
        {FILM_DECADES.map((each) => (
          <button key={each} type="button" aria-pressed={decade === each} onClick={() => setDecade(each)} data-explain={`Shows the best known of the ${each}s.`}>
            {each}s
          </button>
        ))}
      </p>
      {list.things.length === 0 ? (
        <Waiting busy={list.busy} failed={list.failed} again={list.again} tall />
      ) : (
        <div className="way-posters">
          {list.things.map((thing, n) => (
            <button key={thing.id} type="button" onClick={() => onPlay(thing, list.things)} aria-label={`Play ${thing.title}`} data-explain="Plays this at once, at the top of the screen.">
              <Pic thing={thing} first={n < 9} />
            </button>
          ))}
        </div>
      )}
      {list.things.length > 0 && list.busy ? <Waiting busy failed={null} again={list.again} /> : null}
      {list.more !== null ? (
        <button type="button" className="way-key" onClick={list.more} data-explain="Brings more of these years.">
          More
        </button>
      ) : null}
    </>
  );
}
