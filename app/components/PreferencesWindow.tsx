'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { clearMainKeys } from '../lib/ui/clear-main-keys';
import { KEY_FOCUS, PLATE, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../lib/ui/controls';
import { OUTSIDE_MODES, outsidePicturesServerState, outsidePicturesState, setOutsideMode, subscribeToOutsidePictures } from '../lib/watch/outside-pictures';
import {
  CURSORS,
  cursorState,
  setCursor,
  subscribeToCursor,
  type Cursor,
} from '../lib/ui/cursor-slot';
import {
  PREFERENCES_LAYOUT,
  closePreferences,
  preferencesWindowState,
  subscribeToPreferencesWindow,
} from '../lib/ui/preferences-window';
import {
  setTheme,
  subscribeToTheme,
  themeState,
  THEMES,
  type Theme,
  type ThemeFamily,
  type ThemeId,
} from '../lib/ui/theme-slot';
import { layoutReady, resetLayout, subscribeToWindowLayout } from '../lib/ui/window-layout';
import { explain } from '../lib/ui/explain';
import { setExplainMode, useExplainMode } from '../lib/ui/explain-mode';
import { setLookChoice, useLookChoice } from '../lib/profile/borrowed-look';
import { setAutoplayChoice, useAutoplayChoice } from '../lib/profile/use-profile-autoplay';
import { footHides, footHidesOnServer, setFootHides, subscribeToFootHide } from '../lib/ui/foot-hide';
import { setKeysInPicture, useKeysInPicture } from '../lib/watch/keys-in-picture';
import { useOptionalAuth } from './AuthProvider';
import { chooseMode, currentMode, serverMode, subscribeToMode } from '../lib/ui/visitor-mode-store';
import type { SiteMode } from '../lib/ui/visitor-mode';

/** The window's name on the page (`data-dock-window`); the layout store knows it as `PREFERENCES_LAYOUT`. */
const PREFERENCES_ID = 'preferences';
import { backdropDef } from '../lib/backdrops/registry';
import { openBackdropWindow } from '../lib/backdrops/store';
import { applyThemeToBackdrops, setApplyThemeToBackdrops, subscribeToApplyTheme } from '../lib/backdrops/theme-pref';
import { BACKDROPS, setBackdrop } from '../lib/ui/backdrop-slot';
import { backdropRowMarks, backdropRowsSnapshot, subscribe as subscribeToBackdropRows } from '../lib/ui/backdrop-rows';
import {
  CONSTITUTIONS,
  constitutionFallback,
  constitutionState,
  setConstitution,
  subscribeToConstitution,
  subscribeToConstitutionFallback,
  type ConstitutionId,
} from '../lib/ui/constitution-slot';
import ConstitutionPreview from './ConstitutionPreview';
import CompanionPreferences from './CompanionPreferences';
import NotificationSwitches from './NotificationSwitches';
import DockWindow from './DockWindow';
import LayoutChoiceRow from './phone/LayoutChoiceRow';

/** The lamp on a theme's row: filled with the field it would give you, inked with that theme's prose. */
function ThemeSwatch({ theme }: { theme: Theme }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 shrink-0 rounded-none border border-ink-plate"
      style={{ backgroundColor: theme.tokens.paper, borderColor: theme.tokens.ink }}
    >
      <span
        className="block h-1/2 w-full"
        style={{ backgroundColor: theme.tokens.ena }}
      />
    </span>
  );
}

/**
 * One theme's row: a key that switches to it, filled while it is the one on.
 *
 * A `button` with `aria-pressed` rather than a radio group, because the whole row is the control on
 * this site - a 13px radio beside a label would be the only native input on the page that is not a
 * field, and it would not take the site's press. The filled pill is what says which one is on, as it
 * does for every tab and switch, so the `[ ON ]` / `[ ]` mark went (SPEC-efficiency.md, 2026-10-23);
 * the theme's note is the row's hover tip.
 */
