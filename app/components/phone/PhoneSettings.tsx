'use client';

import { useSyncExternalStore } from 'react';
import { switchHref, type LayoutChoice } from '../../lib/phone/layout-choice';
import { LAYOUT_KEPT, LAYOUT_OPTIONS, useLayoutChoice } from '../../lib/phone/layout-options';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { setTheme, subscribeToTheme, themeState, THEMES } from '../../lib/ui/theme-slot';

/** Where each LAYOUT choice lands: the desktop board for DESKTOP VIEW, this screen again for the others (to see it on). */
const afterChoice = (choice: LayoutChoice): string => (choice === 'desktop' ? '/forum' : `${PHONE_ROOT}/settings`);

/**
 * SETTINGS on the phone (SPEC-android-app.md, step 2): the theme, the same 19 the desktop's PREFERENCES offers and the same
 * choice (it follows the account the same way), and LAYOUT (R1201-18): AUTOMATIC, PHONE VIEW or DESKTOP VIEW for this
 * browser, the same choice as PREFERENCES' LAYOUT row on the desktop, here with its sentences in full. The rest of
 * PREFERENCES comes with step 9.
 */
export default function PhoneSettings() {
  const { id } = useSyncExternalStore(subscribeToTheme, themeState, themeState);
  const layout = useLayoutChoice();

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
    </>
  );
}
