'use client';

import { useEffect, useRef, useState } from 'react';
import { hush } from '../../lib/door/hear';
import { NAME_MAX, PEOPLE, type Person } from '../../lib/door/try-people';
import { comeIn, DYES, dyeFor, walk } from '../../lib/door/try-store';
import Face, { dyeOf } from './Face';
import BackSheet from './BackSheet';
import { FaceLookUp, SongLookUp } from './LookUp';
import { stillAsked, useSeenHeight } from './use-door';
import { ASKS, Keys, NotNow, useStepBack, useWalk, Waits, WalkHead, WalkKey } from './walk';

/**
 * Sketch B, THE CRATE. Everybody here is a sleeve in one crate, and one sleeve is empty. One writes one's name on it, then riffles
 * through faces and songs as through sleeves: one large at a time, and the one a thumb brings to the middle is one's own.
 */
const IN_MS = 620;

export default function DoorB({ phone, onAway, onIn }: { phone: boolean; /** The last step is done. */ onIn: () => void; /** Back to the page one was reading, where there is one. */ onAway?: () => void }) {
  const { draft, step, name, taken, ready, at, on } = useWalk();
  const over = useStepBack(at, onAway !== undefined);
  const seen = useSeenHeight();
  const [back, setBack] = useState(false);
  const [going, setGoing] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const half = Math.ceil(PEOPLE.length / 2);
  const dye = dyeFor(name);

  // The empty sleeve lies in the middle, a piece of its neighbours at each side.
  useEffect(() => {
    const crate = row.current;
    const mine = crate?.querySelector<HTMLElement>('[data-mine]');
    if (crate === null || mine === null || mine === undefined) return;
    const put = () => {
      crate.scrollLeft = mine.offsetLeft - (crate.clientWidth - mine.offsetWidth) / 2;
    };
    put();
    const watch = new ResizeObserver(put);
    watch.observe(crate);
    if (!phone) field.current?.focus({ preventScroll: true });
    return () => watch.disconnect();
  }, [phone, step]);

  const goIn = () => {
    hush();
    over();
    setGoing(true);
    // (Never at once: the walk's own step back has to be gone first.)
    window.setTimeout(() => {
      comeIn();
      onIn();
    }, stillAsked() ? 200 : IN_MS);
  };

  const other = (person: Person) => (
    <li key={person.id} className="door-sleeve">
      <div className="door-sleeve-cover">
        <Face of={person} />
      </div>
      <strong>{person.name}</strong>
      <span>{person.lately}</span>
    </li>
  );

  return (
    <div className="door door-b" role="dialog" aria-modal="true" aria-label="Come in" style={{ ...dyeOf(dye), height: seen ?? undefined }} data-step={step} data-going={going || undefined} data-low={(seen !== null && seen < 560) || undefined}>
      <div className="door-b-form">
        <WalkHead at={at} />
        {step === 'name' ? (
          <>
            <div className="door-title">
              <h1>DEBASER</h1>
              <p>A comic and its people.</p>
            </div>
            <div ref={row} className="door-crate" data-door-crate>
              <ul>
                {PEOPLE.slice(0, half).map(other)}
                <li className="door-sleeve" data-mine data-empty={name === '' || undefined}>
                  <div className="door-sleeve-cover">
                    <Face of={{ name, dye, picture: null }} />
                    {name === '' ? <span className="door-sleeve-yours">YOU</span> : null}
                  </div>
                  <form
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (ready) field.current?.blur();
                      on();
                    }}
                  >
                    <label htmlFor="door-name" className="sr-only">
                      {ASKS.name.asks}
                    </label>
                    <input ref={field} id="door-name" value={draft.name} onChange={(event) => walk({ name: event.target.value })} placeholder="YOUR NAME" maxLength={NAME_MAX} autoComplete="nickname" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="next" data-long={[...name].length > 9 || undefined} data-door-name />
                  </form>
                </li>
                {PEOPLE.slice(half).map(other)}
              </ul>
            </div>
          </>
        ) : (
          <h2 className="door-asks">{ASKS[step].asks}</h2>
        )}
        {step === 'face' ? <FaceLookUp how="riffle" taken={draft.picture} onTake={(picture) => walk({ picture })} onAnew={() => walk({ picture: null })} /> : null}
        {step === 'song' ? <SongLookUp how="riffle" taken={draft.song} onTake={(song) => walk({ song })} onAnew={() => walk({ song: null })} /> : null}
        {step === 'key' ? (
          <div className="door-sleeve door-sleeve-made" data-mine>
            <div className="door-sleeve-cover">
              <Face of={{ name, dye, picture: draft.picture }} large />
            </div>
            <strong>{name}</strong>
            <span>{draft.song?.title}</span>
          </div>
        ) : null}
        <div className="door-foot">
          <Waits />
          {step === 'key' ? <Keys way="new" onDone={goIn} /> : <WalkKey step={step} name={name} taken={taken?.name ?? null} ready={ready} onOn={on} onBack={() => setBack(true)} />}
          {step === 'name' ? (
            <button type="button" className="door-word" onClick={() => setBack(true)} data-door-before data-explain="For somebody who already has a name here.">
              I HAVE BEEN HERE BEFORE
            </button>
          ) : null}
          {step === 'name' && onAway !== undefined ? (
            <NotNow
              onAway={() => {
                over();
                onAway();
              }}
            />
          ) : null}
        </div>
      </div>
      {back ? <BackSheet who={taken ?? PEOPLE[0]} onClose={() => setBack(false)} /> : null}
    </div>
  );
}

/** The colours, as a strip that runs under the thumb. */
export function Dyes({ value, onPick }: { value: string; onPick: (dye: string) => void }) {
  return (
    <div className="door-dyes" role="group" aria-label="Your colour">
      {DYES.map((each) => (
        <button key={each} type="button" style={dyeOf(each)} aria-label={each.replace('-', ' ')} aria-pressed={each === value} onClick={() => onPick(each)} data-door-dye={each} data-explain="Makes this your colour." />
      ))}
    </div>
  );
}
