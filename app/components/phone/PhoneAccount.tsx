'use client';

import { useState, type FormEvent } from 'react';
import { useAuth } from '../AuthProvider';
import { USING_MOCK_AUTH } from '../../lib/auth/auth-repository';
import { switchHref } from '../../lib/phone/layout-choice';

/**
 * ACCOUNT on the phone (SPEC-android-app.md, SIGN-IN): the same accounts through the same `AuthProvider` as the desktop.
 * Big keys, 16px fields so the phone does not zoom. Google comes back to `/account` (the desktop page, which works on a phone too); the proxy sends a phone on here only when PHONE VIEW is the saved choice, for now (SPEC-android-app.md, D8; a browser keeps the `#` sign-in part across that forward).
 * The rest of the account (profile, security, Google link) is still the desktop page's, one key away.
 */
export default function PhoneAccount() {
  const auth = useAuth();
  const [mode, setMode] = useState<'in' | 'new'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (auth.status === 'loading') return <p className="phone-card-words">CHECKING WHO YOU ARE...</p>;

  if (auth.user !== null) {
    return (
      <section className="phone-card">
        <h2 className="phone-card-title">{auth.user.displayName}</h2>
        <p className="phone-card-words">Signed in as {auth.user.email}.</p>
        <button type="button" className="phone-key phone-key-main" onClick={() => void auth.signOut()} data-explain="Signs you out of your account on this phone.">
          SIGN OUT
        </button>
        <a href={switchHref('desktop', '/account')} className="phone-key" data-explain="Opens the desktop account page, where your profile, password and security settings live.">
          PROFILE AND SECURITY (DESKTOP PAGE)
        </a>
      </section>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const result =
      mode === 'in'
        ? await auth.signIn({ email, password })
        : await auth.signUp({ email, password, confirmPassword: confirm, displayName: name });
    setBusy(false);
    if (!result.ok) setMessage(result.error);
    else if (result.confirmationRequired) setMessage('CHECK YOUR EMAIL: A LINK TO CONFIRM YOUR ADDRESS IS ON ITS WAY.');
  };

  return (
    <section className="phone-card">
      {auth.googleSignInAvailable ? (
        <>
          <button
            type="button"
            className="phone-key phone-key-main"
            data-explain="Signs you in with your Google account; Google sends you back here afterwards."
            onClick={async () => {
              const result = await auth.signInWithGoogle();
              if (!result.ok) setMessage(result.error);
            }}
          >
            SIGN IN WITH GOOGLE
          </button>
          <p className="phone-card-words">or with an email address:</p>
        </>
      ) : null}
      <div className="phone-chip-row" role="tablist" aria-label="Sign in or make an account">
        <button type="button" role="tab" aria-selected={mode === 'in'} className="phone-key" onClick={() => setMode('in')} data-explain="Shows the form for signing in to an account you already have.">
          SIGN IN
        </button>
        <button type="button" role="tab" aria-selected={mode === 'new'} className="phone-key" onClick={() => setMode('new')} data-explain="Shows the form for making a new account with an email address.">
          NEW ACCOUNT
        </button>
      </div>
      <form className="phone-form" onSubmit={submit}>
        {mode === 'new' ? (
          <label className="phone-field-label">
            NAME
            <input className="phone-field" value={name} onChange={(event) => setName(event.target.value)} autoComplete="nickname" required />
          </label>
        ) : null}
        <label className="phone-field-label">
          {mode === 'in' ? 'EMAIL OR NAME' : 'EMAIL'}
          {/* Signing in takes an address or an account name, as on the desktop (AccountForms.tsx): so plain text there. */}
          <input
            className="phone-field"
            type={mode === 'in' ? 'text' : 'email'}
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete={mode === 'in' ? 'username' : 'email'}
            required
          />
        </label>
        <label className="phone-field-label">
          PASSWORD
          <input
            className="phone-field"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            required
          />
        </label>
        {mode === 'new' ? (
          <label className="phone-field-label">
            PASSWORD AGAIN
            <input
              className="phone-field"
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
        ) : null}
        {message !== null ? (
          <p className="phone-card-words" role="alert">
            {message}
          </p>
        ) : null}
        <button type="submit" className="phone-key phone-key-main" disabled={busy} data-explain="Sends the address and password above to sign in, or to make the new account.">
          {busy ? 'ONE MOMENT...' : mode === 'in' ? 'SIGN IN' : 'MAKE MY ACCOUNT'}
        </button>
      </form>
      {/* The way back into an account lost on 6 November is the desktop's LOG IN box and its window (LostAccountWindow.tsx),
          not drawn for the phone yet: a plain key there, so a phone visitor has it from day one. Hidden on mock sign-in,
          where the desktop's line hides too. */}
      {USING_MOCK_AUTH ? null : (
        <p className="phone-card-words">
          HAD AN ACCOUNT BEFORE 6 NOVEMBER?{' '}
          <a href={switchHref('desktop', '/account')} className="phone-way-out-link">
            GET IT BACK (DESKTOP PAGE)
          </a>
        </p>
      )}
    </section>
  );
}
