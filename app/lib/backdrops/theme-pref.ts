import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';

/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, Luke, 2026-12-12: "the themes being on is a separate default setting in preferances above
 * the themes, and the theme application can ofc be turned off, but when resetting to default dont turn the theme application back
 * on"): one switch for every background, in PREFERENCES directly above the themes list, on as it came until 2026-12-25 and off since (his own preferences are the defaults). It is the site's own
 * synced setting (`backdropTheme` in `../settings/settings-bus.ts`: one key in this browser, the account's copy of it, no
 * database change). Every background's `[ THEME ]` knob reads it (`./store.ts` lays it over their values) and writes it, and
 * no look, default or RESET carries it: RESET leaves it where it is.
 */

export const APPLY_THEME_KEY = 'debaser.backdrop.apply-theme.v1';

const listeners = new Set<() => void>();
/** The choice for this visit only, when this browser's storage can't be written. */
let held: string | null = null;

/** On only when the stored text says `on`; anything else (nothing, junk) is off, as it comes. */
export const applyThemeFrom = (stored: string | null): boolean => stored === 'on';
export const applyThemeValue = (on: boolean): string => (on ? 'on' : 'off');

function stored(): string | null {
  try {
    return window.localStorage.getItem(APPLY_THEME_KEY) ?? held;
  } catch {
    return held;
  }
}

/** Whether the backgrounds wear the site's theme. Off for the server, which has no storage. */
export function applyThemeToBackdrops(): boolean {
  return typeof window === 'undefined' ? false : applyThemeFrom(stored());
}

export function setApplyThemeToBackdrops(on: boolean): void {
  if (on === applyThemeToBackdrops()) return;
  const value = applyThemeValue(on);
  try {
    window.localStorage.setItem(APPLY_THEME_KEY, value);
    held = null;
  } catch {
    held = value;
  }
  noteSettingChanged('backdropTheme');
  for (const listener of listeners) listener();
}

/** Hears the switch change here, in another tab, or when the account's choices arrive. */
export function subscribeToApplyTheme(listener: () => void): () => void {
  listeners.add(listener);
  const stopAccount = subscribeToAccountSettings(listener);
  const fromTab = (event: StorageEvent) => {
    if (event.key === APPLY_THEME_KEY) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(listener);
    stopAccount();
    if (typeof window !== 'undefined') window.removeEventListener('storage', fromTab);
  };
}
