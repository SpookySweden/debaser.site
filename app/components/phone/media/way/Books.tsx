'use client';

import { useMemo } from 'react';
import { BOOK_SORTS, type BookSort } from '../../../../lib/web/shelf';
import { Waiting } from './Kino';
import Opens from './Opens';
import Pic from './Pic';
import ReadGoOn from './ReadGoOn';
import { yearOf, type Reading } from './readings';
import { useHeld } from './use-held';
import { askShelf, useList } from './use-lists';

/** A book as one chooses it: its name and who wrote it, large; then its own first sentence. */
export function BookRow({ reading, first = false }: { reading: Reading; first?: boolean }) {
  const year = yearOf(reading);
  return (
    <li className="way-book">
      <Opens reading={reading}>
        <Pic thing={reading} first={first} />
        <span>
          <b>{reading.title}</b>
          <i>{[reading.by, year].filter(Boolean).join(' · ')}</i>
        </span>
        {reading.about ? <small>“{reading.about.replace(/^["“”']+|["“”']+$/g, '')}”</small> : null}
      </Opens>
    </li>
  );
}

const centuryOf = (year: number | null) => (year === null ? 0 : year < 1800 ? 1 : Math.floor(year / 50) * 50);
const centuryName = (from: number) => (from === 0 ? 'Who knows when' : from === 1 ? 'Before 1800' : `${from} to ${from + 49}`);

/** Books that open here and now, by what one is in the mood for; any other is found by FIND. */
export default function Books() {
  const [sort, setSort] = useHeld<BookSort>('books', 'loved');
  const [years, setYears] = useHeld('books:years', false);
  const list = useList<Reading>(`books:${sort}`, (page, signal) => askShelf({ of: 'books', sort }, 'book', page, signal), true);
  const ages = useMemo(() => {
    const by = new Map<number, Reading[]>();
    for (const each of list.things) by.set(centuryOf(yearOf(each)), [...(by.get(centuryOf(yearOf(each))) ?? []), each]);
    return [...by].sort((a, b) => b[0] - a[0]);
  }, [list.things]);
  return (
    <>
      <ReadGoOn kind="book" />
      <p className="way-words way-slide" role="group" aria-label="What sort of book">
        {BOOK_SORTS.map((each) => (
          <button key={each.id} type="button" aria-pressed={sort === each.id} onClick={() => setSort(each.id)} data-explain={`Shows ${each.label.toLowerCase()}: the ones most people read first.`}>
            {each.label}
          </button>
        ))}
      </p>
      <p className="way-words way-line">
        <button type="button" className="way-right" aria-pressed={years} onClick={() => setYears(!years)} data-explain="Puts these books in the order of their years, as a wall of covers.">
          By year
        </button>
      </p>
      {list.things.length === 0 ? (
        <Waiting busy={list.busy} failed={list.failed} again={list.again} tall />
      ) : years ? (
        ages.map(([from, those]) => (
          <section key={from}>
            <h3>{centuryName(from)}</h3>
            <div className="way-posters">
              {those.map((each) => (
                <Opens key={each.id} reading={each} label={`Read ${each.title}`}>
                  <Pic thing={each} />
                </Opens>
              ))}
            </div>
          </section>
        ))
      ) : (
        <ul className="way-books">
          {list.things.map((each, n) => (
            <BookRow key={each.id} reading={each} first={n < 6} />
          ))}
        </ul>
      )}
      {list.things.length > 0 && list.busy ? <Waiting busy failed={null} again={list.again} /> : null}
      {list.more !== null ? (
        <button type="button" className="way-key" onClick={list.more} data-explain="Brings more books of this sort.">
          More
        </button>
      ) : null}
    </>
  );
}
