'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { comesAlong } from '../../lib/door/comes-along';
import { nameKey, personCalled, tidyName } from '../../lib/door/try-people';
import { answerWho, STEPS, useDoor, useSketch, walk, type Step } from '../../lib/door/try-store';
import { useRoomGuest } from '../../lib/watch/use-room-guest';
import RealKeys from './RealKeys';
import { useNames } from './use-door';

/** What each step is called on the way, and what it asks. */
export const ASKS: Record<Step, { word: string; asks: string }> = {
  name: { word: 'NAME', asks: 'WRITE YOUR NAME' },
  face: { word: 'FACE', asks: 'PICK YOUR FACE' },
  song: { word: 'SONG', asks: 'PICK YOUR SONG' },
  key: { word: 'KEY', asks: 'NOW A KEY, SO YOU CAN COME BACK' },
};

/** The walk as both doors take it. */
export function useWalk() {
  const { which, draft } = useSketch();
  const name = tidyName(draft.name).toUpperCase();
  const people = useNames(which === 'real');
  const taken = name === '' ? null : which === 'real' ? (people.find((each) => nameKey(each.name) === nameKey(name) && nameKey(name) !== '') ?? null) : personCalled(name);
  const ready: Record<Step, boolean> = { name: [...name].length >= 2 && taken === null, face: draft.picture !== null, song: draft.song !== null, key: true };
  const at = STEPS.indexOf(draft.step);
  return { draft, step: draft.step, name, taken, ready: ready[draft.step], at, on: () => (ready[draft.step] && at < STEPS.length - 1 ? walk({ step: STEPS[at + 1] }) : undefined) };
}

const stepHere = () => (window.history.state as { doorStep?: boolean } | null)?.doorStep === true;

/**
 * The phone's own back, on the walk: one step back, never out of the site; on the first step back to the page one was reading, where
 * there is one (`away`). It keeps one history step with no address of its own on top, as the phone's sheets do, and answers how to
 * take that away again when the walk is over.
 */
