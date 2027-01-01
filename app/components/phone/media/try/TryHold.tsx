'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { feelNotch } from '../../../../lib/disc/feel';
import { ALL, inPart, KIND_WORDS, lengthWords, like, mixed, PLACES, playingFirst, startsAtOnce, type Part, type Thing } from './data';
import { actOf, Cover, Foot, Screen, useOpen, useSteps } from './shared';

/** A word of a thing that can be held: everything after it then has it too. */
type Held = { label: string; fits: (thing: Thing) => boolean };

function wordsOf(thing: Thing): Held[][] {
  const kind = KIND_WORDS[thing.kind].one;
  const first: Held[] = [{ label: kind, fits: (other) => other.kind === thing.kind }];
  if (thing.year !== undefined && thing.kind !== 'live' && thing.kind !== 'news') {
    const decade = Math.floor(thing.year / 10) * 10;
    first.push({ label: `the ${decade}s`, fits: (other) => other.year !== undefined && Math.floor(other.year / 10) * 10 === decade });
  }
  if (thing.minutes !== undefined) {
    const { minutes } = thing;
    first.push({ label: lengthWords(minutes), fits: (other) => other.minutes !== undefined && other.minutes >= minutes * 0.7 && other.minutes <= minutes * 1.3 });
  }
  const then: Held[] = thing.words.filter((word) => word !== kind && !(thing.kind === 'news' && word === "today's news")).slice(0, 3).map((word) => ({ label: word, fits: (other) => other.words.includes(word) }));
  if (thing.language !== undefined) then.push({ label: thing.language, fits: (other) => other.language === thing.language });
  if (thing.maker !== undefined && then.length < 3) then.push({ label: thing.maker, fits: (other) => other.maker === thing.maker });
  return [first, then].filter((line) => line.length > 0);
}

type Place = { list: Thing[]; at: number; held: string | null; before: { list: Thing[]; at: number } | null; /** Counts up with every other list. */ n: number };

/**
 * A. HOLD A WORD. One thing at a time, as large as the page; a flick brings the next, always of another sort. What it is
 * stands under it in plain words, and each of those words can be held: then everything that follows has it. There is no
 * filter to set: one points at what one likes about this.
 */
export default function TryHold({ part }: { part: Part }) {
  const key = `a:${part}`;
  const among = useMemo(() => ALL.filter((thing) => inPart(thing, part)), [part]);
  const [place, setPlace] = useState<Place>(() => (PLACES.get(key) as Place | undefined) ?? { list: playingFirst(mixed(among)), at: 0, held: null, before: null, n: 0 });
  const [near, setNear] = useState(place.at);
  const roll = useRef<HTMLDivElement>(null);
  const at = useRef(place.at);
  const { on, open, close } = useOpen();
  const [finding, setFinding] = useState(false);

  // (The list changed under the thing one looks at: it stays exactly where it is.)
  useLayoutEffect(() => {
    const element = roll.current;
    if (element === null) return;
    element.scrollTo({ top: place.at * (element.firstElementChild?.clientHeight ?? 0), behavior: 'instant' });
    at.current = place.at;
  }, [place]);

  const scrolled = () => {
    const element = roll.current;
    const tall = element?.firstElementChild?.clientHeight ?? 0;
    if (element === null || tall === 0) return;
    const next = Math.round(element.scrollTop / tall);
    if (next === at.current) return;
    at.current = next;
    PLACES.set(key, { ...place, at: next });
    feelNotch('tick', 4);
    setNear(next);
  };

  const put = (to: Omit<Place, 'n'>) => {
    const next = { ...to, n: place.n + 1 };
    PLACES.set(key, next);
    at.current = next.at;
    setNear(next.at);
    setPlace(next);
  };
  const hold = (thing: Thing, word: Held) => {
    feelNotch('land', 4);
    const others = like(thing, ALL).filter(word.fits);
    const known = new Set([thing.id, ...others.map((each) => each.id)]);
    const rest = mixed(ALL.filter((each) => word.fits(each) && !known.has(each.id)));
    put({ list: [thing, ...others, ...rest], at: 0, held: word.label, before: place.before ?? { list: place.list, at: at.current } });
  };
  /** Let go: the thing one is at stays, and round it is again what was there before. */
  const letGo = () => {
    const before = place.before;
    if (before === null) return;
    feelNotch('tick', 4);
    const here = place.list[at.current];
    const list = before.list.filter((each) => each.id !== here.id);
    const to = Math.min(list.length, before.at + (before.list[before.at]?.id === here.id ? 0 : 1));
    put({ list: [...list.slice(0, to), here, ...list.slice(to)], at: to, held: null, before: null });
  };
  const pane = useSteps((place.held === null ? 0 : 1) + (on === null ? 0 : 1) + (finding ? 1 : 0), () => (finding ? setFinding(false) : on !== null ? close() : letGo()));
  const pick = (thing: Thing) => {
    const list = place.list.filter((each) => each.id !== thing.id);
    const to = Math.min(at.current + 1, list.length);
    put({ ...place, list: [...list.slice(0, to), thing, ...list.slice(to)], at: to });
  };

  return (
    <div className="try try-hold">
      <Foot up={finding} setUp={setFinding} onPick={pick}>
        {place.held === null ? (
          <p className="try-where">Touch a word for more</p>
        ) : (
          <button type="button" className="try-held" onClick={letGo} aria-label={`Only ${place.held}. Let go of it`} data-explain="Lets go of this word: everything comes back.">
            <span>{place.held}</span>
            <i>let go</i>
          </button>
        )}
      </Foot>
      {/* (Another list is another roll: one that snaps goes back to what it last stood at when things are put in before it.) */}
      <div key={place.n} ref={roll} className="try-roll" data-scroll-pane={pane} onScroll={scrolled} tabIndex={0} aria-label="One thing after another">
        {place.list.slice(0, 400).map((thing, index) => (
          <article key={thing.id} className="try-one" data-starts={startsAtOnce(thing) || undefined} aria-label={thing.title} inert={index !== near}>
            {Math.abs(index - near) > 2 ? null : (
              <>
                <button type="button" className="try-one-pic" onClick={() => open(thing)} aria-label={`${actOf(thing)} ${thing.title}`} data-explain="Plays or opens this. What you were looking at stays where it is." data-tall={thing.h !== undefined && thing.w !== undefined && thing.h > thing.w * 1.15 ? true : undefined}>
                  {thing.pic === undefined ? null : (
                    <span className="try-one-field" aria-hidden="true">
                      <Cover thing={thing} eager />
                    </span>
                  )}
                  <Cover thing={thing} eager whole />
                  <span className="try-act">{actOf(thing)}</span>
                </button>
                <h2>{thing.title}</h2>
                <div className="try-words">
                  {wordsOf(thing).map((line, row) => (
                    <p key={row}>
                      {line.map((word) => (
                        <button key={word.label} type="button" aria-pressed={place.held === word.label} onClick={() => (place.held === word.label ? letGo() : hold(thing, word))} aria-label={`More that is ${word.label}`} data-explain={`Holds on to this: what follows is ${word.label} too.`}>
                          {word.label}
                        </button>
                      ))}
                    </p>
                  ))}
                </div>
              </>
            )}
          </article>
        ))}
      </div>
      {on === null ? null : <Screen thing={on} onClose={close} />}
    </div>
  );
}
