'use client';

import { useEffect, useRef } from 'react';
import { MAGAZINE_DECADES } from '../../../../lib/web/shelf';
import { Waiting } from './Kino';
import Opens from './Opens';
import Pic from './Pic';
import ReadGoOn from './ReadGoOn';
import { dayWords, wholeDay, type Reading } from './readings';
import { useHeld } from './use-held';
import { askShelf, useList } from './use-lists';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEK = ['a Sunday', 'a Monday', 'a Tuesday', 'a Wednesday', 'a Thursday', 'a Friday', 'a Saturday'];

/** Front pages, two beside each other: a newspaper is known by its face. `dated`: with the day, where it isn't the same for all. */
export function Fronts({ things, dated }: { things: readonly Reading[]; dated: boolean }) {
  return (
    <div className="way-fronts">
      {things.map((each, n) => (
        <Opens key={each.id} reading={each}>
          <Pic thing={each} first={n < 4} />
          <b>{each.title}</b>
          {dated && each.since ? <i>{dayWords(each.since)}</i> : null}
        </Opens>
      ))}
    </div>
  );
}

/** What was in the papers on this very day, so many years ago; or the magazines of a decade. */
export default function Papers({ today }: { today: number }) {
  const now = new Date(today);
  const thisYear = now.getFullYear();
  const ago = Array.from({ length: 13 }, (_, n) => 180 - n * 10).filter((each) => thisYear - each < 2000);
  const [rack, setRack] = useHeld<'day' | 'magazines'>('papers', 'day');
  const [years, setYears] = useHeld('papers:years', 100);
  const [decade, setDecade] = useHeld('papers:decade', 1930);
  const day = `${thisYear - years}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const asked = rack === 'day' ? { of: 'day' as const, day } : { of: 'magazines' as const, decade };
  const list = useList<Reading>(rack === 'day' ? `day:${day}` : `magazines:${decade}`, (page, signal) => askShelf(asked, 'paper', page, signal), rack === 'magazines' || years === 100);
  // (The same paper is there twice now and then, filmed by two libraries.)
  const things = rack === 'day' ? [...new Map(list.things.map((each) => [each.title.toLowerCase(), each])).values()] : list.things;
  // The year one is in stands in the middle of its row, with others to either side.
  const row = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const on = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row.current && on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [rack]);
  return (
    <>
      <ReadGoOn kind="paper" />
      <p className="way-words way-line" role="group" aria-label="Newspapers or magazines">
        <button type="button" aria-pressed={rack === 'day'} onClick={() => setRack('day')} data-explain="Shows the newspapers of this very day, long ago.">
          On this day
        </button>
        <button type="button" aria-pressed={rack === 'magazines'} onClick={() => setRack('magazines')} data-explain="Shows old magazines, ten years at a time.">
          Magazines
        </button>
      </p>
      <p className="way-words way-slide" role="group" aria-label="Of which year" ref={row}>
        {rack === 'day'
          ? ago.map((each) => (
              <button key={each} type="button" aria-pressed={years === each} onClick={() => setYears(each)} data-explain={`Shows what was in the papers ${each} years ago today.`}>
                {thisYear - each}
              </button>
            ))
          : MAGAZINE_DECADES.map((each) => (
              <button key={each} type="button" aria-pressed={decade === each} onClick={() => setDecade(each)} data-explain={`Shows magazines of the ${each}s.`}>
                {each}s
              </button>
            ))}
      </p>
      <h3>{rack === 'day' ? `${years} years ago today: ${wholeDay(day)}, ${WEEK[new Date(`${day}T12:00:00`).getDay()]}` : `Magazines of the ${decade}s`}</h3>
      {things.length === 0 ? <Waiting busy={list.busy} failed={list.failed ?? 'Nobody kept a paper of this day. Another year has some.'} again={list.again} tall={list.busy} /> : <Fronts things={things} dated={rack === 'magazines'} />}
      {list.more !== null ? (
        <button type="button" className="way-key" onClick={list.more} data-explain="Brings more of them.">
          More
        </button>
      ) : null}
    </>
  );
}
