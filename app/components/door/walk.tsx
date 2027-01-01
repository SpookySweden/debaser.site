'use client';

import { useState } from 'react';
import { personCalled, tidyName } from '../../lib/door/try-people';
import { STEPS, useSketch, walk, type Step } from '../../lib/door/try-store';

/** What each step is called on the way, and what it asks. */
export const ASKS: Record<Step, { word: string; asks: string }> = {
  name: { word: 'NAME', asks: 'WRITE YOUR NAME' },
  face: { word: 'FACE', asks: 'PICK YOUR FACE' },
  song: { word: 'SONG', asks: 'PICK YOUR SONG' },
  key: { word: 'KEY', asks: 'NOW A KEY, SO YOU CAN COME BACK' },
};

/** The walk as both doors take it. */
export function useWalk() {
  const { draft } = useSketch();
  const name = tidyName(draft.name).toUpperCase();
  const taken = name === '' ? null : personCalled(name);
  const ready: Record<Step, boolean> = { name: [...name].length >= 2 && taken === null, face: draft.picture !== null, song: draft.song !== null, key: true };
  const at = STEPS.indexOf(draft.step);
  return { draft, step: draft.step, name, taken, ready: ready[draft.step], at, on: () => (ready[draft.step] && at < STEPS.length - 1 ? walk({ step: STEPS[at + 1] }) : undefined) };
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
  const words = step === 'name' ? (name === '' ? 'GO ON' : `I AM ${name}`) : step === 'face' ? (ready ? 'THIS IS ME' : 'TOUCH ONE') : ready ? 'THIS IS MY SONG' : 'TOUCH ONE';
  if (step === 'name' && taken !== null)
    return (
      <>
        <p className="door-note" role="alert">
          {taken} is somebody here already. Is that you?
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
export function Keys({ way, onDone }: { way: 'new' | 'back'; onDone: () => void }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const asked = ask === null ? null : FIELDS[ask];
  return (
    <>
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
        </form>
      ) : (
        <div className="door-ways">
          <button type="button" className="door-go" onClick={onDone} data-door-google data-explain="Uses your Google account. Its name is not shown to anybody.">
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
      <p className="door-small">Nobody here sees your address or your Google name.</p>
    </>
  );
}
