import { isDiscPath, offDisc } from '../disc/address';
import { MODULES, type ModuleKey } from '../ui/modules';
import { desktopRuleFor, PHONE_QUERY, type ForwardAsk } from './forward';
import { joinAskedFromSearch, joinHref } from '../watch/watch-window';
import { PHONE_ROOT } from './paths';
import { JOIN_ROOM_ID, phoneRoomAddress } from './rooms';

/**
 * Every place the phone's HOME has a tile for (SPEC-android-app.md, THE PHONE SHELL): the modules of the top bar
 * (`MODULES`, MODULOS itself excepted: on the phone it is the EDIT key) and the pages the desktop reaches from its side
 * panel and title bar. Pure, so a check can hold it.
 *
 * `phone` is the screen's address under /m. A screen not drawn for the phone yet still has an address: the catch-all page
 * there shows the "desktop only for now" card with a key to the desktop page (`desktop`). So a tile is never a dead end,
 * and when a step draws a screen, its folder simply takes the address over.
 */

export type DestinationKey = Exclude<ModuleKey, 'modules'> | 'files' | 'users' | 'comms' | 'search' | 'desk' | 'mymusic' | 'queue' | 'arcade' | 'account' | 'settings';

export type Destination = {
  key: DestinationKey;
  label: string;
  /** Its phone address. */
  phone: string;
  /** The desktop address the same thing lives at. */
  desktop: string;
  /** Drawn for the phone already (false: its address shows the "desktop only for now" card). */
  built: boolean;
  /** The module it is, when it is one: HOME orders tiles by the reader's MODULOS ticks. */
  module?: ModuleKey;
  /** Still being made on the desktop too: wears the WIP tag, as on the top bar. */
  wip?: boolean;
};

/** The phone address for a module, by its label: `/m/media`, `/m/stream`. */
const slug = (label: string): string => label.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Drawn for the phone so far. Each build step adds its keys here when its screen lands. */
const BUILT: ReadonlySet<DestinationKey> = new Set<DestinationKey>(['account', 'settings', 'web', 'mymusic', 'queue', 'cytube', 'forum', 'search', 'comms', 'users', 'home', 'recommendations', 'docs', 'tagstation', 'files', 'read', 'comic', 'desk', 'arcade', 'leaguebot']);

const fromModules: Destination[] = MODULES.filter((def) => def.href !== null && def.key !== 'modules').map((def) => {
  const key = def.key as Exclude<ModuleKey, 'modules'>;
  return {
    key,
    label: def.label,
    phone: `${PHONE_ROOT}/${slug(def.label)}`,
    desktop: def.href as string,
    built: BUILT.has(key),
    module: def.key,
    wip: def.wip,
  };
});

const page = (key: DestinationKey, label: string, phoneSlug: string, desktop: string): Destination => ({
  key,
  label,
  phone: `${PHONE_ROOT}/${phoneSlug}`,
  desktop,
  built: BUILT.has(key),
});

/** The side panel's and title bar's own pages, in the order HOME lays them after the modules. */
const fixedPages: Destination[] = [
  page('mymusic', 'MY MUSIC', 'music', '/forum?music=1'),
  page('queue', 'QUEUE', 'queue', '/forum?queues=1'),
  page('comms', 'COMMS', 'comms', '/comms'),
  page('search', 'SEARCH', 'search', '/forum?search=1'),
  page('desk', 'YOUR DESK', 'desk', '/forum?desk=1'),
  page('files', 'FILES', 'files', '/files'),
  page('users', 'USERS', 'users', '/users'),
  page('arcade', 'ARCADE', 'arcade', '/forum?arcade=1'),
  page('account', 'ACCOUNT', 'account', '/account'),
  page('settings', 'SETTINGS', 'settings', '/account'),
];

export const DESTINATIONS: readonly Destination[] = [...fromModules, ...fixedPages];

export function destination(key: DestinationKey): Destination | undefined {
  return DESTINATIONS.find((place) => place.key === key);
}

/**
 * Where a tile, a thumb-bar key or a link to a place goes (the coordinator, 2026-12-01): its phone screen when built,
 * otherwise straight to its desktop page in one tap (the tile wears a DESKTOP tag). The "desktop only for now" card is
 * left for an /m address typed in or shared. The proxy never forwards an unbuilt desktop address back here.
 */
export function placeHref(place: Destination): string {
  return place.built ? place.phone : place.desktop;
}

/** The destination a phone address belongs to: `/m/media/anything` is MEDIA's. */
export function destinationForPhonePath(pathname: string): Destination | undefined {
  return DESTINATIONS.find((place) => pathname === place.phone || pathname.startsWith(`${place.phone}/`));
}

