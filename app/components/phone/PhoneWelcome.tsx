'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { finishWelcome, subscribeToWelcome, welcomeServerState, welcomeState } from '../../lib/phone/welcome';
import { useAuth } from '../AuthProvider';

/** The three screens' titles and words; the third's keys depend on whether you are signed in. Words only, no artwork. */
const SCREENS = [
  {
    title: 'WELCOME TO DEBASER_OS',
    words: [
      'The companion site to the comic DEBASER, made to look like an old computer.',
      'A board to post on, messages, music, media to watch together, rooms, games and the lore.',
    ],
  },
  {
    title: 'GETTING AROUND',
    words: [
      'The bar at the bottom: HOME holds every place; the others are the ones you go to most.',
      'The top line: your account, NEW when something is waiting for you, and DESKTOP for the desktop site.',
      'SETTINGS, from HOME, has the theme and the layout.',
    ],
  },
  {
    title: 'YOUR ACCOUNT',
    words: [
      'Sign in to post, talk and keep things. You can look around without one.',
      'The desktop site is always one press away: DESKTOP on the top line.',
    ],
  },
] as const;

/**
 * The phone's first-visit welcome (SPEC-android-app.md, step 9; android-step9c-plan.md): three short screens in a sheet
 * over the phone's screen, the first time this browser opens the phone layout (`welcome.ts`: its own key, and never for a
 * browser that has had the desktop's tour). SKIP on every screen; SKIP, DONE, LOOK AROUND and SIGN IN all close it for
 * good. Mounted in the phone shell after the PRIVACY first look, so if both are due this one is in front.
 */
export default function PhoneWelcome() {
  const owed = useSyncExternalStore(subscribeToWelcome, welcomeState, welcomeServerState);
  const { user } = useAuth();
  const [at, setAt] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);

  // The title takes the focus on each screen, so a screen reader reads it and a keyboard starts inside the sheet.
  useEffect(() => {
    if (owed) title.current?.focus();
  }, [owed, at]);

  if (!owed) return null;

  const screen = SCREENS[at];
  const last = at === SCREENS.length - 1;

  return (
    <div className="phone-sheet-shade phone-welcome-shade">
      <section className="phone-sheet phone-welcome" role="dialog" aria-modal="true" aria-labelledby="phone-welcome-title" data-phone-welcome={at + 1}>
        <p className="phone-card-words phone-welcome-count">
          {at + 1} OF {SCREENS.length}
        </p>
        <h2 id="phone-welcome-title" ref={title} tabIndex={-1} className="phone-card-title">
          {screen.title}
        </h2>
        {screen.words.map((line) => (
          <p key={line} className="phone-card-words">
            {line}
          </p>
        ))}
        <div className="phone-chip-row">
          {last ? (
            user !== null ? (
              <button type="button" className="phone-key phone-key-main" onClick={() => finishWelcome('done')} data-explain="Closes the welcome. It does not come back in this browser.">
                DONE
              </button>
            ) : (
              <>
                <Link href={`${PHONE_ROOT}/account`} className="phone-key phone-key-main" onClick={() => finishWelcome('done')} data-explain="Closes the welcome and opens ACCOUNT, to sign in or make an account.">
                  SIGN IN
                </Link>
                <button type="button" className="phone-key" onClick={() => finishWelcome('done')} data-explain="Closes the welcome so you can look around without an account. It does not come back in this browser.">
                  LOOK AROUND
                </button>
              </>
            )
          ) : (
            <button type="button" className="phone-key phone-key-main" onClick={() => setAt(at + 1)} data-explain="Shows the next screen of the welcome.">
              NEXT
            </button>
          )}
          {at > 0 ? (
            <button type="button" className="phone-key" onClick={() => setAt(at - 1)} data-explain="Shows the screen before this one.">
              BACK
            </button>
          ) : null}
          {last ? null : (
            <button type="button" className="phone-key" onClick={() => finishWelcome('skipped')} data-explain="Closes the welcome now. It does not come back in this browser.">
              SKIP
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
