'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { feelNotch } from '../../../../lib/disc/feel';
import { ALL, factsOf, inPart, like, openedBefore, PLACES, playingFirst, shuffled, startsAtOnce, type Part, type Thing } from './data';
import { actOf, Cover, Foot, Screen, useOpen, useSteps, useStill } from './shared';

/** One thing standing in the crate: a sleeve, or the divider before a run of them. */
type Card = { key: string; section: number; label: string; thing: Thing | null };
type Crate = { name: string | null; cards: Card[] };
type Place = { crates: Crate[]; at: number[] };

/** How far a thumb moves to bring the next one to the front. */
const STEP = 92;
const AHEAD = 9;
const PER = 16;

const has = (...words: string[]) => (thing: Thing) => thing.words.some((word) => words.includes(word));
/** The dividers, as a person would write them. Each is held by what we really know (DESIGN.md has the counts). */
const DIVIDERS: readonly { label: string; fits: (thing: Thing) => boolean }[] = [
  { label: 'A film tonight', fits: (thing) => thing.kind === 'film' },
  { label: 'Short ones', fits: (thing) => thing.minutes !== undefined && thing.minutes <= 20 },
  { label: 'Live now', fits: (thing) => thing.kind === 'live' },
  { label: 'To laugh', fits: has('comedy', 'sitcom', 'humor') },
  { label: 'Music', fits: (thing) => thing.kind === 'music' },
  { label: 'A whole show', fits: (thing) => thing.kind === 'show' },
  { label: "Today's news", fits: (thing) => thing.kind === 'news' },
  { label: 'Crime and mystery', fits: has('crime', 'mystery', 'detectives', 'suspense', 'thriller', 'spies') },
  { label: 'Old radio', fits: (thing) => thing.kind === 'talk' },
  { label: 'Space', fits: has('space', 'science fiction') },
  { label: 'Silent films', fits: has('silent films') },
  { label: 'To read', fits: (thing) => thing.kind === 'read' },
  { label: 'Cartoons', fits: has('animation', 'cartoons') },
  { label: 'Pictures', fits: (thing) => thing.kind === 'picture' },
  { label: 'Old books', fits: (thing) => thing.kind === 'book' },
  { label: 'True stories', fits: has('documentary', 'history') },
  { label: 'Home movies', fits: has('home movies') },
];

function stood(runs: readonly { label: string; things: readonly Thing[] }[], name: string | null, bare = false): Crate {
  const cards: Card[] = [];
  runs.forEach(({ label, things }, section) => {
    if (!(bare && section === 0)) cards.push({ key: `d:${label}`, section, label, thing: null });
    for (const thing of things) cards.push({ key: `${section}:${thing.id}`, section, label, thing });
  });
  return { name, cards };
}

function firstCrate(part: Part): Crate {
  const among = playingFirst(shuffled(ALL.filter((thing) => inPart(thing, part))));
  const used = new Set<string>();
  const take = (fits: (thing: Thing) => boolean) => {
    const things = among.filter((thing) => !used.has(thing.id) && fits(thing)).slice(0, PER);
    for (const thing of things) used.add(thing.id);
    return things;
  };
  const before = openedBefore().filter((thing) => inPart(thing, part));
  const runs = DIVIDERS.map(({ label, fits }) => ({ label, things: take(fits) })).filter((run) => run.things.length >= 3);
  // (Something to look at stands in front at once: the first run needs no divider.)
  return stood(before.length > 0 ? [{ label: 'Go on with', things: before }, ...runs] : runs, null, true);
}

function crateLike(thing: Thing): Crate {
  const near = like(thing);
  const used = new Set<string>();
  const take = (from: readonly Thing[], most: number) => {
    const things = from.filter((each) => !used.has(each.id)).slice(0, most);
    for (const each of things) used.add(each.id);
    return things;
  };
  const nearest = take(near, 8);
  const runs = thing.words.map((word) => ({ label: word[0].toUpperCase() + word.slice(1), things: take(near.filter(has(word)), PER) }));
  if (thing.year !== undefined) {
    const decade = Math.floor(thing.year / 10) * 10;
    runs.push({ label: `The ${decade}s`, things: take(shuffled(ALL.filter((each) => each.id !== thing.id && each.year !== undefined && Math.floor(each.year / 10) * 10 === decade)), PER) });
  }
  return stood([{ label: 'Nearest', things: [thing, ...nearest] }, ...runs.filter((run) => run.things.length > 1)], thing.title, true);
}

/** How high the sleeves behind rise over the front one: less on a low screen (`--try-front` in try.css is the same rule). */
const rise = (tall: number) => Math.min(232, tall * 0.29);
/** Where a card stands that is `d` cards behind the front one: up, back, smaller, ever closer together. */
const lift = (d: number, high: number) => -high * (1 - Math.exp(-d / 4.6));
function pose(d: number, high: number): { transform: string; opacity: string } {
  if (d >= 0) return { transform: `translate3d(0, ${lift(d, high).toFixed(2)}px, 0) scale(${(1 - 0.2 * (1 - Math.exp(-d / 6))).toFixed(4)})`, opacity: '1' };
  const gone = Math.min(1, -d);
  return { transform: `perspective(900px) translate3d(0, ${(gone * 210).toFixed(2)}px, 0) rotateX(${(-gone * 74).toFixed(2)}deg)`, opacity: gone > 0.8 ? String(((1 - gone) * 5).toFixed(3)) : '1' };
}

