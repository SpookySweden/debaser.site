import { PEERTUBE_INSTANCES } from '../web/hosts';

/**
 * MEDIA IN ORDINARY TABS (SPEC-up-next.md step 8; Luke, 2026-11-30: "Build both (Recommended)"): the rules for one line, pure.
 * The DEBASER extension notes what plays 30 seconds or more on the media sites, only while its own switch is on; debaser.site's
 * page takes those lines from it and keeps them on the account (`tab-watches.ts`). What the extension hands over is a stranger's
 * until checked here, and the database checks it again (`tab_watches_note`).
 */

export type TabSite = 'youtube' | 'archive' | 'vimeo' | 'bandcamp' | 'twitch' | 'soundcloud' | 'peertube';

/** One thing played in a tab, as the extension hands it over. Times are milliseconds. */
export type TabLine = { address: string; title: string; seconds: number; length: number | null; first: number; last: number };

/** At least this many seconds played before anything is noted (SPEC step 8). */
export const TAB_MIN_SECONDS = 30;
/** One hand-over says at most this many seconds of one thing (a day). */
const TAB_MOST_SECONDS = 86_400;
/** A length past this (100 hours) is not a length. */
const TAB_MOST_LENGTH = 360_000;
/** The database takes at most this many lines a call. */
export const TAB_LINES_A_CALL = 200;
export const TAB_KEEP_DAYS = 90;
export const TAB_MOST_LINES = 2000;
const DAY_MS = 86_400_000;

const onHost = (host: string, of: string) => host === of || host.endsWith(`.${of}`);

/** Which media site an https address is on, or null for any other site (the same list as the database's `tab_watch_site`). */
export function tabSite(address: string): TabSite | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || (url.port !== '' && url.port !== '443')) return null;
  const host = url.hostname.toLowerCase();
  if (onHost(host, 'youtube.com') || onHost(host, 'youtu.be')) return 'youtube';
  if (onHost(host, 'archive.org')) return 'archive';
  if (onHost(host, 'vimeo.com')) return 'vimeo';
  if (onHost(host, 'bandcamp.com')) return 'bandcamp';
  if (onHost(host, 'twitch.tv')) return 'twitch';
  if (onHost(host, 'soundcloud.com')) return 'soundcloud';
  if (PEERTUBE_INSTANCES.includes(host)) return 'peertube';
  return null;
}

/** The site's own name for a line's list. */
export const TAB_SITE_NAMES: Record<TabSite, string> = {
  youtube: 'YOUTUBE',
  archive: 'INTERNET ARCHIVE',
  vimeo: 'VIMEO',
  bandcamp: 'BANDCAMP',
  twitch: 'TWITCH',
  soundcloud: 'SOUNDCLOUD',
  peertube: 'PEERTUBE',
};

const field = (value: unknown, name: string): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[name] : undefined);
const count = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : null);

/**
 * What the extension handed over, as lines the site may keep: media sites only, https only, 30 seconds or more, a title of plain
 * words, times within the last 90 days and not ahead of now. Anything else is dropped, never mended. At most `TAB_MOST_LINES`.
 */
export function tabLinesFrom(value: unknown, now: number): TabLine[] {
  if (!Array.isArray(value)) return [];
  const lines: TabLine[] = [];
  const oldest = now - TAB_KEEP_DAYS * DAY_MS;
  for (const each of value.slice(0, TAB_MOST_LINES)) {
    const address = field(each, 'address');
    if (typeof address !== 'string' || address.length < 9 || address.length > 2000 || tabSite(address) === null) continue;
    const seconds = count(field(each, 'seconds'));
    if (seconds === null || seconds < TAB_MIN_SECONDS) continue;
    const length = count(field(each, 'length'));
    const title = field(each, 'title');
    const first = count(field(each, 'first')) ?? now;
    const last = count(field(each, 'last')) ?? now;
    const at = (time: number) => Math.min(now, Math.max(oldest, time));
    lines.push({
      address,
      title: typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 300) : '',
      seconds: Math.min(seconds, TAB_MOST_SECONDS),
      length: length !== null && length >= 1 && length <= TAB_MOST_LENGTH ? length : null,
      first: at(first),
      last: Math.max(at(first), at(last)),
    });
  }
  return lines;
}

/** One kept line, as the PRIVACY tab lists it and suggestions read it. */
export type TabWatch = { address: string; title: string; site: TabSite; seconds: number; length: number | null; firstAt: string; lastAt: string };

/**
 * The lines added to what is kept (the mock site's copy; the database does the same in `tab_watches_note`): the same address adds
 * its seconds and keeps its first time; newest first; past 90 days and past 2000 go.
 */
export function mergeTabWatches(kept: readonly TabWatch[], lines: readonly TabLine[], now: number): TabWatch[] {
  const byAddress = new Map(kept.map((watch) => [watch.address, watch]));
  for (const line of lines) {
    const site = tabSite(line.address);
    if (site === null) continue;
    const before = byAddress.get(line.address);
    const firstAt = new Date(line.first).toISOString();
    const lastAt = new Date(line.last).toISOString();
    byAddress.set(
      line.address,
      before === undefined
        ? { address: line.address, title: line.title, site, seconds: line.seconds, length: line.length, firstAt, lastAt }
        : {
            ...before,
            title: line.title || before.title,
            seconds: Math.min(before.seconds + line.seconds, 10_000_000),
            length: line.length ?? before.length,
            firstAt: firstAt < before.firstAt ? firstAt : before.firstAt,
            lastAt: lastAt > before.lastAt ? lastAt : before.lastAt,
          },
    );
  }
  const oldest = new Date(now - TAB_KEEP_DAYS * DAY_MS).toISOString();
  return [...byAddress.values()]
    .filter((watch) => watch.lastAt >= oldest)
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt))
    .slice(0, TAB_MOST_LINES);
}

/** "12 MIN OF 45", "40 S": how long it was played, and its length when known. */
export function playedWords(watch: Pick<TabWatch, 'seconds' | 'length'>): string {
  const words = (seconds: number) => (seconds < 120 ? `${seconds} S` : seconds < 7200 ? `${Math.round(seconds / 60)} MIN` : `${Math.round(seconds / 360) / 10} H`);
  return watch.length === null ? words(watch.seconds) : `${words(watch.seconds)} OF ${words(watch.length)}`;
}
