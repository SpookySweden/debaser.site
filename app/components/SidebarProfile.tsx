'use client';

import { ModToolsKey } from './ModerationKeys';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { currentAvatarVersion } from '../lib/profile/visibility';
import { extensionWindowState, subscribeToExtensionWindow, toggleExtensionWindow } from '../lib/ui/extension-window';
import {
  preferencesWindowState,
  subscribeToPreferencesWindow,
  togglePreferences,
} from '../lib/ui/preferences-window';
import { useAuth } from './AuthProvider';
import GoogleSignInButton from './GoogleSignInButton';
import ProfileAvatar from './ProfileAvatar';
import ProfileCustomiserWindow from './ProfileCustomiserWindow';
import ProfileLink from './ProfileLink';
import ProfileName from './ProfileName';
import { PLATE, TITLE_BAR, TITLE_BAR_BUTTON } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { displayCrop } from '../lib/profile/avatar-crop';

/** One row of the settings menu. Full width, flat until the pointer is on it. */
const MENU_ROW =
  'block w-full cursor-pointer px-2 py-0.75 text-left text-label font-bold text-ink hover:bg-ice-pale';

/**
 * The side panel's top block: who is signed in.
 *
 * Signed out it is the Google key and nothing else: a guest gets one sign-in call per
 * screen, and that is the top banner's `[ LOG IN ]` (SPEC-efficiency.md) - the panel's
 * old sentence and its own `[ LOG IN OR CREATE AN ACCOUNT ]` were the second and third
 * saying of it. Signed in it is the visitor's own card, and it carries four things:
 * their picture and their name, both of which open their public profile; an `[ EDIT PROFILE ]` key,
 * which opens the customiser; the status they wrote, when they wrote one; and a
 * `[ ⚙ SETTINGS ]` key, which opens the account's own menu.
 *
 * Two verbs, two controls, and the difference is deliberate. Pressing a name means
 * "show me this account" and pressing EDIT means "let me change mine", so a
 * reader who meant one of them does not get the other - which is what a single
 * control that guessed from the current page would do. The settings key was a bare
 * cog until Luke asked for it to be more obvious (2026-11-04): a lone glyph was
 * easy to miss, as the unlabelled pencil was before it, so it says what it is.
 *
 * The three states are told apart by `status` rather than by `user === null`, and that distinction
 * is the whole point of this component. `user` is null while the session is still being read, so a
 * branch on it alone renders the *sign-in offer* to somebody who is already signed in - a log-in
 * button that flickers on the first paint and goes away, which reads as a bug even to a reader who
 * never notices why. `status` is the field that knows the difference between "nobody is signed in"
 * and "we have not finished asking", so while it is `loading` this draws neither card: it says it is
 * reading, and nothing else.
 */