const Standing = memo(function Standing({ card, index, near, onPress, refer }: { card: Card; index: number; near: boolean; onPress: (index: number) => void; refer: (index: number, element: HTMLButtonElement | null) => void }) {
  const { thing } = card;
  return (
    <button
      ref={(element) => refer(index, element)}
      type="button"
      className={thing === null ? 'try-divider' : 'try-stand'}
      data-tab={card.section % 3}
      data-starts={(thing !== null && startsAtOnce(thing)) || undefined}
      style={{ zIndex: 1000 - index }}
      tabIndex={near || thing === null ? 0 : -1}
      aria-hidden={!near && thing !== null ? true : undefined}
      aria-label={thing === null ? `Go to ${card.label}` : near ? `${actOf(thing)} ${thing.title}` : thing.title}
      onClick={() => onPress(index)}
      data-explain={thing === null ? `Brings ${card.label} to the front.` : near ? 'Plays or opens this. The crate stays where it is.' : 'Brings this to the front.'}
    >
      {thing === null ? (
        <span className="try-tab">{card.label}</span>
      ) : (
        <>
          <Cover thing={thing} eager />
          {near ? <span className="try-act">{actOf(thing)}</span> : null}
        </>
      )}
    </button>
  );
});

/**
 * C. THE CRATE. Everything stands in one long crate of sleeves, as in a record shop. A thumb riffles through it; written
 * dividers stand up between them, seen from afar, and a tap on one brings it to the front. Pulling a sleeve out to the
 * side opens the crate of what is most like it.
 */
