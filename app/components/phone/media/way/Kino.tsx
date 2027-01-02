'use client';

import { useMemo } from 'react';
import Decades from './Decades';
import GoOn from './GoOn';
import Pic from './Pic';
import Row from './Row';
import { firstOf } from './Showing';
import { factsOf, type Watch } from './things';
import { askFilms, useList } from './use-lists';
import { useHeld } from './use-held';
import { useSteady } from './use-steady';
import type { Play } from './WatchView';

type Part = 'movies' | 'shows';
const KINDS: Readonly<Record<Part, string>> = { movies: 'Films', shows: 'Series' };

/** Films and series: covers one flips through, then each with its name, its facts and what it is about. Any touch plays. */
export default function Kino({ today, word, setWord, play }: { today: number; word: string | null; setWord: (word: string | null) => void; play: Play }) {
  const [part, setPart] = useHeld<Part>('kino:part', 'movies');
  const [years, setYears] = useHeld('kino:years', false);
  const list = useList(`kino:${part}`, (page, signal) => askFilms(part, '', page, signal), true);
  const things = useSteady(`kino:${part}`, list.things, false);
  const words = useMemo(() => {
    const count = new Map<string, number>();
    for (const thing of things) for (const each of thing.words) count.set(each, (count.get(each) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).map(([each]) => each);
  }, [things]);
  const fitting = word === null ? things : things.filter((thing) => thing.words.includes(word));
  const start = (thing: Watch) => play(firstOf(thing), fitting);
  const more = list.more === null ? null : (
    <button type="button" className="way-key" onClick={list.more} data-explain="Brings the next twenty of this list.">
      More
    </button>
  );

  return (
    <>
      <GoOn kinds={['film', 'show']} today={today} play={play} />
      <p className="way-words way-line" role="group" aria-label="Films or series, and in what order">
        {(['movies', 'shows'] as const).map((each) => (
          <button key={each} type="button" aria-pressed={part === each} onClick={() => setPart(each)} data-explain={each === 'movies' ? 'Shows only films in this list.' : 'Shows only series in this list.'}>
            {KINDS[each]}
          </button>
        ))}
        <button type="button" className="way-right" aria-pressed={years} onClick={() => setYears(!years)} data-explain="Shows films and series of ten years at a time, as a wall of covers. Touch it again for what many watch now.">
          By year
        </button>
      </p>
      {years ? <Decades part={part} onPlay={(thing, among) => play(firstOf(thing), among)} /> : null}
      {!years && words.length > 1 ? (
        <p className="way-words way-slide" role="group" aria-label="Of what sort">
          {word !== null && !words.includes(word) ? (
            <button type="button" aria-pressed onClick={() => setWord(null)} data-explain="Lets go of this word: everything comes back.">
              {word}
            </button>
          ) : null}
          {words.map((each) => (
            <button key={each} type="button" aria-pressed={word === each} onClick={() => setWord(word === each ? null : each)} data-explain="Shows only what is of this sort. Touch it again and everything comes back.">
              {each}
            </button>
          ))}
        </p>
      ) : null}
      {years ? null : things.length === 0 ? (
        <Waiting busy={list.busy} failed={list.failed} again={list.again} tall />
      ) : (
        <>
          {word === null ? (
            <div className="way-flip" role="group" aria-label="What many watch now">
              {things.slice(0, 10).map((thing, index) => (
                <button key={thing.id} type="button" onClick={() => start(thing)} aria-label={`Play ${thing.title}. ${factsOf(thing, today)}`} data-explain="Plays this at once, at the top of the screen.">
                  <Pic thing={thing} width={342} first={index < 2} />
                  <b>{thing.title}</b>
                  <i>{factsOf(thing, today)}</i>
                </button>
              ))}
            </div>
          ) : null}
          <ul className="way-list">
            {(word === null ? fitting.slice(10) : fitting).map((thing) => (
              <Row key={thing.id} thing={thing} today={today} told={false} onPlay={() => start(thing)} />
            ))}
          </ul>
          {fitting.length === 0 ? <p className="way-none">None of this sort among the first {things.length}. MORE looks further.</p> : null}
        </>
      )}
      {!years && things.length > 0 ? (list.busy ? <Waiting busy failed={null} again={list.again} /> : more) : null}
    </>
  );
}

/** While a list is on its way its room is there already, in the list's own shape; what failed says so, with a way to try again. */
export function Waiting({ busy, failed, again, tall = false }: { busy: boolean; failed: string | null; again: () => void; tall?: boolean }) {
  if (busy)
    return (
      <div className="way-waiting" data-tall={tall || undefined} role="status">
        <span className="sr-only">The list is coming.</span>
      </div>
    );
  return (
    <div className="way-none" role="alert">
      <p>{failed ?? 'Nothing here.'}</p>
      <button type="button" className="way-key" onClick={again} data-explain="Asks for this list again.">
        Try again
      </button>
    </div>
  );
}