function ThemeRow({
  theme,
  active,
  label = theme.label,
  note = theme.note,
  option = false,
}: {
  theme: Theme;
  active: boolean;
  label?: string;
  note?: string;
  /** An option of the template above it: set in from the left, under its template. */
  option?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => setTheme(theme.id)}
      aria-pressed={active}
      title={note}
      {...explain(
        `Switches the whole site to the ${label} colours: ${note.toLowerCase()}`,
        option
          ? 'One of the ways this theme comes. The filled row is the one you have on. Saved to your account, so your other computers change too.'
          : 'Changes every window, word and key at once, so you can see the page you are on in it straight away. The filled row is the one you have on. Saved to your account, so your other computers change too.',
      )}
      className={`flex cursor-pointer items-center gap-2 px-2 py-1 text-left text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${
        option ? 'ml-6 w-[calc(100%-1.5rem)]' : 'w-full'
      } ${
        active
          ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
          : 'key'
      }`}
    >
      <ThemeSwatch theme={theme} />

      <span className="min-w-0 flex-1 truncate">
        [ {label} ]
        {theme.experimental === true ? ' :: EXPERIMENTAL' : ''}
      </span>
    </button>
  );
}

/**
 * The THEME list: one row per template. A template with options (SHERBET) is one row that picks its
 * first option, and while any of its options is on they are listed under it, the one on filled.
 */
export function ThemeList({ id }: { id: ThemeId }) {
  const current = THEMES.find((theme) => theme.id === id);
  const rows: ReactNode[] = [];
  const seen = new Set<ThemeFamily>();

  for (const theme of THEMES) {
    const family = theme.family;
    if (family === undefined) {
      rows.push(<ThemeRow key={theme.id} theme={theme} active={theme.id === id} />);
      continue;
    }
    if (seen.has(family)) continue;
    seen.add(family);

    const options = THEMES.filter((option) => option.family === family);
    const on = current?.family === family;
    rows.push(
      <ThemeRow
        key={family.label}
        theme={on && current !== undefined ? current : theme}
        active={on}
        label={family.label}
        note={family.note}
      />,
    );
    if (on) {
      for (const option of options) {
        rows.push(<ThemeRow key={option.id} theme={option} active={option.id === id} option />);
      }
    }
  }

  return <>{rows}</>;
}

/** One cursor's row: the theme row's key, without a swatch (the cursor itself is the preview). */
function CursorRow({ cursor, active }: { cursor: Cursor; active: boolean }) {
  return (
    <button
      type="button"
      onClick={() => setCursor(cursor.id)}
      aria-pressed={active}
      title={cursor.note}
      {...explain(
        `Changes your mouse pointer to the ${cursor.label} one: ${cursor.note.toLowerCase()}.`,
        'Pick the pointer you can see best against the windows. Only you see it. Saved to your account.',
      )}
      className={`flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-left text-label ${
        active
          ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
          : 'key'
      }`}
    >
      <span className="min-w-0 flex-1 truncate">[ {cursor.label} ]</span>
    </button>
  );
}

/**
 * Preferences: the settings a reader keeps for themselves, in a window beside the board.
 *
 * It is a `DockWindow` rather than a `PopoutWindow`, and that is the site's own rule rather than a
 * preference: the pop-ups are *dialogues* - the composer, the pickers - and they take the screen,
 * while a setting a reader changes is something they do while still looking at the page they are
 * changing. Docking it means the board stays behind it and a theme can be judged against the thing it
 * is for, which is also why there is no live preview pane: the preview is the page.
 *
 * The window is drawn once in `layout.tsx` and its state is a module-level slot
 * (`../lib/ui/preferences-window.ts`), so opening it does not re-render the board underneath - the
 * same arrangement the arcade and the archive keep.
 */
/** What each OUTSIDE PICTURES choice does, for its explanation. */
const OUTSIDE_WORDS: Record<string, string> = {
  ask: 'Covers each outside picture until you press SHOW on it. The setting you start with.',
  always: 'Loads every outside picture as soon as it comes up in a queue, without asking.',
  never: 'Never loads outside pictures: they stay covered and there is no SHOW key.',
};

/**
 * `[ EXPLAIN ]` (Luke, 2026-11-27, "A: a switch, off"): the explanation box on every key, at the top of PREFERENCES so it is found
 * first. Off by default; saved to the account (`../lib/ui/explain-mode.ts`).
 */
function ExplainChoice() {
  const on = useExplainMode();
  return (
    <section>
      <div className={TITLE_BAR_INACTIVE}>
        <span>EXPLAIN</span>
      </div>
      <p className="p-2">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => setExplainMode(!on)}
          className={on ? PLATE_PRESSED : PLATE}
          data-explain-switch={on ? 'on' : 'off'}
          {...explain(
            on
              ? 'Turns the explanation boxes off. This box is one of them.'
              : 'Turns on a box that explains any key you rest the pointer on.',
            'With it on, rest the pointer on a key, or reach it with Tab, and a box beside it says what a press does, what it is for, and anything to know first. Esc puts the box away. Saved to your account, so it follows you to your other computers.',
          )}
        >
          [ EXPLAIN ]
        </button>
      </p>
    </section>
  );
}

