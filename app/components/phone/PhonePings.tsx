'use client';

import { useEffect, useState } from 'react';
import { PingError, readPingState, turnPingsOff, turnPingsOn, type PingState } from '../../lib/push/client';

/**
 * PING THIS PHONE (R1130-71 pings; Luke's Q9 "Site's own web pings"): under the notification switches on the phone's
 * SETTINGS. On, a reply, a tag, a message, a letter or an invite pops up on this phone even with the site closed, like a
 * text; tapping it opens that thing on the phone. The switches above still decide which kinds exist at all. Offered only
 * where the browser can be pinged; an iPhone is told to add the site to its home screen first.
 */
export default function PhonePings() {
  const [state, setState] = useState<PingState | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void readPingState().then((read) => {
      if (live) setState(read);
    });
    return () => {
      live = false;
    };
  }, []);

  if (state === null) return null;

  if (state.support === 'home-screen-first') {
    return (
      <p className="phone-card-words" data-phone-pings="home-screen-first">
        PING THIS PHONE: on an iPhone, add DEBASER to your home screen first (Share, then Add to Home Screen), open it from there and turn it on in its SETTINGS.
      </p>
    );
  }
  if (state.support === 'in-app') {
    return (
      <p className="phone-card-words" data-phone-pings="in-app">
        PING THIS PHONE: inside the DEBASER app, pings come later. They still reach NOTIFICATIONS here, and Chrome on this phone can be pinged now.
      </p>
    );
  }
  if (state.support === 'none') {
    return (
      <p className="phone-card-words" data-phone-pings="none">
        PING THIS PHONE: this browser cannot be pinged. They still reach NOTIFICATIONS here.
      </p>
    );
  }

  const flip = async () => {
    setBusy(true);
    setProblem(null);
    try {
      if (state.on) await turnPingsOff();
      else await turnPingsOn();
    } catch (error) {
      setProblem(error instanceof PingError ? error.message : 'THAT DID NOT WORK. TRY AGAIN.');
    }
    setState(await readPingState());
    setBusy(false);
  };

  return (
    <div className="phone-pings" data-phone-pings={state.on ? 'on' : 'off'}>
      <button
        type="button"
        className="phone-key phone-key-main"
        aria-pressed={state.on}
        disabled={busy}
        onClick={() => void flip()}
        data-explain={
          state.on
            ? 'Stops pings to this phone. Notifications still reach NOTIFICATIONS here.'
            : 'Pops your replies, tags, messages, letters and invites up on this phone even with the site closed, like a text. The phone asks you first.'
        }
      >
        {busy ? 'PING THIS PHONE...' : state.on ? 'PING THIS PHONE: ON' : 'PING THIS PHONE: OFF'}
      </button>
      <p className="phone-card-words" role="status">
        {problem ??
          (state.on
            ? 'This phone is pinged for what the switches above let through. Signing out here stops it.'
            : 'Off: they reach NOTIFICATIONS here, and nothing pings the phone itself.')}
      </p>
    </div>
  );
}
