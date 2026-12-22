/**
 * VISITOR / OPERATOR in this browser (SPEC-visitor-operator.md; the rule is `./visitor-mode.ts`): what is stored, the mark
 * the script in <head> puts on <html> before the first paint, and the small store the dock, the top bar and PREFERENCES read.
 *
 * The server never knows the mode, so it always draws OPERATOR, byte for byte what it drew before. A newcomer's browser says
 * so with `data-site-mode="visitor"` on <html> before anything is painted; globals.css takes away what VISITOR does not show,
 * and React draws VISITOR's own keys when it wakes. A regular's browser gets no mark, so nothing of theirs moves.
 *
 * Kept free of React: the check compiles it on its own.
 */

import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { accountIsNew, parseMode, siteMode, startAfterSignIn, VISITOR_SINCE, type SiteMode } from './visitor-mode';

/** A mode somebody pressed; follows the account. */
export const MODE_KEY = 'debaser.site.mode.v1';
/** What this browser shows signed out when nobody chose: decided on its first arrival and kept. */
export const MODE_START_KEY = 'debaser.site.mode-start.v1';
/** When the signed-in account was made, so a reload's first paint is right before the sign-in is read; gone on sign-out. */
export const MODE_ACCOUNT_KEY = 'debaser.site.mode-account.v1';
/** A script's browser (drives, checks, screenshots) sees the full desktop unless it sets this, as the tour leaves it alone. */
export const MODE_DRIVE_KEY = 'debaser.mode.drive';
export const MODE_MARK = 'data-site-mode';

/** A press in a browser that refuses to store it: it holds for this page. */
let pressed: SiteMode | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export function currentMode(): SiteMode {
  if (typeof window === 'undefined') return 'operator';
  try {
    const storage = window.localStorage;
    if (window.navigator.webdriver === true && storage.getItem(MODE_DRIVE_KEY) === null) return 'operator';
    const createdAt = storage.getItem(MODE_ACCOUNT_KEY);
    return siteMode({
      storage: true,
      chosen: parseMode(storage.getItem(MODE_KEY)) ?? pressed,
      account: createdAt === null ? null : { createdAt },
      start: parseMode(storage.getItem(MODE_START_KEY)) ?? 'operator',
    });
  } catch {
    return siteMode({ storage: false, chosen: pressed, account: null, start: 'operator' });
  }
}

export const serverMode = (): SiteMode => 'operator';

/** A press here, in another tab, or the account's choice arriving after a sign-in: every tab shows the last one pressed. */
export function subscribeToMode(listener: () => void): () => void {
  listeners.add(listener);
  const offAccount = subscribeToAccountSettings(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith('debaser.site.mode')) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    offAccount();
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export function chooseMode(mode: SiteMode): void {
  try {
    window.localStorage.setItem(MODE_KEY, mode);
    pressed = null;
    noteSettingChanged('mode');
  } catch {
    pressed = mode;
  }
  tell();
}

/**
 * Who is signed in, once that is known (`VisitorModeKeeper`); null is signed out. `loaded` says the account's saved settings
 * have arrived: a newcomer's account is not marked before, so a mode saved on another computer is never flashed past.
 */
export function noteAccount(account: { createdAt: string } | null, loaded: boolean): void {
  try {
    const storage = window.localStorage;
    if (account === null) storage.removeItem(MODE_ACCOUNT_KEY);
    else if (loaded || !accountIsNew(account.createdAt)) {
      storage.setItem(MODE_ACCOUNT_KEY, account.createdAt);
      storage.setItem(MODE_START_KEY, startAfterSignIn(parseMode(storage.getItem(MODE_START_KEY)) ?? 'operator', account.createdAt));
    }
  } catch {
    // No storage: OPERATOR, whoever it is.
  }
  tell();
}

/**
 * The script in <head>, first of all of them, so the browser's keys are read before the site has written any. The same rule
 * as `currentMode`; `Temp/check-visitor-mode.cjs` runs the two side by side.
 */
export function visitorModeBootScript(since: string | null = VISITOR_SINCE): string {
  return (
    `(function(){try{var s=window.localStorage;if(navigator.webdriver===true&&s.getItem('${MODE_DRIVE_KEY}')===null)return;` +
    `var v=function(x){return x==='visitor'||x==='operator'};var t=s.getItem('${MODE_START_KEY}');` +
    `if(!v(t)){t='visitor';for(var i=0;i<s.length;i++){var k=s.key(i)||'';if(k.slice(-6)!=='.drive'){t='operator';break}}s.setItem('${MODE_START_KEY}',t)}` +
    `var m=s.getItem('${MODE_KEY}');if(!v(m)){var c=s.getItem('${MODE_ACCOUNT_KEY}');m=c===null?t:Date.parse(c)>=Date.parse(${JSON.stringify(since)})?'visitor':'operator'}` +
    `if(m==='visitor')document.documentElement.setAttribute('${MODE_MARK}','visitor')}catch(e){}})();`
  );
}