/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, Luke, 2026-12-12: "the themes being on is a separate default setting in preferances above
 * the themes ... when resetting to default dont turn the theme application back on"): the one switch every background's `[ THEME ]`
 * reads and writes. On to begin with; saved to the account (`../lib/backdrops/theme-pref.ts`). No RESET touches it.
 */
function ApplyThemeChoice() {
  const on = useSyncExternalStore(subscribeToApplyTheme, applyThemeToBackdrops, () => false);
  return (
    <p className="p-2 pb-0" data-preferences-apply-theme={on ? 'on' : 'off'}>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => setApplyThemeToBackdrops(!on)}
        className={on ? PLATE_PRESSED : PLATE}
        title="THE BACKGROUNDS WEAR THE SITE'S THEME: ITS COLOURS, LIGHT AND MOOD. OFF: THEY KEEP THEIR OWN"
        {...explain(
          on ? 'Turns off the theme on every background: they keep their own colours, light and mood.' : "Puts the site's theme on every background: its colours, light and mood, following the theme when it changes.",
          'One switch for all the backgrounds, the same as the THEME key in each background’s settings. Resetting a background never changes it. Saved to your account, so it follows you to your other computers.',
        )}
      >
        [ APPLY THEME TO BACKDROPS: {on ? 'ON' : 'OFF'} ]
      </button>
    </p>
  );
}

/**
 * ON PROFILES: THEIR LOOK / MY LOOK (Luke, 2026-12-05: "The owner's look (Recommended)"): whether a profile with a look of
 * its own shows in it. THEIR LOOK to begin with; saved to the account, a guest's browser keeps its own.
 */
function ProfileLookChoice() {
  const choice = useLookChoice();
  // PLAY PROFILE SONGS WHEN I VISIT (SPEC-profile-pages.md part 3): on to begin with, guests included; the SONG block has the same key.
  const songsOn = useAutoplayChoice();
  return (
    <section className="mt-2">
      <div className={TITLE_BAR_INACTIVE}>
        <span>ON PROFILES</span>
      </div>
      <p className="flex flex-wrap gap-1 p-2" role="group" aria-label="WHOSE LOOK ON PROFILES" data-preferences-profile-look>
        <button
          type="button"
          aria-pressed={choice === 'theirs'}
          onClick={() => setLookChoice('theirs')}
          className={choice === 'theirs' ? PLATE_PRESSED : PLATE}
          {...explain('Shows a profile in its owner\'s look: their theme, material and background.', 'Only while the profile is open, and only where the owner saved a look. Your own settings are never changed by it.')}
        >
          [ THEIR LOOK ]
        </button>
        <button
          type="button"
          aria-pressed={choice === 'mine'}
          onClick={() => setLookChoice('mine')}
          className={choice === 'mine' ? PLATE_PRESSED : PLATE}
          {...explain('Shows every profile in your own look.', 'Saved to your account, so it follows you to your other computers.')}
        >
          [ MY LOOK ]
        </button>
      </p>
      <p className="px-2 text-label font-bold text-ink">PLAY PROFILE SONGS WHEN I VISIT</p>
      <p className="flex flex-wrap gap-1 p-2" role="group" aria-label="PLAY PROFILE SONGS WHEN I VISIT" data-preferences-profile-autoplay={songsOn ? 'on' : 'off'}>
        <button
          type="button"
          aria-pressed={songsOn}
          onClick={() => setAutoplayChoice(true)}
          className={songsOn ? PLATE_PRESSED : PLATE}
          {...explain("Lets a profile's song start by itself when you open the profile.", 'Only where the owner allows it too, and never over something you already have on.')}
        >
          [ ON ]
        </button>
        <button
          type="button"
          aria-pressed={!songsOn}
          onClick={() => setAutoplayChoice(false)}
          className={songsOn ? PLATE : PLATE_PRESSED}
          {...explain('Profile songs wait for you to press PLAY.', 'Saved to your account, so it follows you to your other computers.')}
        >
          [ OFF ]
        </button>
      </p>
    </section>
  );
}

