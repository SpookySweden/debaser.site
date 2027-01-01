'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DYES, NAME_MAX, PEOPLE } from '../../lib/door/try-people';
import { comeIn } from '../../lib/door/try-store';
import { DoorKeys } from './DoorA';
import Face, { dyeOf } from './Face';
import KeepSheet from './KeepSheet';
import { stillAsked, useName, useSeenHeight } from './use-door';

/**
 * Sketch B, THE CRATE. Everybody here is a sleeve in one crate, and one sleeve is empty. One writes one's name on it, and it takes
 * a colour and a letter as one types: a face, before one is in.
 */
const IN_MS = 620;

export default function DoorB({ phone }: { phone: boolean }) {
  const { typed, type, name, taken, ready } = useName();
  const seen = useSeenHeight();
  const [dye, setDye] = useState<string>('daffodil');
  const [back, setBack] = useState(false);
  const [going, setGoing] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const half = Math.ceil(PEOPLE.length / 2);

  // The empty sleeve lies in the middle, a piece of its neighbours at each side.
  useEffect(() => {
    const on = row.current;
    const mine = on?.querySelector<HTMLElement>('[data-mine]');
    if (on === null || mine === null || mine === undefined) return;
    const put = () => {
      on.scrollLeft = mine.offsetLeft - (on.clientWidth - mine.offsetWidth) / 2;
    };
    put();
    const watch = new ResizeObserver(put);
    watch.observe(on);
    if (!phone) field.current?.focus({ preventScroll: true });
    return () => watch.disconnect();
  }, [phone]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready || going) return;
    field.current?.blur();
    setGoing(true);
    window.setTimeout(() => comeIn({ name, dye, picture: null, words: '', song: null, kept: false }), stillAsked() ? 20 : IN_MS);
  };

  const other = (person: (typeof PEOPLE)[number]) => (
    <li key={person.id} className="door-sleeve">
      <div className="door-sleeve-cover">
        <Face of={person} />
      </div>
      <strong>{person.name}</strong>
      <span>{person.lately}</span>
    </li>
  );

  return (
    <div className="door door-b" role="dialog" aria-modal="true" aria-label="Come in" style={{ ...dyeOf(dye), height: seen ?? undefined }} data-going={going || undefined} data-low={(seen !== null && seen < 560) || undefined}>
      <form className="door-b-form" onSubmit={submit} noValidate>
        <div className="door-title">
          <h1>DEBASER</h1>
          <p>A comic, and the people around it.</p>
        </div>
        <div ref={row} className="door-crate" data-door-crate>
          <ul>
            {PEOPLE.slice(0, half).map(other)}
            <li className="door-sleeve" data-mine data-empty={name === '' || undefined}>
              <div className="door-sleeve-cover">
                <Face of={{ name, dye, picture: null }} />
                {name === '' ? <span className="door-sleeve-yours">YOU</span> : null}
              </div>
              <label htmlFor="door-name" className="sr-only">
                Your name
              </label>
              <input
                ref={field}
                id="door-name"
                value={typed}
                onChange={(event) => type(event.target.value)}
                placeholder="YOUR NAME"
                maxLength={NAME_MAX}
                autoComplete="nickname"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                data-long={[...name].length > 9 || undefined}
                data-door-name
              />
            </li>
            {PEOPLE.slice(half).map(other)}
          </ul>
        </div>
        <Dyes value={dye} onPick={setDye} />
        <div className="door-foot">
          <DoorKeys name={name} taken={taken?.name ?? null} ready={ready} onBack={() => setBack(true)} />
        </div>
      </form>
      {back ? <KeepSheet way="back" name={taken?.name ?? ''} onClose={() => setBack(false)} onDone={(called) => comeIn({ name: called, dye: taken?.dye ?? dye, picture: taken?.picture ?? null, words: taken?.words ?? '', song: taken?.song ?? null, kept: true })} /> : null}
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
