'use client';

import { useSyncExternalStore } from 'react';
import { desktopOnce } from '../../lib/phone/forward';
import { switchHref, type LayoutChoice } from '../../lib/phone/layout-choice';
import { LAYOUT_KEPT, LAYOUT_OPTIONS, useLayoutChoice } from '../../lib/phone/layout-options';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { setTheme, subscribeToTheme, themeState, THEMES } from '../../lib/ui/theme-slot';
import { OUTSIDE_MODES, outsidePicturesServerState, outsidePicturesState, setOutsideMode, subscribeToOutsidePictures } from '../../lib/watch/outside-pictures';
import { useAuth } from '../AuthProvider';
import NotificationSwitches from '../NotificationSwitches';
import PhonePings from './PhonePings';

/** Where each LAYOUT choice lands: the desktop board for DESKTOP VIEW, this screen again for the others, in the layout chosen (the switch takes AUTOMATIC on to THE DISC). */
const afterChoice = (choice: LayoutChoice): string => (choice === 'desktop' ? '/forum' : `${PHONE_ROOT}/settings`);

/**
 * SETTINGS on the phone (SPEC-android-app.md, step 2): the theme, the same 19 the desktop's PREFERENCES offers and the same
 * choice (it follows the account the same way), and LAYOUT (R1201-18): AUTOMATIC, OLDER PHONE VIEW or DESKTOP VIEW for this
 * browser, the same choice as PREFERENCES' LAYOUT row on the desktop, here with its sentences in full.
 *
 * Step 9b, the rest of PREFERENCES that changes something on a phone: NOTIFICATIONS (the desktop's own switches, saved to
 * the account) and OUTSIDE PICTURES (the same choice, this browser only). CONSTITUTION, BACKGROUND, the companion, CURSOR,
 * WINDOWS and EXPLAIN change only the desktop (the phone layout has no moving backgrounds, no companion, no pointer and no
 * windows, and does not wear the constitution yet), so one card names them, with the desktop one press away.
 */
export default function PhoneSettings() {
  const { id } = useSyncExternalStore(subscribeToTheme, themeState, themeState);
  const layout = useLayoutChoice();
  const { user } = useAuth();
  const { mode: outside } = useSyncExternalStore(subscribeToOutsidePictures, outsidePicturesState, outsidePicturesServerState);

  return (
    <>
      <section className="phone-card" aria-labelledby="phone-theme-title">
        <h2 id="phone-theme-title" className="phone-card-title">
          THEME
        </h2>
        <ul className="phone-choice-list">
          {THEMES.map((theme) => (
            <li key={theme.id}>
              <button type="button" className="phone-choice" aria-pressed={theme.id === id} onClick={() => setTheme(theme.id)} data-explain="Switches the whole site to this colour theme, here and on the desktop.">
                <span>{theme.family ? `${theme.family.label} ${theme.label}` : theme.label}</span>
                <span className="phone-choice-note">{theme.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="phone-card" aria-labelledby="phone-layout-title" data-layout-row>
        <h2 id="phone-layout-title" className="phone-card-title">
          LAYOUT
        </h2>
        <p className="phone-card-words">{LAYOUT_KEPT}</p>
        <ul className="phone-choice-list">
          {LAYOUT_OPTIONS.map((option) => {
            const on = option.choice === layout;
            return (
              <li key={option.choice}>
                <a href={switchHref(option.choice, afterChoice(option.choice))} className="phone-choice" aria-current={on ? 'true' : undefined} data-layout-choice={option.choice} data-explain={option.words}>
                  <span>{on ? `${option.label} - ON` : option.label}</span>
                  <span className="phone-choice-note">{option.words}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
      {/* The desktop's own switches (signed out it draws nothing, as on the desktop); phone.css gives its keys a thumb's height.
          The line under them says what they do on a phone, then PING THIS PHONE (Luke's Q9, "Site's own web pings"). */}
      {user === null ? null : (
        <div className="phone-card phone-settings-notify" data-phone-settings-notify>
          <NotificationSwitches />
          <p className="phone-card-words" data-phone-notify-words>
            On this phone they decide what reaches NOTIFICATIONS, and what PING THIS PHONE pops up. BALLOONS is the desktop&apos;s pop-up only.
          </p>
          <PhonePings />
        </div>
      )}
      <section className="phone-card" aria-labelledby="phone-outside-title" data-phone-outside-pictures={outside}>
        <h2 id="phone-outside-title" className="phone-card-title">
          OUTSIDE PICTURES
        </h2>
        <p className="phone-card-words">A picture somebody queued from another website is loaded from that website, which then sees your browser ask for it. Kept on this phone only.</p>
        <ul className="phone-choice-list">
          {OUTSIDE_MODES.map((option) => (
            <li key={option.value}>
              <button type="button" className="phone-choice" aria-pressed={option.value === outside} onClick={() => setOutsideMode(option.value)} data-outside-mode={option.value} data-explain={`Outside pictures in a queue: ${option.tip.toLowerCase()}. Kept on this phone only.`}>
                <span>{option.label}</span>
                <span className="phone-choice-note">{option.tip}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="phone-card" aria-labelledby="phone-desktop-settings-title" data-phone-desktop-settings>
        <h2 id="phone-desktop-settings-title" className="phone-card-title">
          ON THE DESKTOP
        </h2>
        <p className="phone-card-words">CONSTITUTION, BACKGROUND, THE COMPANION, CURSOR, WINDOWS and EXPLAIN change only the desktop site. Set them in its PREFERENCES.</p>
        <a href={desktopOnce('/forum')} className="phone-key" data-explain="Opens the desktop site for this visit, where PREFERENCES holds the settings that change only the desktop.">
          OPEN THE DESKTOP SITE
        </a>
      </section>
    </>
  );
}
