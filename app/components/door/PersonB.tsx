'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { DYES, PEOPLE, SONGS, type Person } from '../../lib/door/try-people';
import { change } from '../../lib/door/try-store';
import Face, { dyeOf } from './Face';
import KeepSheet from './KeepSheet';
import { InPlace, Lately, NAME_MAX, PictureKey, Song, WORDS_MAX } from './parts';

/**
 * Sketch B: a person is a sleeve in the crate, as large as the page; a thumb sideways goes to the next person, upwards to what they
 * wrote. One's own sleeve is dressed by trying on: a strip runs under the thumb and what lies in its middle is worn at once.
 */
export default function PersonB({ person, mine, kept }: { person: Person; mine: Person | null; kept: boolean }) {
  const all = mine === null ? PEOPLE : [...PEOPLE.slice(0, 2), mine, ...PEOPLE.slice(2)];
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
        {all.map((each) => (each.id === 'me' ? <Mine key="me" person={each} kept={kept} /> : <Sleeve key={each.id} person={each} />))}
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
        <Face of={person} />
        <div className="door-plate">
          <h1 className="door-name">{person.name}</h1>
          {person.words === '' ? null : <p className="door-words">{person.words}</p>}
          {person.song === null ? null : <Song song={person.song} />}
        </div>
      </div>
      <Lately person={person} own={false} />
    </article>
  );
}

function Mine({ person, kept }: { person: Person; kept: boolean }) {
  const [wear, setWear] = useState<'colour' | 'song'>('colour');
  const [keeping, setKeeping] = useState(false);
  return (
    <article className="door-person door-person-b" style={dyeOf(person.dye)} data-door-person="me" data-own>
      <div className="door-front">
        <Face of={person} />
        <div className="door-plate">
          <InPlace value={person.name} empty="YOUR NAME" label="Your name" max={NAME_MAX} className="door-name" big onKeep={(name) => change({ name })} />
          <InPlace value={person.words} empty="Say something" label="Your words" max={WORDS_MAX} className="door-words" onKeep={(words) => change({ words })} />
          <div className="door-wear-words">
            <button type="button" className="door-word" aria-pressed={wear === 'colour'} onClick={() => setWear('colour')} data-door-wear="colour" data-explain="Tries on colours.">
              COLOUR
            </button>
            <button type="button" className="door-word" aria-pressed={wear === 'song'} onClick={() => setWear('song')} data-door-wear="song" data-explain="Tries on songs.">
              SONG
            </button>
            {person.picture === null ? (
              <PictureKey onPicture={(picture) => change({ picture })}>PICTURE</PictureKey>
            ) : (
              <button type="button" className="door-word" onClick={() => change({ picture: null })} data-door-letter data-explain="Shows the first letter of your name instead of a picture.">
                MY LETTER
              </button>
            )}
          </div>
          {wear === 'colour' ? (
            <Strip
              key="colour"
              label="Your colour"
              at={DYES.findIndex((each) => each === person.dye)}
              onWear={(index) => change({ dye: DYES[index] })}
              things={DYES.map((each) => (
                <span key={each} className="door-wear-dye" style={dyeOf(each)}>
                  <span className="sr-only">{each.replace('-', ' ')}</span>
                </span>
              ))}
            />
          ) : (
            <Strip
              key="song"
              label="Your song"
              at={person.song === null ? 0 : person.song + 1}
              onWear={(index) => change({ song: index === 0 ? null : index - 1 })}
              things={['NO SONG', ...SONGS.map((song) => song.title)].map((title) => (
                <span key={title} className="door-wear-song">
                  {title}
                </span>
              ))}
            />
          )}
        </div>
      </div>
      {kept ? null : (
        <button type="button" className="door-keep" onClick={() => setKeeping(true)} data-door-change="keep" data-explain="Gives you a way to be yourself on another phone or computer.">
          <strong>KEEP YOUR PLACE</strong>
          <span>Only this browser knows you so far.</span>
        </button>
      )}
      <Lately person={person} own />
      {keeping ? <KeepSheet way="keep" name={person.name} onClose={() => setKeeping(false)} onDone={() => { change({ kept: true }); setKeeping(false); }} /> : null}
    </article>
  );
}

/** A strip of things to wear: the one in the middle is worn, as soon as it is there. A touch brings one to the middle. */
function Strip({ label, at, things, onWear }: { label: string; at: number; things: readonly React.ReactElement[]; onWear: (index: number) => void }) {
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
    <div ref={strip} className="door-strip" role="group" aria-label={label} onScroll={look} data-door-strip>
      {things.map((thing, index) => (
        <button key={index} type="button" aria-pressed={index === at} onClick={() => middle(index, true)} data-explain="Wears this.">
          {thing}
        </button>
      ))}
    </div>
  );
}
