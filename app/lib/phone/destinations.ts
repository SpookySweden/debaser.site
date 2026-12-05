import { MODULES, type ModuleKey } from '../ui/modules';
import { PHONE_QUERY } from './forward';
import { PHONE_ROOT } from './paths';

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
const BUILT: ReadonlySet<DestinationKey> = new Set<DestinationKey>(['account', 'settings', 'web', 'mymusic', 'queue', 'cytube', 'forum', 'search', 'comms', 'users', 'home', 'recommendations', 'docs', 'tagstation', 'files', 'read', 'comic']);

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
 */
export function desktopAddressFor(pathname: string, search: string): string {
  const place = pathname === PHONE_ROOT || pathname === `${PHONE_ROOT}/` ? undefined : destinationForPhonePath(pathname);
  if (place === undefined) return '/forum';
  const words = Object.prototype.hasOwnProperty.call(PHONE_QUERY, place.desktop) ? PHONE_QUERY[place.desktop] : undefined;
  if (words === undefined || place.desktop.includes('?')) return place.desktop;
  const kept = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(search)) if (words.has(key)) kept.append(key, value);
  const query = kept.toString();
  return query === '' ? place.desktop : `${place.desktop}?${query}`;
}

export function isDestinationKey(value: unknown): value is DestinationKey {
  return typeof value === 'string' && DESTINATIONS.some((place) => place.key === value);
}