export default function SidebarProfile() {
  const { user, status } = useAuth();
  const { profile } = usePublicProfile(user?.id ?? null);
  const [customising, setCustomising] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // A row that opens a window shuts the list: on its own layer it would lie over that window's keys (R1130-72: EXTENSION's
  // [ CHOOSE AN EMPTY FOLDER ] took the press for [ PREFERENCES ]). Both in one handler: shutting it on the way down
  // (`onClickCapture`) took the row away before its own press arrived, and no window opened.
  const fromSettings = (open: () => void) => () => {
    open();
    setSettingsOpen(false);
  };

  /*
    The preferences window's own state, read here for one reason only: the row's tick. The window
    itself is drawn by the shell, not by this component, so this subscribes to a slot rather than
    holding the state - which is what stops the menu and the window from being able to disagree.
  */
  const { open: preferencesOpen } = useSyncExternalStore(
    subscribeToPreferencesWindow,
    preferencesWindowState,
    preferencesWindowState,
  );

  const { open: extensionOpen } = useSyncExternalStore(subscribeToExtensionWindow, extensionWindowState, extensionWindowState);

  return (
    <section>
      <div className={TITLE_BAR}>
        <span>PROFILE</span>
        {/* No `[ SIGNED IN ]` / `[ GUEST ]` beside the name: the card under it already shows which. */}
        <span className="flex items-center gap-1">
          {/* The settings key. Only for somebody with a profile to set, because every row behind it is a
              thing an account does, and a guest has none of them. */}
          {status === 'signed-in' && user !== null ? (
            <button
              type="button"
              onClick={() => setSettingsOpen(!settingsOpen)}
              aria-expanded={settingsOpen}
              aria-haspopup="menu"
              aria-label="Profile settings"
              title="Profile settings"
              className={TITLE_BAR_BUTTON}
              {...explain(
                settingsOpen ? 'Folds the settings list away again.' : 'Opens the settings list under your profile: ACCOUNT, PREFERENCES and EXTENSION.',
                'ACCOUNT is your sign-in and details; PREFERENCES is the theme, background, pointer, notifications and the EXPLAIN switch; EXTENSION is the browser add-on for BROWSER.',
              )}
            >
              [ <span aria-hidden="true">⚙</span> SETTINGS ]
            </button>
          ) : null}
        </span>
      </div>

      {status === 'loading' ? (
        <p className="p-2 text-label font-bold text-ink">LOADING...</p>
      ) : status === 'signed-in' && user !== null ? (
        <div className="space-y-2 p-2">
          {/*
            The picture and the name are the door to the public profile, and the EDIT key under them is
            the door to editing it. Two verbs, two controls, and the difference is the whole point:
            a reader clicking a name means "show me this account", and a reader clicking EDIT means
            "let me change mine". One control doing both would be a switch that depends on which page
            you happened to be standing on.
          */}
          <div className="flex items-start gap-2">
            <ProfileLink author={{ id: user.id, displayName: user.displayName }}>
              <ProfileAvatar
                version={currentAvatarVersion(profile)}
                displayName={user.displayName}
                size={56}
                hideVersionLabel
                crop={displayCrop(profile)}
              />
            </ProfileLink>

            <div className="min-w-0 flex-1 space-y-1 text-label font-bold text-ink">
              <p className="flex min-w-0 items-center">
                <span className="min-w-0 truncate">
                  <ProfileLink author={{ id: user.id, displayName: user.displayName }}>
                    <ProfileName author={{ id: user.id, displayName: user.displayName }} />
                  </ProfileLink>
                </span>
                {/* A moderator's badge: shows and hides the moderator tools on the page (hidden by default). */}
                <ModToolsKey />
              </p>

              {/* What they wrote, not when they joined. A join date is a fact that never moves, so it
                  is the one line here that costs a reader attention without ever changing; a status is
                  the account's own words, which is what this row is for. No status draws no line: the
                  old `NO STATUS SET` was a line spent saying nothing (SPEC-efficiency.md). */}
              {profile.status.length === 0 ? null : (
                <p className="truncate" title={profile.status}>
                  <span className="text-ink">{profile.status}</span>
                </p>
              )}

              {/* Said in words: an unlabelled pencil was missed in a test run (2026-10-30). */}
              <button type="button" onClick={() => setCustomising(true)} aria-haspopup="dialog" className={PLATE} {...explain('Opens the customiser for your profile: your picture, name and its colour, status, bio, song, tags, character and privacy.', 'What you change there is what people see on your profile page. It asks before closing if you have changes not saved.', NOTE.others)}>
                [ EDIT PROFILE ]
              </button>
            </div>
          </div>

          {settingsOpen ? (
            // On its own layer, with the panel's own fill, so a docked window over the panel (ARCADE) does not cover it (R1130-21).
            <div className="fold-body relative z-panel-menu space-y-1 border-t border-ink bg-sun-pale pt-2" role="menu" aria-label="Profile settings">
              <Link href="/account" className={MENU_ROW} role="menuitem" onClick={() => setSettingsOpen(false)} {...explain('Goes to your ACCOUNT page: how you sign in, your details, your privacy and security.', 'Where you change your password or the Google account you sign in with.')}>
                [ ACCOUNT ]
              </Link>

              {/*
                One row is now a real control and one is still a placeholder.
                The preferences row opens the settings window, which docks to the right-hand corner
                *over the board* rather than over this panel - so it is a toggle, because the row sits
                on the screen the window is drawn over and a second press should shut what the first
                opened. The same switch the shelf keys keep, and the tick says which state it is in
                before the press rather than after.

                No `aria-pressed`: a `menuitem` does not support it (eslint's jsx-a11y catches it), and
                the state is already in the accessible name through the `[ ON ]` / `[ ▶ ]` mark and the
                title, which is how every other switch on this site says which way it is.
              */}
              <button
                type="button"
                onClick={fromSettings(togglePreferences)}
                aria-haspopup="dialog"
                title={preferencesOpen ? 'Close preferences' : 'Open preferences'}
                className={MENU_ROW}
                {...explain(
                  preferencesOpen ? 'Closes the PREFERENCES window.' : 'Opens PREFERENCES: the theme, background, pointer, companion, notifications and the EXPLAIN switch.',
                  'How the site looks and behaves for you. Most of it is saved to your account, so your other computers match.',
                )}
                role="menuitem"
              >
                [ PREFERENCES ] {preferencesOpen ? '[ ON ]' : '[ ▶ ]'}
              </button>

              {/* BROWSER's extension (Luke, 2026-11-23): getting it or updating it first, then its settings. */}
              <button type="button" onClick={fromSettings(toggleExtensionWindow)} aria-haspopup="dialog" title={extensionOpen ? 'Close extension' : 'Open extension'} className={MENU_ROW} role="menuitem" {...explain(extensionOpen ? 'Closes the EXTENSION window.' : 'Opens the EXTENSION window: get or update the DEBASER browser add-on, then its settings.', 'The add-on lets BROWSER open sites in your own browser, signed in as you, with the machine beside them.')}>
                [ EXTENSION ] {extensionOpen ? '[ ON ]' : '[ ▶ ]'}
              </button>

              <button
                type="button"
                disabled
                title="Not built yet: what this will do is still being decided."
                className={`${MENU_ROW} cursor-not-allowed`}
                {...explain('Does nothing yet: SESSION OPTIONS is not built.', 'What it will hold is still being decided.')}
                role="menuitem"
              >
                [ SESSION OPTIONS ] :: SOON
              </button>
            </div>
          ) : null}

        </div>
      ) : (
        // The Google key only: the top banner's `[ LOG IN ]` is the guest's one call to the account page.
        <div className="p-2">
          <GoogleSignInButton />
        </div>
      )}

      {/* The same pop-up the account page opens (`./AccountProfilePanel.tsx`), so there is one
          customiser rather than two that drift: this is the EDIT key's destination, not a second copy. */}
      {customising && user !== null ? (
        <ProfileCustomiserWindow userId={user.id} onClose={() => setCustomising(false)} />
      ) : null}
    </section>
  );
}
