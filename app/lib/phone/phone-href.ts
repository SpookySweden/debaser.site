import { arcadeFocusFromSearch, type ArcadeFocus } from '../games/arcade-window';
import { letterIdFromSearch } from '../letters/letter-window';
import { watchFocusFromSearch } from '../watch/watch-window';
import { phoneForward } from './forward';
import { PHONE_ROOT, isPhonePath } from './paths';
import { phoneRoomAddress } from './rooms';

/**
 * Where a link drawn by the desktop's own insides goes on the phone (SPEC-android-app.md, step 8; android-step8-plan.md,
 * "phone links"). The phone mounts the desktop's thread cards, comment lists and menus as they are, and their links name
 * desktop addresses (`/forum#thread-x`, `/media?q=moon`). `PhoneLinks` asks this table on a tap: a phone screen when one is
 * built, else null and the link opens its desktop page, as a HOME tile for an unbuilt place does.
 *
 * Pure (no window, no store), so `Temp/check-phone-href.cjs` holds the table without a browser. A reply's own address
 * (`#comment-<id>`) names no thread; `/m/forum` finds the thread on the board it has and moves on to it.
 */

/** The phone's address for one post. */
export function phoneThreadHref(threadId: string, commentId?: string): string {
  const base = `${PHONE_ROOT}/thread/${encodeURIComponent(threadId)}`;
  return commentId === undefined ? base : `${base}#comment-${encodeURIComponent(commentId)}`;
}

/** The phone's address for one letter (step 8c, LETTERS). */
export function phoneLetterHref(letterId: string): string {
  return `${PHONE_ROOT}/letters/${encodeURIComponent(letterId)}`;
}

/** REPORTS on the phone (step 8d): the moderators' list, where `?reports=1` (the bell's report alert) lands. */
export const PHONE_REPORTS_HREF = `${PHONE_ROOT}/reports`;

/** YOUR DESK on the phone (step 11a): where `?desk=1` (the desktop's DESK window) lands. */
export const PHONE_DESK_HREF = `${PHONE_ROOT}/desk`;

/**
 * The ARCADE on the phone (step 11b): the desktop window's three ways in (`arcadeHref`), as words on `/m/arcade`. The
 * floor, one invitation (the bell), or one account asked for a game (a profile's or a post's CHALLENGE).
 */
export function phoneArcadeHref(focus: ArcadeFocus): string {
  const base = `${PHONE_ROOT}/arcade`;
  switch (focus.kind) {
    case 'invite':
      return `${base}?invite=${encodeURIComponent(focus.inviteId)}`;
    case 'challenge':
      return `${base}?challenge=${encodeURIComponent(focus.opponentId)}&game=${focus.game}`;
    default:
      return base;
  }
}

/** A page's address, not `/api/...`, a build file (`/_next/...`) or a file with an extension (`/assets/x.png`). */
function isPageAddress(pathname: string): boolean {
  return !pathname.startsWith('/api/') && !pathname.startsWith('/_next/') && !/\.[A-Za-z0-9]+$/.test(pathname);
}

/** The id after a board address's prefix (`#thread-`), decoded as `readBoardAddress` does, or null. */
function idAfter(hash: string, prefix: string): string | null {
  if (!hash.startsWith(prefix)) return null;
  const raw = hash.slice(prefix.length);
  if (raw.length === 0) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * The phone address for `href` as a link on the page at `base` (the full address it is on) names it, or null to leave the
 * link alone. Resolved against the page, so `#` or `?x` stays the phone page it is on. Only an address on this
 * site is ever taken: another site, `mailto:`, a file, `/api/...` and an address the phone already has (`/m/...`) all come
 * back null.
 */
export function phoneHref(href: string, base: string): string | null {
  let url: URL;
  let page: URL;
  try {
    page = new URL(base);
    url = new URL(href, page);
  } catch {
    return null;
  }
  if (url.origin !== page.origin) return null;
  const { pathname, search, hash } = url;
  if (isPhonePath(pathname)) return null;

  // A letter (step 8c): `?letter=<id>` opens its window over any desktop page; on the phone it is its own screen, from
  // whatever page the link names (a profile, the board, a message). Pages only: an `/api/...` or file address that happens
  // to carry the word keeps its own job.
  const letter = isPageAddress(pathname) ? letterIdFromSearch(search) : null;
  if (letter !== null) return phoneLetterHref(letter);
  // REPORTS (step 8d): `?reports` opens the moderators' window over any desktop page (`ReportsAddress`); here its screen.
  if (isPageAddress(pathname) && new URLSearchParams(search).has('reports')) return PHONE_REPORTS_HREF;
  // YOUR DESK (step 11a): `?desk` opens the DESK window over any desktop page (`deskRequested`); here its screen.
  if (isPageAddress(pathname) && new URLSearchParams(search).has('desk')) return PHONE_DESK_HREF;
  // The ARCADE (step 11b): `?arcade`, `?invite=<id>` or `?challenge=<id>&game=<id>` opens the arcade window over any
  // desktop page (read by the window's own `arcadeFocusFromSearch`); here its screen, asked the same thing.
  const arcade = isPageAddress(pathname) ? arcadeFocusFromSearch(search) : null;
  if (arcade !== null) return phoneArcadeHref(arcade);
  // A room (step 11a, the desk's LIVE NOW): `?watch=<id>` opens the room's window over any desktop page; the phone has the
  // room full screen. A room not on yet (`?watch=new`) and a private room's link (`&join=`) keep the desktop page.
  const watch = isPageAddress(pathname) ? watchFocusFromSearch(search) : null;
  if (watch !== null && watch.kind === 'room' && !new URLSearchParams(search).has('join')) return phoneRoomAddress(watch.roomId);

  if (pathname === '/forum') {
    // One post, one reply, one tag: the board's own anchors (app/lib/forum/anchors.ts), whatever the query says.
    const thread = idAfter(hash, '#thread-');
    if (thread !== null) return phoneThreadHref(thread);
    if (idAfter(hash, '#comment-') !== null) return `${PHONE_ROOT}/forum${hash}`;
    const tag = idAfter(hash, '#tag-');
    if (tag !== null) return `${PHONE_ROOT}/forum?tags=${encodeURIComponent(tag)}`;
  }

  // Every other built place: the proxy's own rule, as if a phone that chose PHONE VIEW had asked (a word the phone screen
  // would drop keeps the desktop page here too).
  const forwarded = phoneForward({ pathname, search, choice: 'phone', mobile: true, bot: false });
  return forwarded === null ? null : `${forwarded}${hash}`;
}
