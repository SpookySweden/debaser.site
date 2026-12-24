import type { AudioTrack } from '../audio/tracks';
import { ARCHIVE_AUDIOBOOK_COLLECTIONS, ARCHIVE_MUSIC_COLLECTIONS, type WebItem, type WebItemKind } from '../web/types';
import { parseWebAudioSrc, parseWebTrackId } from '../web/web-audio';
import type { WatchLinkKind, WatchQueueEntry } from './types';

/**
 * UP NEXT: which format a queue entry, a bar track or a book is (SPEC-up-next.md "Which format"; Luke, 2026-11-28:
 * "ensure the up next format matches, so video book or audio from one to another, with audio be sure to separate audio
 * books, podcasts and music etc"). Pure.
 *
 * Told from what the thing says about itself, never guessed: sound that nothing tells apart reads `audio`, and
 * `sameFormat` lets only the same maker or source follow it.
 */

export type UpNextFormat = 'video' | 'book' | 'music' | 'podcast' | 'audiobook';

/** `audio`: sound that can't be told apart (music, a podcast or an audiobook, nothing says which). */
export type FormatRead = UpNextFormat | 'audio';

export type FormatClues = {
  /** A WEB item's `platform:id`, a bar track's `web:platform:id:n`, or the reader's book ref. */
  ref?: string | null;
  /** The address that plays. */
  src?: string | null;
  title?: string | null;
  /** A queue row's link kind. */
  linkKind?: WatchLinkKind | null;
  /** A WEB item's kind, or a catalogue file's. */
  kind?: WebItemKind | null;
  /** A file of the site's own catalogue. */
  siteFile?: boolean;
  /** The Internet Archive's collections for the item. */
  collections?: readonly string[] | null;
  /** YouTube's category number, as its Data API gives it (`snippet.categoryId`). */
  youtubeCategory?: string | null;
  /** Open in the site's reader. */
  inReader?: boolean;
  /** Who made it. */
  maker?: string | null;
  /** The feed, channel, item or collection it came from. Never a whole platform: all of YouTube is not one source. */
  source?: string | null;
};

/** YouTube's Music category (Builder's default in the SPEC). */
export const YOUTUBE_MUSIC_CATEGORY = '10';

const AUDIOBOOK_TITLE = /audio[\s_-]?book/i;
const BOOK_REF = /^(books|edition|shadow|ipfs):/;
/** The site's own songs: its audio folder, and the `mp3` bucket uploads land in. */
const SITE_SONG = /^(\/assets\/audio\/|https:\/\/[^/]+\/storage\/v1\/object\/public\/mp3\/)/;

/** The platform a thing came from: by its web audio address, else by its ref. */
function platformOf(clues: FormatClues): string {
  const played = clues.src ? parseWebAudioSrc(clues.src) : null;
  if (played) return played.platform;
  const ref = clues.ref ?? '';
  return parseWebTrackId(ref)?.platform ?? ref.split(':')[0];
}

export function readFormat(clues: FormatClues): FormatRead {
  const ref = clues.ref ?? '';
  const platform = platformOf(clues);
  const collections = (clues.collections ?? []).map((name) => name.toLowerCase());
  const filed = (names: readonly string[]) => names.some((name) => collections.includes(name));

  if (clues.inReader || BOOK_REF.test(ref) || clues.kind === 'text') return 'book';
  if (platform === 'podcast') return 'podcast';
  if (platform === 'audiobooks' || filed(ARCHIVE_AUDIOBOOK_COLLECTIONS) || AUDIOBOOK_TITLE.test(clues.title ?? '')) return 'audiobook';

  const sound = clues.linkKind === 'audio' || clues.kind === 'audio' || (clues.src ? parseWebAudioSrc(clues.src) !== null : false);
  if (SITE_SONG.test(clues.src ?? '') || (clues.siteFile === true && sound)) return 'music';
  if ((platform === 'openverse' && sound) || filed(ARCHIVE_MUSIC_COLLECTIONS) || clues.youtubeCategory === YOUTUBE_MUSIC_CATEGORY) return 'music';

  return sound ? 'audio' : 'video';
}

const isSound = (format: FormatRead) => format === 'music' || format === 'podcast' || format === 'audiobook' || format === 'audio';

function sameName(a: string | null | undefined, b: string | null | undefined): boolean {
  const one = (a ?? '').trim().toLowerCase();
  return one.length > 0 && one === (b ?? '').trim().toLowerCase();
}

/**
 * May `next` be offered when `ended` has just finished, by format alone? The same format, never mixed. After sound
 * that can't be told: only sound from the same maker or the same source. Sound that can't be told never follows a
 * format that is known.
 */
export function sameFormat(ended: FormatClues, next: FormatClues): boolean {
  const before = readFormat(ended);
  const after = readFormat(next);
  if (before !== 'audio') return before === after;
  return isSound(after) && (sameName(ended.maker, next.maker) || sameName(ended.source, next.source));
}

/**
 * A room's queue row. `more`: what the row itself doesn't hold (a catalogue file's kind, collections, a category).
 *
 * MEDIA queues Archive sound as the Archive's own player (an `embed` link and `internet_archive:<id>`), which looks
 * the same as an Archive video: such a row reads right only with the item's `kind` and `collections` in `more`.
 */
export function cluesFromEntry(entry: Pick<WatchQueueEntry, 'link' | 'mediaItemId' | 'webRef'>, more: FormatClues = {}): FormatClues {
  const played = entry.link ? parseWebAudioSrc(entry.link.url) : null;
  return {
    ref: entry.webRef ?? null,
    src: entry.link?.url ?? null,
    title: entry.link?.title ?? null,
    linkKind: entry.link?.kind ?? null,
    siteFile: entry.mediaItemId !== null,
    source: played ? `${played.platform}:${played.externalId}` : (entry.webRef ?? null),
    ...more,
  };
}

/**
 * A track in the player bar. Its `kind` field is words for a list, not a media kind, and its `shelf` says `bucket` for
 * any address nothing else knows (`trackForSong`), so the address is what tells a site song.
 */
export function cluesFromTrack(track: Pick<AudioTrack, 'id' | 'src' | 'title' | 'credit' | 'shelf'>, more: FormatClues = {}): FormatClues {
  const web = parseWebTrackId(track.id);
  return {
    ref: track.id,
    src: track.src,
    title: track.title,
    kind: 'audio',
    siteFile: track.shelf === 'archive',
    maker: track.credit,
    source: web ? `${web.platform}:${web.externalId}` : null,
    ...more,
  };
}

/** A WEB item (a search result, a stream row, a queue search's pick). */
export function cluesFromItem(item: Pick<WebItem, 'id' | 'kind' | 'title' | 'creator' | 'url' | 'collections'>, more: FormatClues = {}): FormatClues {
  return { ref: item.id, src: item.url, title: item.title, kind: item.kind, maker: item.creator ?? null, source: item.id, collections: item.collections ?? null, ...more };
}
