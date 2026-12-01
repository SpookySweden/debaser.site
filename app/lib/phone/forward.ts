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
  // MEDIA (step 4): /m/media is built. Only a plain address or a search is forwarded (PHONE_QUERY below).
  '/media': `${PHONE_ROOT}/media`,
};

/**
 * The query words a forwarded address may carry, per address (the coordinator, 2026-12-01: "Forward only when the phone
 * screen honours every word present; any other /media?... address stays on the desktop page. A shared link must never land
 * on a phone screen that silently drops what it pointed at."). An address not listed here takes any query.
 *
 * /media: the search's own words (`searchAddress` / `boxFromAddress` in app/lib/web/web-filters.ts), which the phone's
 * MEDIA reads exactly as the desktop does. Every other word desktop /media understands opens something the phone does
 * not draw yet, so it stays on the desktop: `art` (STREAM ART), `home` (YOUR YOUTUBE's own view), `list` (RECOMMENDED /
 * DISCOVER), and the windows any desktop page opens from its address (`watch`, `join`, `room`, `new`, `prelive`, `media`,
 * `music`, `mine`, `archive`, `vanity`, `queues`, `playlists`, `radio`, `third`, `desk`, `deskAuto`, `storage`, `arcade`,
 * `invite`, `challenge`, `game`, `floor`, `history`, `letter`, `search`, `reports`). The full table is in docs/phone.md.
 */
export const PHONE_QUERY: Readonly<Record<string, ReadonlySet<string>>> = {
  '/media': new Set(['q', 'in', 'type', 'from', 'vibe', 'lang', 'live', 'sort', 'dir']),
};

/**
 * Word values the phone does not draw yet, though their word is listed above: `in=kino` (KINO's titles and their WATCH
 * choices are the desktop's until their phone card lands, step 4b and after).
 */
const DESKTOP_VALUES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  '/media': { in: ['kino'] },
};

/**
 * `?layout=desktop` on any address: the phone's own way to open a desktop page that is forwarded (a DESKTOP key on a phone
 * screen), without saving a choice. Desktop pages never read it.
 */
export const STAY_ON_DESKTOP = { key: 'layout', value: 'desktop' } as const;

/** Whether the phone screen honours every word of this query (see PHONE_QUERY). */
export function queryFitsPhone(pathname: string, search: string): boolean {
  const query = new URLSearchParams(search);
  if (query.get(STAY_ON_DESKTOP.key) === STAY_ON_DESKTOP.value) return false;
  const allowed = Object.prototype.hasOwnProperty.call(PHONE_QUERY, pathname) ? PHONE_QUERY[pathname] : undefined;
  if (allowed === undefined) return true;
  const refused = Object.prototype.hasOwnProperty.call(DESKTOP_VALUES, pathname) ? DESKTOP_VALUES[pathname] : {};
  for (const [key, value] of query) {
    if (!allowed.has(key)) return false;
    const values = Object.prototype.hasOwnProperty.call(refused, key) ? refused[key] : [];
    if (values.includes(value.trim().toLowerCase())) return false;
  }
  return true;
}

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
  // A word the phone screen would drop keeps the desktop page, whoever asks (a shared link opens what it pointed at).
  if (!queryFitsPhone(pathname, search)) return null;
  // A saved choice wins: DESKTOP VIEW stays switched, PHONE VIEW does too (even on a computer).
  if (choice === 'desktop') return null;
  if (choice !== 'phone') {
    if (!mobile || bot) return null;
    if (NEEDS_SAVED_PHONE_CHOICE.has(pathname)) return null;
  }
  return `${target}${search}`;
}