/**
 * DOCK AND PLAYER BAR: STAYS / HIDES (Luke, 2026-12-22: "make it a setting in preferances too to keep track"): the same switch
 * as the arrow at the end of the dock (`../lib/ui/foot-hide.ts`). Kept in this browser. Under it, a room's
 * `[ KEYS IN THE PICTURE ]`, the same switch as in the player's OPTIONS (`../lib/watch/keys-in-picture.ts`), here so it is found.
 */
function FootChoice() {
  const hides = useSyncExternalStore(subscribeToFootHide, footHides, footHidesOnServer);
  const user = useOptionalAuth()?.user ?? null;
  const keysInPicture = useKeysInPicture(user?.id ?? null);
  return (
    <section className="mt-2 hidden sm:block">
      <div className={TITLE_BAR_INACTIVE}>
        <span>DOCK AND PLAYER BAR</span>
      </div>
      <p className="flex flex-wrap gap-1 p-2" role="group" aria-label="DOCK AND PLAYER BAR" data-preferences-foot={hides ? 'hides' : 'stays'}>
        <button
          type="button"
          aria-pressed={!hides}
          onClick={() => setFootHides(false)}
          className={hides ? PLATE : PLATE_PRESSED}
          {...explain('Keeps the dock and the player bar standing on the bottom edge.', 'The way it always was. The same switch as the arrow at the end of the dock. Kept in this browser.')}
        >
          [ STAYS ]
        </button>
        <button
          type="button"
          aria-pressed={hides}
          onClick={() => setFootHides(true)}
          className={hides ? PLATE_PRESSED : PLATE}
          {...explain('Puts the dock and the player bar away until you rest the pointer on the very bottom edge of the screen.', 'They come up over the page after about half a second and go again when the pointer leaves them. Windows use the room. Nothing rises while a video is fullscreen. Tab still reaches their keys. Kept in this browser.')}
        >
          [ HIDES ]
        </button>
      </p>
      <p className="px-2 text-label font-bold text-ink">IN A ROOM</p>
      <p className="p-2">
        <button
          type="button"
          aria-pressed={keysInPicture}
          onClick={() => setKeysInPicture(!keysInPicture)}
          className={keysInPicture ? PLATE_PRESSED : PLATE}
          data-preferences-keys-in-picture={keysInPicture ? 'on' : 'off'}
          {...explain(keysInPicture ? "Takes the playback keys off the foot of a room's picture." : "Puts the playback keys along the foot of a room's picture too.", 'They show while the pointer moves over the picture and go 3 seconds after it stops. The same switch as in the player bar\'s OPTIONS. Saved to your account.')}
        >
          [ KEYS IN THE PICTURE: {keysInPicture ? 'ON' : 'OFF'} ]
        </button>
      </p>
    </section>
  );
}

const MODES: readonly { mode: SiteMode; does: string }[] = [
  { mode: 'visitor', does: 'Shows the simple desktop: COMIC, BOARD, ROOMS and YOU. Everything else is put away, never removed.' },
  { mode: 'operator', does: 'Shows the full desktop: every page, the side panel and the whole row of buttons.' },
];

/** MODE: VISITOR or OPERATOR, under LAYOUT. Signed in, the choice follows the account; signed out, it stays in this browser. */
function ModeChoice() {
  const mode = useSyncExternalStore(subscribeToMode, currentMode, serverMode);
  return (
    <section className="mt-2 hidden sm:block">
      <div className="flex flex-wrap items-center gap-1 px-2" role="group" aria-label="MODE" data-preferences-mode={mode}>
        <span className="text-label">MODE</span>
        {MODES.map((option) => (
          <button key={option.mode} type="button" aria-pressed={mode === option.mode} onClick={() => chooseMode(option.mode)} className={mode === option.mode ? PLATE_PRESSED : PLATE} data-mode-choice={option.mode} {...explain(option.does, 'Signed in, your choice follows your account to any computer.')}>
            [ {option.mode.toUpperCase()} ]
          </button>
        ))}
      </div>
    </section>
  );
}

