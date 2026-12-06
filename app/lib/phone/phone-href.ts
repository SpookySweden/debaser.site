import { phoneForward } from './forward';
import { PHONE_ROOT, isPhonePath } from './paths';
import { phoneWindowAddress } from './window-words';

// The windows' phone addresses live in window-words.ts (the proxy reads them too); the phone's own screens import them here.
export { PHONE_DESK_HREF, PHONE_REPORTS_HREF, PHONE_SEARCH_HREF, phoneArcadeHref, phoneLetterHref } from './window-words';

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

  if (pathname === '/forum') {
    // One post, one reply, one tag: the board's own anchors (app/lib/forum/anchors.ts), whatever the query says (a window
    // word too: the link is about that post).
    const thread = idAfter(hash, '#thread-');
    if (thread !== null) return phoneThreadHref(thread);
    if (idAfter(hash, '#comment-') !== null) return `${PHONE_ROOT}/forum${hash}`;
    const tag = idAfter(hash, '#tag-');
    if (tag !== null) return `${PHONE_ROOT}/forum?tags=${encodeURIComponent(tag)}`;
  }

  // A window opened from the address (a letter, REPORTS, YOUR DESK, the ARCADE, a room, MY MUSIC, the QUEUES, SEARCH): on
  // the phone each is its own screen, from whatever page the link names (window-words.ts, which the proxy asks too).
  const opened = phoneWindowAddress(pathname, search);
  if (opened !== null) return opened;

  // Every other built place: the proxy's own rule, as if a phone that chose PHONE VIEW had asked (a word the phone screen
  // would drop keeps the desktop page here too).
  const forwarded = phoneForward({ pathname, search, choice: 'phone', mobile: true, bot: false });
  return forwarded === null ? null : `${forwarded}${hash}`;
}
