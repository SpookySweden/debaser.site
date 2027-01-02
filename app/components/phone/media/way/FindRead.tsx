'use client';

import { useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { matchesSearch, searchWords } from '../../../../lib/web/search';
import { useBrief } from '../../../../lib/web/use-brief';
import { BookRow } from './Books';
import { EssayRow } from './Essays';
import FindLine, { useTyped } from './FindLine';
import { keptNow, keptOnServer, subscribeKept } from './kept';
import { Waiting } from './Kino';
import Opens from './Opens';
import { Fronts } from './Papers';
import { agoWords, nearness, ofBrief, type Reading } from './readings';
import type { ReadPart } from './ReadView';
import { askBooks, askShelf, useList } from './use-lists';

const ASKED: Readonly<Record<ReadPart, string>> = { news: 'In the news', essays: 'An essay', books: 'A book or a writer', papers: 'An old paper' };
const NAMES: Readonly<Record<ReadPart, string>> = { news: 'News', essays: 'Essays', books: 'Books', papers: 'Old papers' };
const ORDER: readonly ReadPart[] = ['books', 'news', 'essays', 'papers'];
/** So many of each of the other parts stand under what one looks for. */
const FEW = 4;

/** FIND behind READ: all there is to read, the part one is in first and whole, a few of each other below it. */
export default function FindRead({ part, today, had, onTyped }: { part: ReadPart; today: number; /** What was typed when one left for the reader. */ had: string; onTyped: (typed: string) => void }) {
  const { typed, setTyped, words, coming } = useTyped(had);
  const { opened } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const rows = useBrief(true);
  const books = useList<Reading>(words === '' ? null : `find:books:${words}`, (page, signal) => askBooks(words, page, signal));
  const papers = useList<Reading>(words === '' ? null : `find:papers:${words}`, (page, signal) => askShelf({ of: 'papers', q: words }, 'paper', page, signal));
  const brief = useMemo(() => {
    const wanted = searchWords(words);
    if (wanted === null || rows === null) return [];
    return rows.filter(({ item }) => matchesSearch(item.outlet ? { ...item, tags: [...(item.tags ?? []), item.outlet] } : item, wanted)).map(ofBrief).filter((each): each is Reading => each !== null);
  }, [rows, words]);
  const named = useMemo(() => books.things.map((each, at) => ({ each, at, near: nearness(each.title, words) })).sort((a, b) => a.near - b.near || a.at - b.at).map(({ each }) => each), [books.things, words]);
  const was = new Set(opened.map((each) => each.thing.id));
  const found: Readonly<Record<ReadPart, { things: readonly Reading[]; busy: boolean; failed: string | null }>> = {
    news: { things: brief.filter((each) => each.kind === 'news'), busy: rows === null, failed: null },
    essays: { things: brief.filter((each) => each.kind === 'essay'), busy: rows === null, failed: null },
    books: { things: named, busy: books.busy, failed: books.failed },
    papers: { things: papers.things, busy: papers.busy, failed: papers.failed },
  };
  const drawn: Readonly<Record<ReadPart, (things: readonly Reading[]) => ReactNode>> = {
    books: (things) => <ul className="way-books">{things.map((each, n) => <BookRow key={each.id} reading={each} first={n < 3} />)}</ul>,
    essays: (things) => <ul className="way-essays">{things.map((each) => <EssayRow key={each.id} reading={each} was={was.has(each.id)} />)}</ul>,
    papers: (things) => <Fronts things={things} dated />,
    news: (things) => (
      <ul className="way-news">
        {things.map((each) => (
          <li key={each.id} data-was={was.has(each.id) || undefined}>
            <Opens reading={each}>
              <b>{each.title}</b>
              <i>
                {each.from} · {agoWords(each.since ?? '', today)}
              </i>
            </Opens>
          </li>
        ))}
      </ul>
    ),
  };
  const first = found[part];
  const others = ORDER.filter((each) => each !== part && found[each].things.length > 0);
  const more = part === 'books' ? books.more : part === 'papers' ? papers.more : null;
  // (Nothing here: whether there is anything at all is known when the others have answered too.)
  const waits = coming || first.busy || (first.failed === null && others.length === 0 && ORDER.some((each) => found[each].busy));
  const count = ORDER.reduce((sum, each) => sum + found[each].things.length, 0);

  return (
    <section className="way-find" aria-label="Find something to read">
      <FindLine asked={ASKED[part]} typed={typed} onTyped={(now) => (setTyped(now), onTyped(now))} />
      <div className="way-find-found">
        <p role="status" className="sr-only">
          {words === '' ? '' : waits ? 'Looking' : `${count} found`}
        </p>
        {words === '' && !coming ? null : (
          <>
            {first.things.length > 0 && !coming ? (
              drawn[part](first.things)
            ) : others.length > 0 && !coming && !first.busy && first.failed === null ? (
              <p className="way-find-not">Nothing in {NAMES[part].toLowerCase()}, but here:</p>
            ) : (
              <Waiting busy={waits} failed={first.failed ?? `Nothing in ${NAMES[part].toLowerCase()} by “${words}”.`} again={part === 'papers' ? papers.again : books.again} />
            )}
            {more !== null ? (
              <button type="button" className="way-key" onClick={more} data-explain="Brings more of what was found.">
                More
              </button>
            ) : null}
            {coming || first.busy
              ? null
              : others.map((each) => (
                  <section key={each} aria-label={NAMES[each]}>
                    <h3>{NAMES[each]}</h3>
                    {drawn[each](found[each].things.slice(0, FEW))}
                  </section>
                ))}
          </>
        )}
      </div>
    </section>
  );
}