export function useStepBack(at: number, away: boolean): () => void {
  const over = useRef(false);
  const back = useRef<() => void>(() => undefined);
  useEffect(() => {
    back.current = () => (at > 0 ? walk({ step: STEPS[at - 1] }) : away ? answerWho(false) : undefined);
  });
  const can = at > 0 || away;
  useEffect(() => {
    if (can && !over.current && !stepHere()) window.history.pushState({ doorStep: true }, '');
  }, [can, at]);
  useEffect(() => {
    // (A sheet over the walk takes its own step away and leaves this one: then nothing is asked of the walk.)
    const popped = () => (over.current || stepHere() ? undefined : back.current());
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, []);
  return useCallback(() => {
    over.current = true;
    if (stepHere()) window.history.back();
  }, []);
}

/** At the foot of the first step, for somebody who was reading something: what they were about to do, and the way back to it. */
export function NotNow({ onAway }: { onAway: () => void }) {
  return (
    <button type="button" className="door-word" onClick={onAway} data-door-not-now data-explain="Goes back to the page you were on.">
      NOT NOW, BACK TO THE PAGE
    </button>
  );
}
export function Waits() {
  const { what } = useDoor();
  return what === null || what === '' ? null : <p className="door-note" data-door-waits>First your name. Then: {what}.</p>;
}

/** What somebody had here without an account, said where they make one: none of it is lost. */
export function ComesAlong() {
  const guest = useRoomGuest();
  const things = comesAlong(guest !== null && guest.named);
  return things.length === 0 ? null : (
    <p className="door-note" data-door-along>
      Comes with you: {things.join(', ')}.
    </p>
  );
}

/** How far one is: the four words, the done ones to go back to. */
export function WalkHead({ at }: { at: number }) {
  return (
    <nav className="door-walk" aria-label={`Step ${at + 1} of ${STEPS.length}`}>
      {STEPS.map((step, index) => (
        <button key={step} type="button" disabled={index > at} aria-current={index === at ? 'step' : undefined} data-done={index < at || undefined} onClick={() => walk({ step })} data-door-step={step} data-explain={`Goes to the step ${ASKS[step].word}.`}>
          {ASKS[step].word}
        </button>
      ))}
    </nav>
  );
}

/** The one thing to press at the foot of a step. */
export function WalkKey({ step, name, taken, ready, onOn, onBack }: { step: Step; name: string; taken: string | null; ready: boolean; onOn: () => void; onBack: () => void }) {
  const real = useSketch().which === 'real';
  const words = step === 'name' ? (name === '' ? 'GO ON' : `I AM ${name}`) : step === 'face' ? (ready ? 'THIS IS ME' : 'TOUCH ONE') : ready ? 'THIS IS MY SONG' : 'TOUCH ONE';
  if (step === 'name' && taken !== null)
    return (
      <>
        <p className="door-note" role="alert">
          {real ? null : <em className="door-example">EXAMPLE</em>} {taken} is somebody here already. Is that you?
        </p>
        <button type="button" className="door-go" onClick={onBack} data-door-thats-me data-explain="Shows the ways to come back as yourself.">
          YES, THAT IS ME
        </button>
      </>
    );
  return (
    <button type="button" className="door-go" aria-disabled={!ready} onClick={onOn} data-door-go data-explain="Keeps this and goes to the next step.">
      {words}
    </button>
  );
}

type Ask = 'mail' | 'code' | 'password';
const FIELDS: Record<Ask, { label: string; go: string; type: string; mode: 'email' | 'numeric' | 'text'; fill: string }> = {
  mail: { label: 'Your e-mail address', go: 'SEND ME SIX FIGURES', type: 'email', mode: 'email', fill: 'email' },
  code: { label: 'The six figures we sent you', go: 'THAT IS IT', type: 'text', mode: 'numeric', fill: 'one-time-code' },
  password: { label: 'Your password', go: 'COME IN', type: 'password', mode: 'text', fill: 'off' },
};

/**
 * One's key: what makes one the same person on another phone or computer. `new` cuts one, `back` uses it. A sketch: the keys go on
 * as if it had been done; nothing is asked of anybody and nothing typed here is kept.
 */
export function Keys(props: { way: 'new' | 'back'; onDone: () => void }) {
  return useSketch().which === 'real' ? <RealKeys way={props.way} /> : <TryKeys {...props} />;
}
function TryKeys({ way, onDone }: { way: 'new' | 'back'; onDone: () => void }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const asked = ask === null ? null : FIELDS[ask];
  const name = tidyName(useSketch().draft.name).toUpperCase();
  return (
    <>
      {way === 'new' && asked === null ? <ComesAlong /> : null}
      {asked !== null ? (
        <form
          className="door-ways"
          onSubmit={(event) => {
            event.preventDefault();
            if (ask === 'mail') setAsk('code');
            else onDone();
          }}
        >
          <label className="door-field">
            {asked.label}
            <input key={ask} type={asked.type} inputMode={asked.mode} autoComplete={asked.fill} autoFocus data-door-ask={ask} />
          </label>
          <button type="submit" className="door-go" data-door-ask-go data-explain="Goes on with what you wrote above.">
            {asked.go}
          </button>
          <button type="button" className="door-word" onClick={() => setAsk(null)} data-door-another data-explain="Shows all the ways again.">
            ANOTHER WAY
          </button>
        </form>
      ) : (
        <div className="door-ways">
          <button type="button" className="door-go" onClick={onDone} data-door-google data-explain="Uses your Google account: nothing new to remember.">
            WITH GOOGLE
          </button>
          <button type="button" className="door-go" onClick={() => setAsk('mail')} data-door-by-mail data-explain="Sends six figures to your e-mail address.">
            WITH AN E-MAIL
          </button>
          {way === 'back' ? (
            <button type="button" className="door-word" onClick={() => setAsk('password')} data-door-password data-explain="For an account made with a password.">
              I HAVE A PASSWORD
            </button>
          ) : null}
        </div>
      )}
      {way === 'new' ? <p className="door-small">On the site you are called {name}.</p> : null}
    </>
  );
}
