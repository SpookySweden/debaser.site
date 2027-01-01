'use client';

import { useState, type FormEvent } from 'react';
import { tidyName } from '../../lib/door/try-people';
import DoorSheet from './DoorSheet';

type Ask = 'mail' | 'code' | 'password';
const ASKS: Record<Ask, { label: string; go: string; type: string; mode: 'email' | 'numeric' | 'text'; fill: string }> = {
  mail: { label: 'Your e-mail address', go: 'SEND ME SIX FIGURES', type: 'email', mode: 'email', fill: 'email' },
  code: { label: 'The six figures we sent you', go: 'THAT IS IT', type: 'text', mode: 'numeric', fill: 'one-time-code' },
  password: { label: 'Your password', go: 'COME IN', type: 'password', mode: 'text', fill: 'off' },
};

/**
 * The ways to be the same person on another phone or computer: `keep` gives oneself one, `back` uses it. A sketch: the keys go on
 * as if it had been done; nothing is asked of anybody and nothing typed here is kept.
 */
export default function KeepSheet({ way, name, onClose, onDone }: { way: 'keep' | 'back'; name: string; onClose: () => void; onDone: (name: string) => void }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const done = () => onDone(tidyName(name).toUpperCase() || 'SOL');
  const post = (event: FormEvent) => {
    event.preventDefault();
    if (ask === 'mail') setAsk('code');
    else done();
  };
  const asked = ask === null ? null : ASKS[ask];
  return (
    <DoorSheet title={way === 'keep' ? 'KEEP YOUR PLACE' : 'WELCOME BACK'} onClose={onClose}>
      <p className="door-read">{way === 'keep' ? `So that you are ${name} on any phone or computer, and nobody else is.` : 'Come back the way you kept your place.'}</p>
      {asked !== null ? (
        <form className="door-ways" onSubmit={post}>
          <label className="door-field">
            {asked.label}
            <input key={ask} type={asked.type} inputMode={asked.mode} autoComplete={asked.fill} autoFocus data-door-ask={ask} />
          </label>
          <button type="submit" className="door-go" data-door-ask-go data-explain="Goes on.">
            {asked.go}
          </button>
        </form>
      ) : (
        <div className="door-ways">
          <button type="button" className="door-go" onClick={done} data-door-google data-explain="Uses your Google account. Its name is not shown to anybody.">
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
    </DoorSheet>
  );
}
