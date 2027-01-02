'use client';

import { useEffect, useState } from 'react';
import { tidyName } from '../../lib/door/try-people';
import { useDoor, useSketch, walk } from '../../lib/door/try-store';
import { useAuth } from '../AuthProvider';
import { ComesAlong } from './walk';

/**
 * The same keys with an account behind them, by the ways in the site has: Google, or an e-mail address and a password. What comes
 * after is `RealDoor`'s: here somebody only shows who they are.
 */
export default function RealKeys({ way }: { way: 'new' | 'back' }) {
  const { signInWithGoogle, signUp, signIn } = useAuth();
  const { what } = useDoor();
  const { draft } = useSketch();
  const [mail, setMail] = useState(false);
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [seen, setSeen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState<string | null>(null);
  const name = tidyName(draft.name).toUpperCase();
  const waiting = busy || (draft.joining ?? null) !== null;

  // Back from Google by the browser's own back, with this page as it was: the keys work again.
  useEffect(() => {
    const shown = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setBusy(false);
      walk({ joining: null });
    };
    window.addEventListener('pageshow', shown);
    return () => window.removeEventListener('pageshow', shown);
  }, []);

  const go = async (ask: () => ReturnType<typeof signIn>) => {
    setBusy(true);
    setFault(null);
    walk({ joining: { from: window.location.pathname + window.location.search, what: what ?? '', back: way === 'back', at: Date.now() } });
    const answer = await ask().catch(() => ({ ok: false as const, error: 'That did not work. Try again.' }));
    setBusy(false);
    if (answer.ok && !answer.confirmationRequired) return;
    walk({ joining: null });
    setFault(answer.ok ? 'We have sent you a letter. Press the link in it, then come in here.' : answer.error);
  };

  return (
    <>
      {way === 'new' && !mail ? <ComesAlong /> : null}
      {fault === null ? null : (
        <p className="door-note" role="alert" data-door-fault>
          {fault}
        </p>
      )}
      {mail ? (
        <form
          className="door-ways"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!waiting) void go(() => (way === 'new' ? signUp({ email: address, displayName: name, password, confirmPassword: password }) : signIn({ email: address, password })));
          }}
        >
          <label className="door-field">
            Your e-mail address
            <input type="text" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus value={address} onChange={(event) => setAddress(event.target.value)} data-door-ask="mail" />
          </label>
          <label className="door-field">
            {way === 'new' ? 'A password, 8 letters or more' : 'Your password'}
            <input type={seen ? 'text' : 'password'} autoComplete={way === 'new' ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} onChange={(event) => setPassword(event.target.value)} data-door-ask="password" />
          </label>
          <button type="button" className="door-word" aria-pressed={seen} onClick={() => setSeen(!seen)} data-door-see data-explain="Shows or hides the letters of your password.">
            {seen ? 'HIDE IT' : 'SHOW IT'}
          </button>
          <button type="submit" className="door-go" aria-disabled={waiting} data-door-ask-go data-explain={way === 'new' ? 'Makes your account with this address and password.' : 'Logs you in.'}>
            {waiting ? 'ONE MOMENT' : 'COME IN'}
          </button>
          <button type="button" className="door-word" disabled={waiting} onClick={() => setMail(false)} data-door-another data-explain="Shows all the ways again.">
            ANOTHER WAY
          </button>
        </form>
      ) : (
        <div className="door-ways">
          <button type="button" className="door-go" aria-disabled={waiting} onClick={() => (waiting ? undefined : void go(signInWithGoogle))} data-door-google data-explain="Uses your Google account, so there is no password to remember.">
            {waiting ? 'ONE MOMENT' : 'WITH GOOGLE'}
          </button>
          <button type="button" className="door-go" disabled={waiting} onClick={() => setMail(true)} data-door-by-mail data-explain="Uses your e-mail address and a password.">
            WITH AN E-MAIL
          </button>
        </div>
      )}
      {way === 'new' ? <p className="door-small">On the site you are called {name}.</p> : null}
    </>
  );
}
