import { createWindowSlot } from '../ui/window-slot';
import { unfoldWindow } from '../ui/folded-windows';

/**
 * THE ACCOUNT window (R1202-12 THE DOCK step 6, SPEC-dock.md; Luke, 2026-12-02: "add a few more like media, forum, account,
 * etc and have them each open uniquely curated windows suiting to their purpose and contents, os remaining as the old
 * way"). The dock's ACCOUNT key opens it over whatever page is up, and it shows more as it grows:
 *   small  - your card (picture, name with its lamp, your status line), your notifications, SIGN OUT;
 *   wider  - adds the constitution and theme switches and the windows' reset;
 *   big    - nearly the whole account page: your profile's keys, the account's details, your board activity, PRIVACY.
 * A guest gets one card that goes to the account page to log in or make an account.
 * Its open-or-shut lives here, apart from every page, as the FORUM's does (`../forum/forum-window.ts`). `?accountwin=1`
 * on any page opens it.
 */

export type AccountWindowState = { open: boolean };

const SHUT: AccountWindowState = { open: false };
const slot = createWindowSlot<AccountWindowState>(SHUT);

export const accountWindowState = slot.state;
export const accountWindowServerState = (): AccountWindowState => SHUT;
export const subscribeToAccountWindow = slot.subscribe;

export function openAccountWindow(): void {
  unfoldWindow('account');
  if (!slot.state().open) slot.set({ open: true });
}

export function closeAccountWindow(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleAccountWindow(): void {
  // Folded away, a press brings it back rather than shutting it.
  if (slot.state().open && !unfoldWindow('account')) closeAccountWindow();
  else openAccountWindow();
}

export const ACCOUNT_WINDOW_PARAM = 'accountwin';

export function accountWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get(ACCOUNT_WINDOW_PARAM) !== null;
}

/** The address left once the window's word is taken out of it: the page's own part, as it was. */
export function withoutAccountWindow(search: string): string {
  const rest = new URLSearchParams(search.replace(/^\?/, ''));
  rest.delete(ACCOUNT_WINDOW_PARAM);
  return rest.toString();
}

/** The window's box: small on its first opening, a column beside the page; it grows by hand or by FILL. */
export const ACCOUNT_WINDOW = { size: { w: 360, h: 520 }, min: { w: 300, h: 280 } } as const;

/** The window's three sizes, read off the width its body has, at the FORUM and MEDIA windows' breaks. */
export type AccountTier = 'small' | 'wider' | 'big';
export const ACCOUNT_TIER_WIDER = 560;
export const ACCOUNT_TIER_BIG = 900;

export function accountTier(width: number): AccountTier {
  if (width >= ACCOUNT_TIER_BIG) return 'big';
  if (width >= ACCOUNT_TIER_WIDER) return 'wider';
  return 'small';
}

/**
 * What stays on the account page and is never drawn in the window, at any size (the coordinator, 2026-12-04: "password,
 * the Google link, delete account and the lost-account window stay on /account, reached by OPEN IN OS, never in the
 * floating window"): a window that floats over any page is the wrong place for the keys that change how you get in or
 * end the account. Each is named by the mark its part wears on the page and the words on its keys, so a check and a drive
 * can look for it in what the window draws.
 */
export const ACCOUNT_PAGE_ONLY = [
  { part: 'password', selector: 'input[type="password"]', words: /PASSWORD/, what: 'CHANGE PASSWORD, CHANGE EMAIL and the LOG IN form' },
  { part: 'google link', selector: '[data-account-google]', words: /GOOGLE/, what: 'LINK / UNLINK GOOGLE (AccountGoogleLink)' },
  { part: 'delete account', selector: '#danger-zone', words: /DELETE ACCOUNT|CLEAR LOCAL ACCOUNTS|DANGER ZONE/, what: 'the DANGER ZONE' },
  { part: 'lost account', selector: '[data-lost-account]', words: /GET IT BACK|OLD ACCOUNT/, what: 'the lost-account window (LostAccountWindow)' },
] as const;
