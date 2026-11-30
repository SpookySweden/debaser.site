/**
 * WEB: one chronological stream of media collected from other platforms (SPEC-web.md).
 *
 * **Metadata only.** These types are the whole of what WEB keeps about a remote item, and they have
 * no room for likes, views, downloads, ratings, follower counts or comments: the forum owns those, and
 * `scripts/check-web-types.cjs` fails if a field with one of those names appears here. Nothing in this
 * folder downloads, copies or re-hosts media either - an item is a link, a hotlinked thumbnail and,
 * where the platform offers one, its own official embed.
 */

import { MEDIA_SERVERS, type MediaServerId } from './media-servers';
import type { MediaInfo } from './media-titles';

/** Every platform WEB can read. Each has exactly one adapter in `app/lib/web/adapters/`, but the media servers. */
export type WebPlatform = StreamPlatform | SearchOnlyPlatform | ReadingPlatform | MediaServerId;

/**
 * Luke's own and his friends' media servers (SPEC-media-servers.md): each one listed in `media-servers.ts` is a
 * platform of its own (not a SOURCE choice since 2026-11-02). They have no adapter: their
 * titles come from the servers' list files (media-titles.ts) and live in their own tables.
 */
export type { MediaServerId } from './media-servers';

/** The platforms a stream source can read (one adapter each in `app/lib/web/adapters/`). */
export type StreamPlatform = 'internet_archive' | 'peertube' | 'openverse' | 'podcast' | 'youtube';

/** The same list at run time, for the page (the adapters themselves are server-only). */
export const STREAM_PLATFORMS = ['internet_archive', 'peertube', 'openverse', 'podcast', 'youtube'] as const satisfies readonly StreamPlatform[];
// Fails to compile when a stream platform is added to the type but not to the list above.
const STREAM_PLATFORMS_COMPLETE: Record<StreamPlatform, true> = Object.fromEntries(STREAM_PLATFORMS.map((platform) => [platform, true])) as Record<(typeof STREAM_PLATFORMS)[number], true>;
void STREAM_PLATFORMS_COMPLETE;

/**
 * Found only by searching everywhere or by a pasted link (`app/lib/web/search/`, SPEC-web-search.md): no
 * stream source reads them, but an opened one can be saved into the stream like any other item.
 */
export type SearchOnlyPlatform = 'wikimedia_commons' | 'vimeo' | 'kino' | 'books' | 'audiobooks' | 'ipfs' | 'standard_ebooks' | 'anna' | 'twitch';

/**
 * The reading mixed into MEDIA's default feed (SPEC-media-feed.md, Luke 2026-11-16): papers, news, long reads and tech
 * links, one platform per kind. Read live by `/api/web/brief` from the feeds in `brief/feeds.ts`, never stored, never
 * a stream source, never searched by the live sources.
 */
export type ReadingPlatform = 'paper' | 'news' | 'longread' | 'tech';

export type WebItemKind = 'audio' | 'video' | 'image' | 'text' | 'other';

export type PodcastType = 'serial' | 'episodic';

/** The Internet Archive collections that tell an audiobook from music (SPEC-up-next.md "Which format"). */
export const ARCHIVE_AUDIOBOOK_COLLECTIONS: readonly string[] = ['librivoxaudio', 'audio_bookspoetry'];
export const ARCHIVE_MUSIC_COLLECTIONS: readonly string[] = ['etree', 'netlabels'];

/** Of an item's collections (the Archive gives a string or a list), the ones above; undefined when none. */
export function archiveFormatCollections(value: unknown): string[] | undefined {
  const wanted = [...ARCHIVE_AUDIOBOOK_COLLECTIONS, ...ARCHIVE_MUSIC_COLLECTIONS];
  const named = (Array.isArray(value) ? value : [value]).filter((name): name is string => typeof name === 'string').map((name) => name.toLowerCase());
  const kept = wanted.filter((name) => named.includes(name));
  return kept.length > 0 ? kept : undefined;
}