export default function TryCrate({ part }: { part: Part }) {
  const key = `c:${part}`;
  const [place, setPlace] = useState<Place>(() => (PLACES.get(key) as Place | undefined) ?? { crates: [firstCrate(part)], at: [0] });
  const crate = place.crates[place.crates.length - 1];
  const [front, setFront] = useState(() => Math.round(place.at[place.at.length - 1]));
  const still = useStill();
  const roll = useRef<HTMLDivElement>(null);
  const stood_ = useRef(new Map<number, HTMLButtonElement>());
  const at = useRef(place.at[place.at.length - 1]);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; side: boolean } | null>(null);
  const swallow = useRef(false);
  const { on, open, close } = useOpen();
  const [finding, setFinding] = useState(false);
  const high = useRef(232);
  const count = crate.cards.length;

  const lay = useCallback(() => {
    for (const [index, element] of stood_.current) {
      const d = index - at.current;
      const { transform, opacity } = pose(d, high.current);
      const dx = drag.current?.side === true && Math.abs(d) < 0.5 ? drag.current.dx : 0;
      element.style.transform = dx === 0 ? transform : `translate3d(${dx}px, 0, 0) rotate(${(dx / 40).toFixed(2)}deg) ${transform}`;
      element.style.opacity = opacity;
      element.style.visibility = d < -1.02 ? 'hidden' : 'visible';
    }
  }, []);
  const refer = useCallback((index: number, element: HTMLButtonElement | null) => {
    if (element === null) stood_.current.delete(index);
    else stood_.current.set(index, element);
  }, []);
  useLayoutEffect(lay);
  useLayoutEffect(() => {
    const element = roll.current;
    if (element === null) return;
    const size = () => {
      high.current = rise(element.clientHeight);
      lay();
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(element);
    return () => resize.disconnect();
  }, [lay]);

  useLayoutEffect(() => {
    roll.current?.scrollTo({ top: place.at[place.at.length - 1] * STEP, behavior: 'instant' });
  }, [place]);

  const scrolled = () => {
    const element = roll.current;
    if (element === null) return;
    at.current = element.scrollTop / STEP;
    lay();
    const next = Math.min(count - 1, Math.max(0, Math.round(at.current)));
    if (next === front) return;
    const passed = crate.cards[next].thing === null;
    feelNotch(passed ? 'land' : 'tick', 6);
    PLACES.set(key, { ...place, at: [...place.at.slice(0, -1), next] });
    setFront(next);
  };

  const put = useCallback((next: Place) => {
    PLACES.set(key, next);
    at.current = next.at[next.at.length - 1];
    setFront(at.current);
    setPlace(next);
  }, [key]);
  const goTo = useCallback((index: number) => roll.current?.scrollTo({ top: index * STEP, behavior: still ? 'instant' : 'smooth' }), [still]);

  // (The same function at every draw, so that a passing sleeve draws only itself anew, not all that stand behind it.)
  const opens = useRef(open);
  useEffect(() => {
    opens.current = open;
  });
  const press = useCallback((index: number) => {
    if (swallow.current) {
      swallow.current = false;
      return;
    }
    const card = crate.cards[index];
    // A divider brings what stands right behind it: nobody asks for the divider itself.
    if (card.thing === null) goTo(index + 1);
    else if (index === Math.round(at.current)) opens.current(card.thing);
    else goTo(index);
  }, [crate, goTo]);

  const card = crate.cards[front];
  const thing = card.thing ?? crate.cards[front + 1]?.thing ?? null;
  const more = useCallback(() => {
    if (thing === null) return;
    feelNotch('land', 6);
    put({ crates: [...place.crates, crateLike(thing)], at: [...place.at.slice(0, -1), front, 0] });
  }, [thing, put, place, front]);
  const back = useCallback(() => {
    if (place.crates.length < 2) return;
    feelNotch('tick', 6);
    put({ crates: place.crates.slice(0, -1), at: place.at.slice(0, -1) });
  }, [place, put]);
  const pane = useSteps(place.crates.length - 1 + (on === null ? 0 : 1) + (finding ? 1 : 0), () => (finding ? setFinding(false) : on !== null ? close() : back()));
  const pick = (found: Thing) => {
    const index = crate.cards.findIndex((each) => each.thing?.id === found.id);
    if (index >= 0) put({ ...place, at: [...place.at.slice(0, -1), index] });
    else put({ crates: [...place.crates, crateLike(found)], at: [...place.at.slice(0, -1), front, 0] });
  };

  // Out to the side: more like it. The other way: back to the crate it came from.
  useEffect(() => {
    const element = roll.current;
    if (element === null) return;
    const down = (event: PointerEvent) => {
      swallow.current = false;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, side: false };
    };
    const move = (event: PointerEvent) => {
      const held = drag.current;
      if (held === null || held.id !== event.pointerId) return;
      held.dx = event.clientX - held.x;
      if (!held.side && Math.abs(held.dx) > 10 && Math.abs(held.dx) > Math.abs(event.clientY - held.y) * 1.2) held.side = true;
      if (held.side) lay();
    };
    const up = (event: PointerEvent) => {
      const held = drag.current;
      drag.current = null;
      if (held === null || held.id !== event.pointerId || !held.side) return;
      swallow.current = true;
      window.setTimeout(() => {
        swallow.current = false;
      }, 60);
      if (event.type === 'pointerup' && held.dx < -70) more();
      else if (event.type === 'pointerup' && held.dx > 70) back();
      lay();
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
    };
  }, [lay, more, back]);

  // What is drawn: the one in front, what just fell, those behind it, and the next dividers however far off.
  const shown = useMemo(() => {
    const near = crate.cards.map((_, index) => index).filter((index) => index >= front - 2 && index <= front + AHEAD);
    const far = crate.cards.map((each, index) => (each.thing === null && index > front + AHEAD ? index : -1)).filter((index) => index >= 0).slice(0, 3);
    return { near, far };
  }, [crate, front]);

  return (
    <div className="try try-crate">
      <Foot up={finding} setUp={setFinding} onPick={pick}>
        {crate.name === null ? (
          <p className="try-where">{card.label}</p>
        ) : (
          <button type="button" className="try-held" onClick={back} aria-label={`Like ${crate.name}. Back to the crate before`} data-explain="Goes back to the crate you came from.">
            <span>Like {crate.name}</span>
            <i>back</i>
          </button>
        )}
      </Foot>
      <nav className="try-far" aria-label="Further back in the crate">
        {[...shown.far].reverse().map((index) => (
          <button key={crate.cards[index].key} type="button" data-tab={crate.cards[index].section % 3} onClick={() => goTo(index + 1)} data-explain={`Brings ${crate.cards[index].label} to the front.`}>
            {crate.cards[index].label}
          </button>
        ))}
      </nav>
      <div
        ref={roll}
        className="try-riffle"
        data-scroll-pane={pane}
        onScroll={scrolled}
        onKeyDown={(event) => {
          const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
          if (by !== 0) {
            event.preventDefault();
            goTo(Math.min(count - 1, Math.max(0, front + by)));
          } else if (event.key === 'ArrowLeft') more();
          else if (event.key === 'ArrowRight') back();
        }}
        tabIndex={0}
        aria-label="The crate: up and down goes through it"
      >
        <div className="try-stage">
          {shown.near.map((index) => (
            <Standing key={`${place.crates.length}:${crate.cards[index].key}`} card={crate.cards[index]} index={index} near={index === front} onPress={press} refer={refer} />
          ))}
        </div>
        <div aria-hidden="true">
          {crate.cards.map((each) => (
            <div key={each.key} className="try-step" style={{ height: STEP }} />
          ))}
        </div>
      </div>
      {thing === null ? null : (
        <div className="try-under">
          <h2>{thing.title}</h2>
          <p>{factsOf(thing)}</p>
          <button type="button" onClick={more} data-explain="Opens the crate of what is most like this. Pulling it to the left does the same.">
            pull it out: more like it
          </button>
        </div>
      )}
      <p role="status" className="sr-only">
        {thing === null ? '' : `${card.label}: ${thing.title}`}
      </p>
      {on === null ? null : <Screen thing={on} onClose={close} />}
    </div>
  );
}