/**
 * The desktop page that shows what this phone screen shows (the top line's DESKTOP key, R1201-18): HOME's is the board,
 * a place's is its desktop page, and an address with no place (one typed in) the board too. A search goes along only
 * where the desktop page reads the same words (PHONE_QUERY: MEDIA's `?q=moon` opens the desktop MEDIA on `moon`).
 *
 * The same thing first, not only its area (R1205-04): a screen a forward lands on goes back to that forward's desktop
 * address with its parts (`/m/read/<ref>` → `/read/<ref>`, `/m/profile/<id>` → `/profile/<id>`, `/m/comic/1/2` →
 * `/comic/1/2`); a screen of the phone's own goes to the desktop window that shows it (PHONE_OWN); then the area.
 *
 * A page on THE DISC is the phone screen it stands for (`/m/disc/read/<ref>` is `/m/read/<ref>`), so it comes back the same.
 */
export function desktopAddressFor(asked: string, search: string): string {
  const pathname = offDisc(asked);
  if (pathname === PHONE_ROOT || pathname === `${PHONE_ROOT}/`) return '/forum';
  const back = desktopRuleFor(pathname);
  if (back !== null) return withWords(back.address, back.rule, search);
  // A room's own link keeps its secret: without it there is no room to show.
  if (pathname === phoneRoomAddress(JOIN_ROOM_ID)) {
    const join = joinAskedFromSearch(search);
    return join === null ? '/forum' : joinHref(join);
  }
  for (const [shape, desktop] of PHONE_OWN) {
    const found = shape.exec(pathname);
    if (found !== null) return desktop(found[1] ?? '');
  }
  const place = destinationForPhonePath(pathname);
  if (place === undefined) return '/forum';
  if (place.desktop.includes('?')) return place.desktop;
  return withWords(place.desktop, place.desktop, search);
}

/** The handlers under /m that are not screens (`app/m/<name>/route.ts`): a computer reaches them as a phone does. */
export const PHONE_ROUTES: readonly string[] = [`${PHONE_ROOT}/switch`, `${PHONE_ROOT}/queue`];

/**
 * Where a computer asking for a phone address is sent instead, or null to leave it (R1205-28, push 1; Luke, 2026-12-05:
 * "Phone swipe + desktop links"): a link to `/m/...` opened on a computer (shared from a phone, or typed) opens the desktop
 * page that shows the same thing (`desktopAddressFor`), as `phoneForward` sends a phone the other way. A saved PHONE
 * choice keeps the phone layout anywhere (the LAYOUT switch's promise); a phone, and a phone with DESKTOP saved (it
 * chose to open this address), stay. A crawler is sent on too: it keeps the desktop pages. Lives here, not in
 * forward.ts, because `desktopAddressFor` reads forward.ts (one way only).
 */
export function desktopForward({ pathname, search, choice, mobile, bot, phoneSign }: ForwardAsk): string | null {
  if (pathname !== PHONE_ROOT && !pathname.startsWith(`${PHONE_ROOT}/`)) return null;
  // Not a screen: the LAYOUT switch (it saves the choice a computer asks for, then sends it on) and the queue's answer.
  if (PHONE_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))) return null;
  // THE DISC (docs/disc.md) has no desktop page to send a computer to: it opens by its address wherever one is.
  if (isDiscPath(pathname)) return null;
  if (choice === 'phone') return null;
  // Any sign of a phone keeps /m: the hint and the user agent can disagree (Chrome re-asks a forwarded request with ?0).
  if ((mobile || (phoneSign ?? mobile)) && !bot) return null;
  return desktopAddressFor(pathname, search);
}

/**
 * The phone's own screens that no forward lands on, and the desktop address that opens the same thing: one post (the
 * board at its anchor, `threadDomId`), one letter and one room (their windows over the board: `letterIdFromSearch`,
 * `watchHref`), REPORTS (its window). Each id is carried as written in the address.
 */
const PHONE_OWN: ReadonlyArray<readonly [RegExp, (id: string) => string]> = [
  [/^\/m\/thread\/([^/]+)$/, (id) => `/forum#thread-${id}`],
  [/^\/m\/letters\/([A-Za-z0-9-]{1,64})$/, (id) => `/forum?letter=${id}`],
  // Encoded as `watchHref` does, so an id holding `&` or `=` can never add a word of its own to the board's address.
  [/^\/m\/room\/([^/]+)$/, (id) => `/forum?watch=${encodeURIComponent(asWritten(id))}`],
  [/^\/m\/reports$/, () => '/forum?reports=1'],
];

/** An address part as its page reads it (`decodeURIComponent`), or as it stands when it is not valid encoding. */
function asWritten(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** `address` with the words of `search` its rule's desktop page reads (PHONE_QUERY), or none when it lists none. */
function withWords(address: string, rule: string, search: string): string {
  const words = Object.prototype.hasOwnProperty.call(PHONE_QUERY, rule) ? PHONE_QUERY[rule] : undefined;
  if (words === undefined) return address;
  const kept = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) if (words.has(key)) kept.append(key, value);
  const query = kept.toString();
  return query === '' ? address : `${address}?${query}`;
}

export function isDestinationKey(value: unknown): value is DestinationKey {
  return typeof value === 'string' && DESTINATIONS.some((place) => place.key === value);
}
