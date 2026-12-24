import { safeFetchText, type FetchLike } from '../web/safe-fetch';
import { clean, importRead, splitArtists, type ImportRead, type PageLink } from './import-parse';
import type { SourceSong } from './match';

/**
 * Build 6 (SPEC-downloads-playlists.md, "Reading a Spotify / Apple Music link", Luke's answer 5): SERVER reads a public
 * Spotify or Apple Music playlist (or album) page for the list's name and songs. Server-only (safe-fetch).
 *
 * Said once: these are the platforms' own web pages, not an API. They can change shape without warning; when one does,
 * this reads nothing and the window says to paste the songs or upload a CSV instead (`PASTE_INSTEAD`). The forever-
 * project rule allows the method (core.md); the fallback is always there.
 *
 * - Spotify: the embed page (`open.spotify.com/embed/<playlist|album>/<id>`), whose `__NEXT_DATA__` holds the entity's
 *   name and `trackList` (title, `subtitle` = the artists joined by ", ", `duration` in ms). It lists at most 100
 *   songs. The same reading as spotify-url-info (MIT, microlinkhq, v3.3.3; not installed, a new dependency needs
 *   Luke's OK and this is the 30 lines it does).
 * - Apple Music: the playlist or album page, whose `serialized-server-data` holds a `trackLockup` section (title, the
 *   artists' links, the album link, `duration` in ms) and a header with the name and `trackCount`. Its
 *   `showPopularityIndicator` is never read (MEDIA never weighs popularity). When that shape is gone, the page's
 *   schema.org `MusicPlaylist` / `MusicAlbum` block still gives titles and lengths, without artists: read as THIN.
 */

export const SPOTIFY_HOSTS = ['open.spotify.com'] as const;
export const APPLE_HOSTS = ['music.apple.com'] as const;
/** The embed's own cap: a longer list is cut at this many. */
export const SPOTIFY_EMBED_MAX = 100;
const MAX_PAGE_BYTES = 4 * 1024 * 1024;
const PAGE_TIMEOUT_MS = 12_000;

export type PageRead = {
  read: ImportRead;
  platform: PageLink['platform'];
  /** The page held only part of the list (Spotify's embed stops at 100; Apple's page at its first 100). */
  partial?: boolean;
  /** How many songs the whole list has, when the page says. */
  total?: number;
  /** The page gave titles but no artists (Apple's simpler block): matches may be looser. */
  thin?: boolean;
};

/** The page's address, built from the checked parts (safe-fetch's rule: never a URL taken whole from outside). */
export function pageAddress(link: PageLink): string {
  if (link.platform === 'spotify') return `https://open.spotify.com/embed/${link.what}/${link.id}`;
  return `https://music.apple.com/${link.storefront}/${link.what}/${link.id}`;
}

/** A `<script>`'s text by its id, whatever the attribute order. */
function scriptById(html: string, id: string): string | null {
  const match = new RegExp(`<script\\b[^>]*\\bid=["']${id}["'][^>]*>([\\s\\S]*?)</script>`, 'i').exec(html);
  return match ? match[1] : null;
}

