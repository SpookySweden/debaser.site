/**
 * The logo of each platform SEARCH's rows come from, by the site it is, and the letters that stand until it is there (nothing
 * is drawn: art.md). Pure and client-safe: the server takes these hosts from anybody, any other only if it just sent it.
 */
import type { WebPlatform } from '../types';

export type RowLogo = { host: string; letters: string; /** A web site's: the search's proof it sent this host. */ pass?: string };

export const PLATFORM_LOGOS: Partial<Record<WebPlatform, RowLogo>> = {
  youtube: { host: 'www.youtube.com', letters: 'YT' },
  twitch: { host: 'www.twitch.tv', letters: 'TW' },
  internet_archive: { host: 'archive.org', letters: 'IA' },
  peertube: { host: 'joinpeertube.org', letters: 'PT' },
  openverse: { host: 'openverse.org', letters: 'OV' },
  wikimedia_commons: { host: 'commons.wikimedia.org', letters: 'WC' },
  vimeo: { host: 'vimeo.com', letters: 'VM' },
  books: { host: 'openlibrary.org', letters: 'BK' },
  audiobooks: { host: 'librivox.org', letters: 'LV' },
  standard_ebooks: { host: 'standardebooks.org', letters: 'SE' },
};

export const PLATFORM_ICON_HOSTS: ReadonlySet<string> = new Set(Object.values(PLATFORM_LOGOS).flatMap((logo) => (logo === undefined ? [] : [logo.host])));

/** A host name and nothing else: no address in numbers, no port, no path. */
export const ICON_HOST = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/;

/** A web site's logo: its own host, and the first two letters of its name until the icon is there. Null when it has none. */
export function siteLogo(address: string, pass?: string): RowLogo | null {
  let host: string;
  try {
    host = new URL(address).hostname.toLowerCase();
  } catch {
    return null;
  }
  return ICON_HOST.test(host) ? { host, letters: host.replace(/^www\./, '').slice(0, 2).toUpperCase(), ...(typeof pass === 'string' ? { pass } : {}) } : null;
}
