import type { LayoutChoice } from './layout-choice';
import { PHONE_ROOT } from './paths';

/**
 * Who the root `proxy.ts` sends to the phone layout, and where (SPEC-android-app.md, step 3; Luke, 2026-11-30: "Every
 * phone visitor now"). Pure, so `Temp/check-phone-parity.cjs` holds it without a server.
 *
 * Only a desktop address whose phone screen is BUILT is forwarded (the coordinator, 2026-12-01): every other desktop
 * address opened on a phone (a shared link to the board, a lore page, `/forum?music=1`) is the desktop page exactly as
 * before, until its phone screen lands and its step adds it here. `/forum` is NOT a front door: the board and everything
 * that opens over it (`/forum?music=1`, `?search=1`, `?arcade=1`...) stays reachable on a phone.
 */
export const PHONE_FORWARDS: Readonly<Record<string, string>> = {
  // The site's front door. On the desktop `/` hands over to the board; on a phone HOME is the front page.
  '/': PHONE_ROOT,
  // The account page (and where Google sends a sign-in back to): /m/account is built.
  '/account': `${PHONE_ROOT}/account`,
};

/**
 * Forwarded only for someone who chose PHONE VIEW, never by the phone check alone (the coordinator, 2026-12-01, (a2)).
 * Google sends a sign-in back to `/account` with the session after a `#`, which never reaches the server, so the proxy
 * cannot tell a sign-in coming back from a plain visit. Until Luke has signed in with Google on his phone through the
 * forward and said it worked, a phone with no saved choice keeps today's desktop `/account`. When he has: take
 * `/account` out of this set (one line) and the parity check's matching test.
 */
export const NEEDS_SAVED_PHONE_CHOICE: ReadonlySet<string> = new Set(['/account']);

export type ForwardAsk = {
  pathname: string;
  /** The query, with its `?`, or ''. Kept on the forward. */
  search: string;
  /** The saved choice (the `debaser-layout` cookie), or null when there is none. */
  choice: LayoutChoice | null;
  /** Next's `userAgent(request).device.type === 'mobile'`: a phone. Tablets and computers are not. */
  mobile: boolean;
  /** Next's `userAgent(request).isBot`: a search engine's crawler keeps the desktop pages. */
  bot: boolean;
};

/** The phone address to send this request to, or null to leave it alone. */
export function phoneForward({ pathname, search, choice, mobile, bot }: ForwardAsk): string | null {
  if (!Object.prototype.hasOwnProperty.call(PHONE_FORWARDS, pathname)) return null;
  const target = PHONE_FORWARDS[pathname];
  // A saved choice wins: DESKTOP VIEW stays switched, PHONE VIEW does too (even on a computer).
  if (choice === 'desktop') return null;
  if (choice !== 'phone') {
    if (!mobile || bot) return null;
    if (NEEDS_SAVED_PHONE_CHOICE.has(pathname)) return null;
  }
  return `${target}${search}`;
}
