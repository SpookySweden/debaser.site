import { musicRequested, musicScreenRequested } from '../audio/music-window';
import { queueTabRequested, queuesRequested } from '../audio/queue-window';
import { arcadeFocusFromSearch, type ArcadeFocus } from '../games/arcade-window';
import { letterIdFromSearch } from '../letters/letter-window';
import { searchRequested } from '../search/site-search';
import { joinAskedFromSearch, watchFocusFromSearch } from '../watch/watch-window';
import { musicTabAddress } from './music/tabs';
import { PHONE_ROOT, isPhonePath } from './paths';
import { phoneJoinAddress, phoneRoomAddress } from './rooms';

/**
 * A desktop window opened from an address, and its phone screen (R1201-18's last piece; step 8c onwards). On a computer
 * `?letter=<id>`, `?arcade`, `?watch=<id>`... open a window over whatever page the address names; on the phone each
 * window is a screen of its own. One table for both ways a phone meets such an address: a link tapped inside the phone
 * (`phoneHref`, phone-href.ts) and a shared link opened on a phone (`phoneForward`, forward.ts, which the proxy runs).
 *
 * Each window's own reader decides whether the address asks for it, the same function the desktop window reads its
 * address with, so the two can't drift. They are plain word reads (their files hold a store and nothing of the browser),
 * so the proxy runs them as they are. Pure and server-safe; kept apart from phone-href.ts so forward.ts can use it without
 * an import loop (phone-href.ts imports forward.ts).
 *
 * Only the window's own values cross (the letter's id, the invitation, the room, the search's words, the tab): every other
 * word on the address is dropped, as the phone screen reads none of them.
 */

/** The phone's address for one letter (step 8c, LETTERS). */
export function phoneLetterHref(letterId: string): string {
  return `${PHONE_ROOT}/letters/${encodeURIComponent(letterId)}`;
}

/** REPORTS on the phone (step 8d): the moderators' list, where `?reports=1` (the bell's report alert) lands. */
export const PHONE_REPORTS_HREF = `${PHONE_ROOT}/reports`;

/** YOUR DESK on the phone (step 11a): where `?desk=1` (the desktop's DESK window) lands. */
export const PHONE_DESK_HREF = `${PHONE_ROOT}/desk`;

/** SEARCH on the phone (step 8b). */
export const PHONE_SEARCH_HREF = `${PHONE_ROOT}/search`;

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
export function isPageAddress(pathname: string): boolean {
  return !pathname.startsWith('/api/') && !pathname.startsWith('/_next/') && !/\.[A-Za-z0-9]+$/.test(pathname);
}

/**
 * The phone screen of the window this desktop address opens, or null when it opens none the phone has (and the address is
 * read as a page, as before). Pages only: an `/api/...` or file address that happens to carry a word keeps its own job, and
 * an address already on the phone is left alone.
 */
export function phoneWindowAddress(pathname: string, search: string): string | null {
  if (!isPageAddress(pathname) || isPhonePath(pathname)) return null;
  const words = new URLSearchParams(search);
  // A room's own link (`?join=<secret>`, with or without `?watch=`), before any other window it also names, so the room is never lost.
  const join = joinAskedFromSearch(search);
  if (join !== null) return phoneJoinAddress(join);
  // A room not on yet (`?watch=new`) is not on the phone: the whole address keeps the desktop page, for the same reason.
  if (words.has('join') || words.get('watch') === 'new') return null;

  // A letter (step 8c): its own screen, from whatever page the link names (a profile, the board, a message).
  const letter = letterIdFromSearch(search);
  if (letter !== null) return phoneLetterHref(letter);
  // REPORTS (step 8d) and YOUR DESK (step 11a): `?reports` / `?desk` (`ReportsAddress`, `deskRequested`).
  if (words.has('reports')) return PHONE_REPORTS_HREF;
  if (words.has('desk')) return PHONE_DESK_HREF;
  // The ARCADE (step 11b): `?arcade`, `?invite=<id>` or `?challenge=<id>&game=<id>`, asked the same thing.
  const arcade = arcadeFocusFromSearch(search);
  if (arcade !== null) return phoneArcadeHref(arcade);
  // A room (step 11a): `?watch=<id>`, the room full screen (not on yet, or private: above).
  const watch = watchFocusFromSearch(search);
  if (watch !== null && watch.kind === 'room') return phoneRoomAddress(watch.roomId);
  // MY MUSIC (step 5): `?music=1` or `?music=mine` is the reader's own music, MY MUSIC's own tab. VANITY isn't on the phone.
  if (musicRequested(search) && musicScreenRequested(search) !== 'vanity') return musicTabAddress('mine');
  // The QUEUES window (step 5): its three tabs are tabs of MY MUSIC on the phone.
  if (queuesRequested(search)) {
    const tab = queueTabRequested(search);
    return musicTabAddress(tab === 'radio' ? 'radio' : tab === 'third' ? 'lists' : 'queue');
  }
  // SEARCH (step 8b): `?search=1` opens it empty, `?search=<words>` with those words (SearchWindow.tsx reads it so).
  if (searchRequested(search)) {
    const asked = words.get('search') === '1' ? '' : (words.get('search') ?? '').trim();
    return asked === '' ? PHONE_SEARCH_HREF : `${PHONE_SEARCH_HREF}?q=${encodeURIComponent(asked)}`;
  }
  return null;
}
