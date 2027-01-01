'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { PEOPLE, type Person } from '../../lib/door/try-people';
import { change, DYES } from '../../lib/door/try-store';
import DoorSheet from './DoorSheet';
import Face, { dyeOf } from './Face';
import { FaceLookUp, SongLookUp } from './LookUp';
import { InPlace, Lately, NAME_MAX, SongOf, WORDS_MAX } from './parts';

/**
 * Sketch B: a person is a sleeve in the crate, as large as the page; a thumb sideways goes to the next person, upwards to what they
 * wrote. One's own sleeve is dressed by trying on: a strip of colours runs under the thumb and the middle one is worn at once; faces
 * and songs are riffled through as on the way in.
 */
export default function PersonB({ person, mine, others = false }: { person: Person; mine: Person | null; /** One's own page as everybody else sees it. */ others?: boolean }) {
  // (Somebody who is really here lies alone: the made-up people are no neighbours of theirs.)
  const all = person.real ? [person] : mine === null ? PEOPLE : [...PEOPLE.slice(0, 2), mine, ...PEOPLE.slice(2)];
  const crate = useRef<HTMLDivElement>(null);
  const [first] = useState(person.id);
  useLayoutEffect(() => {
    const on = crate.current;
    const at = on?.querySelector<HTMLElement>(`[data-door-person="${first}"]`);
    if (on !== null && at !== null && at !== undefined) on.scrollLeft = at.offsetLeft - (on.clientWidth - at.offsetWidth) / 2;
  }, [first]);
  const step = (by: number) => crate.current?.scrollBy({ left: by * (crate.current.querySelector<HTMLElement>('.door-person-b')?.offsetWidth ?? 0), behavior: 'smooth' });
  return (
    <div className="door-people-at">
      <div ref={crate} className="door-people" data-door-people>
        {all.map((each) => (each.id === 'me' && !others ? <Mine key="me" person={each} /> : <Sleeve key={each.id} person={each} />))}
      </div>
      <div className="door-steps">
        <button type="button" className="door-word" onClick={() => step(-1)} data-explain="Goes to the person before.">
          BEFORE
        </button>
        <button type="button" className="door-word" onClick={() => step(1)} data-explain="Goes to the next person.">
          NEXT
        </button>
      </div>
    </div>
  );
}

function Sleeve({ person }: { person: Person }) {
  return (
    <article className="door-person door-person-b" style={dyeOf(person.dye)} data-door-person={person.id}>
      <div className="door-front">
        <Face of={person} large />
        <div className="door-plate">
          <h1 className="door-name">{person.name}</h1>
          {person.words === '' ? null : <p className="door-words">{person.words}</p>}
          {person.song === null ? null : <SongOf song={person.song} />}
        </div>
      </div>
      <Lately person={person} own={false} />
    </article>
  );
}

function Mine({ person }: { person: Person }) {
  const [open, setOpen] = useState<'face' | 'song' | null>(null);
  const shut = () => setOpen(null);
  return (
    <article className="door-person door-person-b" style={dyeOf(person.dye)} data-door-person="me" data-own>
      <div className="door-front">
        <button type="button" className="door-front-face" onClick={() => setOpen('face')} aria-label="Your face: change it" data-door-change="face" data-explain="Riffles through other faces.">
          <Face of={person} large />
          <span className="door-touch">ANOTHER FACE</span>
        </button>
        <div className="door-plate">
          <InPlace value={person.name} empty="YOUR NAME" label="Your name" max={NAME_MAX} className="door-name" big onKeep={(name) => change({ name })} />
          <InPlace value={person.words} empty="Say something" label="Your words" max={WORDS_MAX} className="door-words" onKeep={(words) => change({ words })} />
          {person.song === null ? null : <SongOf song={person.song} />}
          <button type="button" className="door-dotted" onClick={() => setOpen('song')} data-door-change="song" data-explain="Riffles through other songs.">
            ANOTHER SONG
          </button>
          <Strip at={DYES.findIndex((each) => each === person.dye)} onWear={(index) => change({ dye: DYES[index] })} />
        </div>
      </div>
      <Lately person={person} own />
      {open === 'face' ? (
        <DoorSheet title="YOUR FACE" onClose={shut}>
          <FaceLookUp how="riffle" taken={person.picture} onTake={(picture) => change({ picture })} />
        </DoorSheet>
      ) : null}
      {open === 'song' ? (
        <DoorSheet title="YOUR SONG" onClose={shut}>
          <SongLookUp how="riffle" taken={person.song} onTake={(song) => change({ song })} />
        </DoorSheet>
      ) : null}
    </article>
  );
}

/** A strip of colours to wear: the one in the middle is worn, as soon as it is there. A touch brings one to the middle. */
function Strip({ at, onWear }: { at: number; onWear: (index: number) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const [first] = useState(Math.max(0, at));
  const worn = useRef(first);
  const middle = (index: number, smooth: boolean) => {
    const on = strip.current;
    const thing = on?.children[index] as HTMLElement | undefined;
    if (on !== null && thing !== undefined) on.scrollTo({ left: thing.offsetLeft - (on.clientWidth - thing.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' });
  };
  useLayoutEffect(() => middle(first, false), [first]);
  const look = () => {
    const on = strip.current;
    if (on === null) return;
    const centre = on.scrollLeft + on.clientWidth / 2;
    const gaps = [...on.children].map((each) => Math.abs((each as HTMLElement).offsetLeft + (each as HTMLElement).offsetWidth / 2 - centre));
    const near = gaps.indexOf(Math.min(...gaps));
    if (near === worn.current) return;
    worn.current = near;
    onWear(near);
  };
  return (
    <div ref={strip} className="door-strip" role="group" aria-label="Your colour" onScroll={look} data-door-strip>
      {DYES.map((each, index) => (
        <button key={each} type="button" aria-label={each.replace('-', ' ')} aria-pressed={index === at} onClick={() => middle(index, true)} data-explain="Makes this your colour, at once.">
          <span className="door-wear-dye" style={dyeOf(each)} />
        </button>
      ))}
    </div>
  );
}