export type WebItem = {
  /** Ours: `${platform}:${externalId}`, unique across the stream. */
  id: string;
  platform: WebPlatform;
  /** The platform's own identifier, validated by `isSafeIdentifier` before any URL is built from it. */
  externalId: string;
  kind: WebItemKind;
  /** The item's page on the platform (https, on the adapter's allow-listed hosts). */
  url: string;
  /** The platform's preferred address for the item; often the same as `url`. */
  canonicalUrl: string;
  title: string;
  creator?: string;
  /** Plain text, already sanitised (`sanitiseText`). Never rendered as HTML. */
  description?: string;
  /** Hotlinked from the platform, never copied. */
  thumbnailUrl?: string;
  /** The platform's official player; loaded only after the reader asks for it. */
  embedUrl?: string;
  licenseUrl?: string;
  durationSeconds?: number;
  tags?: string[];
  /**
   * The language the platform says the item is in (`normaliseLanguage`: `es`, `pt-BR`), when it says: PeerTube,
   * the Internet Archive, TMDB for KINO. Shown as a flag (app/lib/web/language.ts); not saved with stored rows,
   * which read their language from the title instead.
   */
  language?: string;
  /**
   * A media-server title only (media-titles.ts): its type, TMDB number, which servers hold it (and which
   * episodes) and TMDB's details. Absent on every other item.
   */
  media?: MediaInfo;
  /**
   * A BOOKS row only (SPEC-book-editions.md): how many editions Open Library has of the work, whether one of them is a free
   * scan the reader opens (`scan`), and the edition an ISBN search or an edition's address found (`edition`, `OL…M`).
   * Absent on every other item. Catalogue facts, not counts of people.
   */
  book?: { editions: number; scan?: boolean; edition?: string };
  /**
   * A reading row only (SPEC-media-feed.md): the outlet it came from, as its link key and facts show it (BBC NEWS,
   * ARXIV, HACKER NEWS). Absent on every other item.
   */
  outlet?: string;
  /**
   * A podcast episode only, when its feed says (`itunes:type`): `serial` = a story heard in order, `episodic` = any episode
   * (UP NEXT, `../watch/up-next-series.ts`). Not saved with stored rows.
   */
  itunesType?: PodcastType;
  /**
   * An Internet Archive item only: those of its collections that say what sort of sound it is
   * (`ARCHIVE_FORMAT_COLLECTIONS`), never the others (people's favourite lists among them). Not saved with stored rows.
   */
  collections?: string[];
  /**
   * On now (SPEC-live-streams.md): a Twitch channel that is broadcasting or a YouTube live broadcast. The row shows `● LIVE`
   * where a length goes; a live is read live, never saved into the stream. Absent on everything else.
   */
  live?: true;
  /**
   * A Twitch live that Twitch labels for certain audiences (a mature-rated game, sexual themes, gambling...): Twitch's
   * embedded player asks a signed-out viewer to log in before it shows the picture, and nothing here can lift that
   * (Luke, 2026-11-18: "Mark, explain, list playable first"). The row is marked, opening it explains why, and lists put
   * playable lives first. Absent on everything else.
   */
  signInToWatch?: true;
  /** ISO 8601. The stream is ordered by this, newest first, then by `id`. For a live, when it started. */
  publishedAt: string;
  /** ISO 8601: when WEB last read it. */
  fetchedAt: string;
  /** Claude's words for it (`web_item_tags`): only ever order a list, never shown. */
  pickWords?: readonly string[];
  /** Which page of the stream it came in, so a list ordered for a reader only reorders within a page. */
  pickPage?: string;
};

/** Something WEB reads from: a query, a channel or a feed on one platform. */
export type WebSource = {
  id: string;
  platform: WebPlatform;
  /** What the adapter asks for; its meaning is the adapter's (a search query for the Internet Archive). */
  ref: string;
  /** Shown to people; the platform's name is shown next to every item regardless. */
  label: string;
  enabled: boolean;
  lastCheckedAt?: string;
  lastError?: string;
};

/** The name shown next to every item's link. One stream, so the source is always visible. */
export const PLATFORM_LABELS: Record<WebPlatform, string> = {
  internet_archive: 'INTERNET ARCHIVE',
  peertube: 'PEERTUBE',
  openverse: 'OPENVERSE',
  podcast: 'PODCAST',
  youtube: 'YOUTUBE',
  wikimedia_commons: 'WIKIMEDIA COMMONS',
  vimeo: 'VIMEO',
  // TMDB's films and shows, asked only when KINO is the SOURCE (search/providers/kino.ts).
  kino: 'KINO',
  // Open Library's catalogue, its works with a Project Gutenberg copy only, each read in the site's reader (SPEC-books.md, SPEC-reader.md).
  books: 'BOOKS',
  // LibriVox's catalogue; chapters play in the music bar from archive.org (SPEC-books.md).
  audiobooks: 'AUDIOBOOKS',
  // Books on IPFS named in `app/lib/books/ipfs-catalogue.ts`, listed by BOOKS and read in the site's reader (Luke, 2026-11-11).
  ipfs: 'IPFS',
  // Standard Ebooks' editions (R1130-01, Luke 2026-11-30), from the list in `app/lib/books/standard-ebooks-data.ts`, listed by
  // BOOKS and read in the site's reader (`lib/books/standard-ebooks.ts`).
  standard_ebooks: 'STANDARD EBOOKS',
  // Anna's Archive (Luke, 2026-11-13: "annahs archive as a specific search option under where from"). Server-side
  // reach is blocked by Vercel's DNS for the real mirrors; this label is the option the reader picks when the Vercel
  // block is worked around (an outside proxy, or client-side fetching).
  anna: "ANNA'S ARCHIVE",
  // Twitch's channels that are live now (SPEC-live-streams.md, Luke 2026-11-17): read live, never saved into the stream.
  twitch: 'TWITCH',
  // The reading in MEDIA's default feed (SPEC-media-feed.md): each row shows its kind here and its outlet beside it.
  paper: 'PAPER',
  news: 'NEWS',
  longread: 'LONG READ',
  tech: 'TECH',
  ...(Object.fromEntries(MEDIA_SERVERS.map((server) => [server.id, server.label])) as Record<MediaServerId, string>),
};
