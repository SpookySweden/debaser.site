/**
 * The phone's first-visit welcome (SPEC-android-app.md, step 9: "a three-screen first-visit welcome"): whether this browser
 * has had it. The desktop's tour points at desktop furniture (the bar, the shelf, the music bar), so the phone has its own,
 * kept under its own key, once per browser and skippable.
 *
 * A first visit is a browser that has neither had the welcome nor the desktop's tour (`TOUR_KEY`, seen or skipped; it
 * follows the account, `settings-bus.ts`): someone who has toured the desktop has been here before.
 *
 * Kept free of React: the check compiles it on its own.
 */

import { automatedWithoutTour, TOUR_KEY } from '../ui/first-visit-tour';

export const WELCOME_KEY = 'debaser.phone-welcome.v1';

/** Whether the welcome is owed, from what this browser holds under the two keys. Pure. */
export function welcomeOwed(welcome: string | null, tour: string | null): boolean {
  return welcome === null && tour === null;
}

const listeners = new Set<() => void>();
/** Closed in this visit, so a browser that refuses storage is not asked again until it reloads. */
let closedThisVisit = false;
/**
 * Shown in this visit: it stays until closed, even if the account's desktop tour mark arrives in this browser while it is up
 * (the account's settings land after sign-in, settings-bus.ts), so it never vanishes while someone is reading it.
 */
let shownThisVisit = false;

function read(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * For useSyncExternalStore: whether to show it now in this browser. A browser driven by a script is not welcomed unless
 * it asks (`automatedWithoutTour`, the desktop tour's own rule), so a drive about another screen never meets the sheet.
 */
export function welcomeState(): boolean {
  if (closedThisVisit || automatedWithoutTour()) return false;
  const welcome = read(WELCOME_KEY);
  if (welcome !== null) return false;
  if (shownThisVisit) return true;
  shownThisVisit = welcomeOwed(welcome, read(TOUR_KEY));
  return shownThisVisit;
}

/** The server never shows it: the page is drawn without it, and the browser adds it once it has read its storage. */
export function welcomeServerState(): boolean {
  return false;
}

export function subscribeToWelcome(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WELCOME_KEY || event.key === TOUR_KEY) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

/** Marks it had (SKIP, DONE, LOOK AROUND or SIGN IN): never again in this browser. */
export function finishWelcome(how: 'done' | 'skipped'): void {
  closedThisVisit = true;
  try {
    window.localStorage.setItem(WELCOME_KEY, how);
  } catch {
    // storage refused (a private window, full): it is closed for this visit all the same
  }
  for (const listener of listeners) listener();
}
