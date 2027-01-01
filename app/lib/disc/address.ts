import { musicTabAddress } from '../phone/music/tabs';
import { PHONE_ROOT } from '../phone/paths';

/**
 * THE DISC's addresses (docs/disc.md): `/m/disc` is the whole record, `/m/disc/<anything>` is the phone screen
 * `/m/<anything>` on it. One rule both ways, so every phone address has a place on the record and the two never drift.
 */
export const DISC_ROOT = `${PHONE_ROOT}/disc`;

export function isDiscPath(pathname: string | null | undefined): boolean {
  return pathname === DISC_ROOT || (pathname ?? '').startsWith(`${DISC_ROOT}/`);
}

/**
 * Every screen the record has (`DiscScreen.tsx`), by its address under `/m/disc`; `*` is one part that varies. A phone
 * address that is not here (a place with no phone screen yet, a handler) is never taken onto the record: it opens at `/m`,
 * never on an empty page. `Temp/check-disc-default.cjs` holds this list against DiscScreen's cases and the pages under `app/m`.
 */
export const DISC_SCREENS: readonly string[] = [
  '/media', '/media/book/*', '/music', '/room', '/room/*', '/stream', '/you', '/profile/*', '/settings', '/account',
  '/forum', '/thread/*', '/comms', '/users', '/letters/*', '/notifications', '/desk', '/reports', '/search',
  '/arcade', '/leaguebot', '/comic', '/comic/*', '/comic/*/*', '/lore', '/lore/*', '/docs', '/docs/*', '/files', '/discover',
  '/recommendations', '/read', '/read/*', '/projects', '/projects/debaser', '/concepts', '/notes', '/links',
];

/** Whether the record has a screen for an address under it (`/thread/x`); the whole record itself is `/`. */
export function discHas(path: string): boolean {
  if (path === '/' || path === '') return true;
  const parts = path.replace(/\/$/, '').split('/');
  return DISC_SCREENS.some((screen) => {
    const wanted = screen.split('/');
    return wanted.length === parts.length && wanted.every((piece, at) => (piece === '*' ? parts[at] !== '' : piece === parts[at]));
  });
}

/** The record's address for a phone address (`/m/thread/x?y#z`), or null when it is not one or the record has no such screen. */
export function discAddress(phone: string): string | null {
  const found = /^([^?#]*)([^]*)$/.exec(phone);
  const pathname = found?.[1] ?? '';
  const words = found?.[2] ?? '';
  // QUEUE's own address only forwards to MY MUSIC's tab (`app/m/queue/route.ts`): straight there, never by two steps.
  if (pathname === `${PHONE_ROOT}/queue`) return `${DISC_ROOT}${musicTabAddress('queue').slice(PHONE_ROOT.length)}`;
  if (pathname === PHONE_ROOT || pathname === `${PHONE_ROOT}/`) return `${DISC_ROOT}${words}`;
  if (!pathname.startsWith(`${PHONE_ROOT}/`)) return null;
  const rest = pathname.slice(PHONE_ROOT.length);
  return discHas(rest) ? `${DISC_ROOT}${rest}${words}` : null;
}

/** What is under `/m/disc`: `/media`, or `/` for the whole record. */
export function underDisc(pathname: string): string {
  const rest = pathname.startsWith(DISC_ROOT) ? pathname.slice(DISC_ROOT.length) : '';
  return rest === '' ? '/' : rest;
}

/** The phone layout's own address for a page on the record (`/m/disc/thread/x` is `/m/thread/x`); any other path as it is. */
export function offDisc(pathname: string): string {
  if (!isDiscPath(pathname)) return pathname;
  const rest = underDisc(pathname);
  return rest === '/' ? PHONE_ROOT : `${PHONE_ROOT}${rest}`;
}