/** ASK (the start), ALWAYS SHOW or NEVER: one of three, the chosen one pressed in. */
function OutsidePicturesChoice() {
  const { mode } = useSyncExternalStore(subscribeToOutsidePictures, outsidePicturesState, outsidePicturesServerState);
  return (
    <section className="mt-2">
      <div className={TITLE_BAR_INACTIVE} title="A picture somebody queued from outside the site is loaded from wherever it lives, and that server sees your browser ask for it">
        <span>OUTSIDE PICTURES</span>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-2" role="group" aria-label="Outside pictures" data-outside-pictures={mode}>
        {OUTSIDE_MODES.map((option) => (
          <button key={option.value} type="button" aria-pressed={mode === option.value} title={option.tip} onClick={() => setOutsideMode(option.value)} className={mode === option.value ? PLATE_PRESSED : PLATE} data-outside-mode={option.value} {...explain(OUTSIDE_WORDS[option.value], 'A picture someone queued from another website is loaded from that website, which then sees your browser asked for it. This decides whether your browser fetches those. Kept in this browser only.')}>
            [ {option.label} ]
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * CONSTITUTION, directly above THEME (SPEC-constitution.md; Luke, 2026-11-30: "New setting in preferences above themes"):
 * what the surfaces are made of, the theme row's key, the chosen one filled. The theme and the background still apply on
 * top of whichever is on. Saved to the account, like the theme.
 *
 * Compact (R1201-09): the eight keys in two columns, read across then down, and ONE preview under them, so THEME shows
 * whole on a 1366 x 768 screen and BACKGROUND too on 1920 x 1080 (eight rows with a preview each pushed THEME under the
 * window's foot). The preview shows the key under the pointer, else the key the keyboard is on, else the one that is on;
 * touch has no pointing, so there it shows the one that is on and changes as you pick.
 */
export function ConstitutionChoice() {
  const { id } = useSyncExternalStore(subscribeToConstitution, constitutionState, constitutionState);
  // A browser that can't wear one wears ORIGINAL and says why here (step 5); the choice is kept for one that can.
  const fallback = useSyncExternalStore(subscribeToConstitutionFallback, constitutionFallback, () => null);
  const [pointed, setPointed] = useState<ConstitutionId | null>(null);
  const [focused, setFocused] = useState<ConstitutionId | null>(null);
  const shown = pointed ?? focused ?? id;
  return (
    <section className="mt-2" data-constitution-section>
      <div className={TITLE_BAR_INACTIVE}>
        <span>CONSTITUTION</span>
      </div>

      <div className="p-2">
        {fallback === null ? null : (
          <p className="mb-1 text-label text-ink-quiet" data-constitution-fallback={fallback}>
            {fallback === 'contrast'
              ? "YOUR SYSTEM'S HIGH-CONTRAST COLOURS ARE ON, SO THE SITE SHOWS ORIGINAL. YOUR CHOICE COMES BACK WHEN THEY ARE OFF."
              : "THIS BROWSER CAN'T MIX THE COLOURS THE MATERIALS ARE MADE OF, SO THE SITE SHOWS ORIGINAL HERE. YOUR CHOICE STAYS SAVED."}
          </p>
        )}
        <div className="grid grid-cols-2 gap-1" role="group" aria-label="Constitution" data-constitution-choice={id}>
          {CONSTITUTIONS.map((constitution) => (
            <button
              key={constitution.id}
              type="button"
              onClick={() => setConstitution(constitution.id)}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') setPointed(constitution.id);
              }}
              onPointerLeave={() => setPointed((now) => (now === constitution.id ? null : now))}
              onFocus={() => setFocused(constitution.id)}
              onBlur={() => setFocused((now) => (now === constitution.id ? null : now))}
              aria-pressed={constitution.id === id}
              title={constitution.note}
              data-constitution-option={constitution.id}
              {...explain(
                `Makes the site's surfaces ${constitution.label}: ${constitution.note.toLowerCase()}.`,
                'What the windows, bars, menus and keys are made of. The theme still picks the colours and the background still shows behind. The filled key is the one on; the picture under the keys shows the one you point at. Saved to your account.',
              )}
              className={`flex min-w-0 cursor-pointer items-center px-2 py-0.5 text-left text-label ${KEY_FOCUS} max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${
                constitution.id === id ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'
              }`}
            >
              <span className="min-w-0 flex-1 truncate">[ {constitution.label} ]</span>
            </button>
          ))}
        </div>
        {/* What it looks like, in the theme that is on (step 5); none where the browser shows ORIGINAL anyway. All eight
            are built (in an idle moment, as before) and only the one shown is displayed, so moving along the keys swaps
            the picture at once instead of loading a new one. */}
        {fallback === null ? (
          <div className="mt-1 max-sm:hidden" data-constitution-shown={shown}>
            {CONSTITUTIONS.map((constitution) => (
              <div key={constitution.id} className={constitution.id === shown ? undefined : 'hidden'}>
                <ConstitutionPreview id={constitution.id} label={constitution.label} />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/**
 * AQUARIUM or TILE: one row each, the theme row's key, the reader's OWN one filled. While a profile's look is worn, the row
 * drawn is tagged THEIR LOOK (its space is kept, so no row moves) and still ends the wearing when pressed. Kept in this browser only, like the cursor.
 */
export function BackdropChoice() {
  const rows = useSyncExternalStore(subscribeToBackdropRows, backdropRowsSnapshot, backdropRowsSnapshot);
  const id = rows.saved;
  return (
    <section className="mt-2">
      <div className={TITLE_BAR_INACTIVE}>
        <span>BACKGROUND</span>
      </div>

      <div className="space-y-1 p-2" role="group" aria-label="Background" data-backdrop-choice={id}>
        {BACKDROPS.map((backdrop) => (
          <div key={backdrop.id} className="flex items-stretch gap-1">
            <button
              type="button"
              onClick={() => setBackdrop(backdrop.id)}
              aria-pressed={backdropRowMarks(rows, backdrop.id).pressed}
              title={backdrop.note}
              data-backdrop-option={backdrop.id}
              {...explain(
                `Puts ${backdrop.label} behind the site window: ${backdrop.note.toLowerCase()}.`,
                'Changes only what shows around and behind the window, not the window itself. The filled row is your own; a row tagged THEIR LOOK is the profile\'s you are looking at, and pressing any row makes it yours. Saved to your account.',
              )}
              className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2 py-1 text-left text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${
                backdropRowMarks(rows, backdrop.id).pressed ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'
              }`}
            >
              <span className="min-w-0 flex-1 truncate">[ {backdrop.label} ]</span>
              {/* The tag's box is in every row in both states; only its visibility changes, so no row moves. */}
              <span data-backdrop-worn-tag={backdrop.id} className={`shrink-0 text-label ${backdropRowMarks(rows, backdrop.id).tagged ? '' : 'invisible'}`}>
                THEIR LOOK
              </span>
            </button>
            {/* A background's own knobs (SPEC-backgrounds.md): its window, with that background put on if another was. TILE has none. */}
            {backdropDef(backdrop.id) !== null ? (
              <button
                type="button"
                onClick={() => {
                  setBackdrop(backdrop.id);
                  openBackdropWindow();
                }}
                aria-haspopup="dialog"
                // A cog, not the word (Luke, 2026-11-16). `︎` asks for the plain text glyph, never a colour emoji.
                aria-label={`${backdrop.label} settings`}
                title="SETTINGS"
                data-backdrop-settings={backdrop.id}
                {...explain(
                  `Opens the settings window for ${backdrop.label}, and puts ${backdrop.label} on if another background was on.`,
                  'Each moving background has its own settings for how it looks and moves. Changes show behind the window as you make them.',
                )}
                className={PLATE}
              >
                [ {'⚙︎'} ]
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function PreferencesWindow() {
  // Subscribed rather than read once, so the filled row moves the moment a theme is pressed.
  const { id } = useSyncExternalStore(subscribeToTheme, themeState, themeState);
  const { id: cursorId } = useSyncExternalStore(subscribeToCursor, cursorState, cursorState);
  const { open } = useSyncExternalStore(
    subscribeToPreferencesWindow,
    preferencesWindowState,
    preferencesWindowState,
  );

  const pathname = usePathname();
  const layoutIsReady = useSyncExternalStore(subscribeToWindowLayout, layoutReady, () => false);

  // It stays open across pages (Luke, "4B"), but never on a page's main keys: checked as it opens, on each
  // new page (and again as a late page draws its keys), when the screen is resized and when it is dropped.
  useEffect(() => {
    if (!open || !layoutIsReady || !window.matchMedia('(min-width: 640px)').matches) return;
    const check = () => clearMainKeys(PREFERENCES_LAYOUT);
    const timers = [0, 300, 1000, 2500].map((delay) => window.setTimeout(check, delay));
    // After the layout store has taken the drop.
    const onDrop = () => window.setTimeout(check, 0);
    window.addEventListener('resize', check);
    document.addEventListener('pointerup', onDrop);
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('resize', check);
      document.removeEventListener('pointerup', onDrop);
    };
  }, [open, layoutIsReady, pathname]);

  // Drawn only while it is open. The slot is read here rather than by a host above it, so the window
  // is the only thing that re-renders when it opens or closes - the same arrangement `MusicWindow`
  // keeps, and the reason opening a window cannot touch the board.
  if (!open) return null;

  return (
    <DockWindow
      title="PREFERENCES"
      onClose={closePreferences}
      // Empty on purpose: no title-bar tip (DockWindow's fallback is a drag how-to, SPEC-less-text.md).
      status=""
      dock="bottom"
      id={PREFERENCES_ID}
      // Taller by default (Luke, 2026-11-17: "make sure the prefereances window that shows the site themes ect is taller by
      // default"): as tall as the room between the top bar and the music bar, so the themes and the backgrounds show without
      // scrolling. A new layout name, so a box saved at the old height doesn't keep it short.
      layoutId={PREFERENCES_LAYOUT}
      tall
      defaultSize={{ w: 384, h: 1000 }}
      minSize={{ w: 280, h: 200 }}
    >
      {/* What each section is for is its title line's hover tip, not a paragraph under it
          (SPEC-efficiency.md, 2026-10-23). The SESSION placeholder, the "on the theme now" readback and
          the back-to-default key went with them: the filled row already says which theme is on. */}
      <ExplainChoice />

      {/* What the surfaces are made of, above the colours (SPEC-constitution.md). */}
      <ConstitutionChoice />

      <section className="mt-2" data-theme-section>
        <div className={TITLE_BAR_INACTIVE}>
          <span>THEME</span>
        </div>

        {/* ONE LOOK (Luke, 2026-12-12): whether the backgrounds wear the theme is one preference, here, directly above the themes. */}
        <ApplyThemeChoice />

        <div className="space-y-1 p-2">
          <ThemeList id={id as ThemeId} />
        </div>
      </section>

      {/* What is behind the window: the Windows 98 aquarium (the default since 2026-11-15) or the theme's own tile. */}
      <BackdropChoice />

      {/* Whose look a profile shows (SPEC-profile-pages.md, part 2): the same switch as on a profile's NAME CARD. */}
      <ProfileLookChoice />

      {/* The dock and the player bar standing or hiding, and a room's keys in the picture (Luke, 2026-12-22). */}
      <FootChoice />

      {/* Phone view or desktop for this browser (R1201-18): one line, at every width. */}
      <LayoutChoiceRow />

      {/* The simple desktop or the full one (SPEC-visitor-operator.md; Luke, 2026-12-05). */}
      <ModeChoice />

      {/* The pointer: a desktop thing too, since a phone has no cursor to change. */}
      <section className="mt-2 hidden sm:block">
        <div className={TITLE_BAR_INACTIVE}>
          <span>CURSOR</span>
        </div>

        <div className="space-y-1 p-2">
          {CURSORS.map((cursor) => (
            <CursorRow key={cursor.id} cursor={cursor} active={cursor.id === cursorId} />
          ))}
        </div>
      </section>

      {/* Your companion along the bottom of the site (SPEC-companion.md): on phones too, where it has its own switch. */}
      <CompanionPreferences />

      {/* What tells you (SPEC-notifications.md): one key per kind, BALLOONS, and TELL ME WHEN LIVE's picks. Saved to the account. */}
      <NotificationSwitches />

      {/* Pictures from outside the site in a queue (SPEC-rooms-queues.md, section 6): loading one tells its server
          that this browser asked, so each viewer says whether theirs may. Kept in this browser only. */}
      <OutsidePicturesChoice />

      {/* Window layout: a desktop thing only, so a phone - which has bottom sheets, not windows - does
          not see it at all. */}
      <section className="mt-2 hidden sm:block">
        <div className={TITLE_BAR_INACTIVE}>
          <span>WINDOWS</span>
        </div>

        <p className="p-2">
          <button
            type="button"
            onClick={resetLayout}
            title="PUT EVERY WINDOW BACK IN ITS CORNER"
            className={PLATE}
            {...explain(
              'Puts every window back where it starts: its corner and its size.',
              'For when windows have been dragged off somewhere awkward, made too small, or stacked on top of each other. The windows stay open; only where they sit changes.',
              'WHERE YOU HAD MOVED THEM IS FORGOTTEN.',
            )}
          >
            [ RESET LAYOUT ]
          </button>
        </p>
      </section>
    </DockWindow>
  );
}
