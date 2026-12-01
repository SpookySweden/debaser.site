'use client';

import { useSyncExternalStore } from 'react';
import { switchHref } from '../../lib/phone/layout-choice';
import { setTheme, subscribeToTheme, themeState, THEMES } from '../../lib/ui/theme-slot';

/**
 * SETTINGS on the phone (SPEC-android-app.md, step 2): the theme, the same 19 the desktop's PREFERENCES offers and the same
 * choice (it follows the account the same way), and DESKTOP VIEW, which switches this phone to the desktop layout and
 * remembers it. The rest of PREFERENCES comes with step 9.
 */
export default function PhoneSettings() {
  const { id } = useSyncExternalStore(subscribeToTheme, themeState, themeState);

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
      <section className="phone-card" aria-labelledby="phone-view-title">
        <h2 id="phone-view-title" className="phone-card-title">
          DESKTOP VIEW
        </h2>
        <p className="phone-card-words">
          Shows the desktop site on this phone, zoomed out, and keeps it. To come back, press PHONE VIEW at the top right of a desktop window, or open debaser.site/m.
        </p>
        <a href={switchHref('desktop', '/forum')} className="phone-key phone-key-main" data-explain="Shows the desktop site on this phone, zoomed out, and remembers that choice.">
          SWITCH TO DESKTOP VIEW
        </a>
      </section>
    </>
  );
}
