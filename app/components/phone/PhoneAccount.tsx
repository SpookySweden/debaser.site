'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../AuthProvider';
import PrivacySwitches from '../PrivacySwitches';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { USING_MOCK_AUTH } from '../../lib/auth/auth-repository';
import { desktopOnce } from '../../lib/phone/forward';
import { switchHref } from '../../lib/phone/layout-choice';
import { NO_RETURN, readSignInReturn, type SignInReturn } from '../../lib/phone/sign-in-return';

/**
 * ACCOUNT on the phone (SPEC-android-app.md, SIGN-IN): the same accounts through the same `AuthProvider` as the desktop.
 * Big keys, 16px fields so the phone does not zoom. Google comes back to `/account`, which the proxy sends on here for a
 * phone (R1201-18; a browser keeps the `#` sign-in part across that forward, and the site's one AuthProvider reads it here
 * as on the desktop page). A return that does not end signed in says so, with the desktop page one press away
 * (SignInDidNotFinish below; the coordinator, 2026-12-01: "must never be a dead end").
 * The rest of the account (profile, security, Google link) is still the desktop page's, one key away, for that visit only
 * (`desktopOnce`: nothing saved, so the next front door is the phone again).
 */

/**
 * The sign-in answer this page was opened with, read once when the page's code first loads in the browser: Supabase
 * takes the `#` part out of the address as soon as it has read it, so it cannot be read later. Only an address on this
 * very screen counts, and it is let go once the account is signed in.
 */
let returnAtLoad: SignInReturn = typeof window !== 'undefined' && window.location.pathname === '/m/account' ? readSignInReturn(window.location.href) : NO_RETURN;

/** A sign-in that came back here and did not finish: said in plain words, with two ways to the desktop page. */
function SignInDidNotFinish({ error }: { error: string | null }) {
  return (
    <section className="phone-card" role="alert" data-sign-in-unfinished>
      <h2 className="phone-card-title">YOUR SIGN-IN DIDN&apos;T FINISH</h2>
      <p className="phone-card-words">
        You came back from signing in, but this screen could not finish it{error !== null ? <> (the answer was: &ldquo;{error}&rdquo;)</> : null}. Try again
        below, or on the desktop account page.
      </p>
      <a href={desktopOnce('/account')} className="phone-key phone-key-main" data-explain="Opens the desktop account page for this visit only, to sign in there; the phone screens stay as they are.">
        TRY ON THE DESKTOP PAGE
      </a>
      <a href={switchHref('desktop', '/account')} className="phone-key" data-explain="Switches this browser to the desktop site for good and opens its account page. PHONE VIEW in its title bar comes back.">
        USE THE DESKTOP SITE
      </a>
    </section>
  );
}
export default function PhoneAccount() {
  const auth = useAuth();
  const [mode, setMode] = useState<'in' | 'new'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signedIn = auth.user !== null;
  // Signed in with nothing refused: the return is done, so it is let go (signing out later says nothing of it).
  useEffect(() => {
    if (signedIn && returnAtLoad.error === null) returnAtLoad = NO_RETURN;
  }, [signedIn]);

  if (auth.status === 'loading') return <p className="phone-card-words">CHECKING WHO YOU ARE...</p>;

  const unfinished = returnAtLoad.returned && (auth.user === null || returnAtLoad.error !== null) ? <SignInDidNotFinish error={returnAtLoad.error} /> : null;

  if (auth.user !== null) {
    return (
      <>
      {unfinished}
      <section className="phone-card">
        <h2 className="phone-card-title">{auth.user.displayName}</h2>
        <p className="phone-card-words">Signed in as {auth.user.email}.</p>
        <button type="button" className="phone-key phone-key-main" onClick={() => void auth.signOut()} data-explain="Signs you out of your account on this phone, and stops its pings.">
          SIGN OUT
        </button>
        <Link href={`${PHONE_ROOT}/profile/${encodeURIComponent(auth.user.id)}`} className="phone-key" data-explain="Opens your profile as other people see it; EDIT PROFILE there changes your name, bio, tags, picture and track.">
          YOUR PROFILE
        </Link>
        <a href={desktopOnce('/account')} className="phone-key" data-explain="Opens the desktop account page for this visit, where your profile, password and security settings live.">
          PROFILE AND SECURITY (DESKTOP PAGE)
        </a>
      </section>
      {/* Step 9b: the desktop account page's own switches, which the PRIVACY first look points to ("later in ACCOUNT,
          under PRIVACY"). Each saves as it is pressed; phone.css gives them a thumb's height. */}
      <section className="phone-card phone-account-privacy" aria-labelledby="phone-account-privacy-title" data-phone-account-privacy>
        <h2 id="phone-account-privacy-title" className="phone-card-title">
          PRIVACY
        </h2>
        <PrivacySwitches userId={auth.user.id} />
      </section>
      </>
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
    <>
    {unfinished}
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
          <a href={desktopOnce('/account')} className="phone-way-out-link">
            GET IT BACK (DESKTOP PAGE)
          </a>
        </p>
      )}
    </section>
    </>
  );
}