function parseJson(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const words = (value: unknown): string => (typeof value === 'string' ? value : '');
const seconds = (ms: unknown): number | undefined => (typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? ms / 1000 : undefined);

/** One song from a page's parts; null without a title. */
function song(title: string, artists: string[], album: string, durationSeconds: number | undefined, explicit?: boolean): SourceSong | null {
  const tidyTitle = clean(title);
  if (!tidyTitle) return null;
  const out: SourceSong = { title: tidyTitle, artists: artists.map(clean).filter(Boolean).slice(0, 8) };
  const tidyAlbum = clean(album);
  if (tidyAlbum) out.album = tidyAlbum;
  if (durationSeconds !== undefined && durationSeconds < 6 * 3600) out.durationSeconds = Math.round(durationSeconds);
  if (explicit !== undefined) out.explicit = explicit;
  return out;
}

/** The Spotify embed page read; null when its shape is not the one known. */
export function parseSpotifyEmbed(html: string): PageRead | null {
  const data = record(parseJson(scriptById(html, '__NEXT_DATA__')));
  const entity = record(record(record(record(record(data?.props)?.pageProps)?.state)?.data)?.entity);
  if (!entity || !Array.isArray(entity.trackList)) return null;
  const albumName = entity.type === 'album' ? words(entity.name) : '';
  const songs: SourceSong[] = [];
  let dropped = 0;
  for (const item of entity.trackList) {
    const track = record(item);
    // Spotify joins a track's artists with ", " (an artist's own "&" stays: "King Gizzard & The Lizard Wizard").
    const artists = words(track?.subtitle).split(/\s*,\s+/).filter(Boolean);
    const one = track ? song(words(track.title), artists, albumName, seconds(track.duration), typeof track.isExplicit === 'boolean' ? track.isExplicit : undefined) : null;
    if (one) songs.push(one);
    else dropped += 1;
  }
  if (songs.length === 0) return null;
  return { read: importRead(words(entity.name) || words(entity.title), songs, dropped), platform: 'spotify', ...(songs.length + dropped >= SPOTIFY_EMBED_MAX ? { partial: true } : {}) };
}

/** Apple's `serialized-server-data` sections, wherever the page nests them. */
function appleSections(html: string): Record<string, unknown>[] | null {
  const data = record(parseJson(scriptById(html, 'serialized-server-data')));
  const first = Array.isArray(data?.data) ? record(data.data[0]) : null;
  const sections = record(first?.data)?.sections;
  return Array.isArray(sections) ? (sections.map(record).filter(Boolean) as Record<string, unknown>[]) : null;
}

const linkTitles = (value: unknown): string[] => (Array.isArray(value) ? value.map((link) => words(record(link)?.title)).filter(Boolean) : []);

/** The Apple Music page read; null when neither of its known shapes is there. */
export function parseApplePage(html: string, what: PageLink['what'] = 'playlist'): PageRead | null {
  const sections = appleSections(html);
  const tracks = sections?.find((section) => section.itemKind === 'trackLockup');
  if (sections && tracks && Array.isArray(tracks.items)) {
    const header = record(Array.isArray(sections[0]?.items) ? (sections[0].items as unknown[])[0] : null);
    const name = words(header?.title);
    const songs: SourceSong[] = [];
    let dropped = 0;
    for (const raw of tracks.items) {
      const item = record(raw);
      const linked = linkTitles(item?.subtitleLinks);
      const artists = linked.length > 0 ? linked : splitArtists(words(item?.artistName));
      const album = what === 'album' ? name : (linkTitles(item?.tertiaryLinks)[0] ?? '');
      const one = item ? song(words(item.title), artists, album, seconds(item.duration), typeof item.showExplicitBadge === 'boolean' ? item.showExplicitBadge : undefined) : null;
      if (one) songs.push(one);
      else dropped += 1;
    }
    if (songs.length > 0) {
      const count = typeof header?.trackCount === 'number' ? header.trackCount : 0;
      return { read: importRead(name, songs, dropped), platform: 'apple', ...(count > songs.length + dropped ? { partial: true, total: count } : {}) };
    }
  }
  return parseAppleSchema(html);
}

/** `PT3M45S` as seconds. */
function isoSeconds(text: string): number | undefined {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(text);
  if (!match) return undefined;
  const total = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return total > 0 ? total : undefined;
}

/** The page's schema.org block: titles and lengths only. */
function parseAppleSchema(html: string): PageRead | null {
  for (const block of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const list = record(parseJson(block[1]));
    if (!list || (list['@type'] !== 'MusicPlaylist' && list['@type'] !== 'MusicAlbum')) continue;
    const tracks = Array.isArray(list.track) ? list.track : [];
    const songs = tracks.map((raw) => record(raw)).flatMap((track) => {
      const one = track ? song(words(track.name), [], list['@type'] === 'MusicAlbum' ? words(list.name) : '', isoSeconds(words(track.duration))) : null;
      return one ? [one] : [];
    });
    if (songs.length > 0) return { read: importRead(words(list.name), songs, tracks.length - songs.length), platform: 'apple', thin: true };
  }
  return null;
}

/** Reads the list a link names. Throws a SafeFetchError when the page can't be fetched; null when it can't be read. */
export async function readPage(link: PageLink, fetchImpl?: FetchLike): Promise<PageRead | null> {
  const html = await safeFetchText(pageAddress(link), {
    allowedHosts: link.platform === 'spotify' ? SPOTIFY_HOSTS : APPLE_HOSTS,
    accept: 'text/html',
    maxBytes: MAX_PAGE_BYTES,
    timeoutMs: PAGE_TIMEOUT_MS,
    ...(fetchImpl ? { fetchImpl } : {}),
  });
  return link.platform === 'spotify' ? parseSpotifyEmbed(html) : parseApplePage(html, link.what);
}
