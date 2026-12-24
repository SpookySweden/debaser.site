/**
 * The facts a SEARCH row may say about a thing (SPEC-search-everything.md: "info that cant be gathered is only shown when it
 * can be"). Each is only what the source really gave: a date nobody gave, or one we filled in ourselves, is left out, and the
 * line says nothing in its place. Outside `app/lib/web` on purpose: MEDIA's own rows are not changed by any of this.
 */
import type { MediaItem } from '../media/types';
import { formatMediaTime } from '../watch/rules';
import { seasonsLine } from '../web/kino';
import { ageWords } from '../web/media-age';
import type { SourceFacts } from '../web/source-facts';
import type { WebItem } from '../web/types';

export type RowDetails = {
  live?: true;
  /** The year it came out (films, shows, books). */
  year?: number;
  /** How old, where the source only says that much (YouTube: "3 years ago"). */
  age?: string;
  /** The day it was published, `2024-03-01`. */
  date?: string;
  /** The day it was put up where that is not when it was made (the Internet Archive, this site's own files). */
  added?: string;
  length?: string;
  /** A show: `3 SEASONS · 30 EPISODES`. */
  seasons?: string;
  /** A book: how many editions there are. */
  editions?: number;
  count?: string;
  quality?: string;
  size?: string;
};

/** `950`, `12K`, `3.4M`, `1.2B`: a glance, not a ledger. */
function short(n: number): string {
  for (const [size, mark] of [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (n >= size) return `${n >= size * 10 ? Math.floor(n / size) : Math.floor((n / size) * 10) / 10}${mark}`;
  }
  return String(n);
}

function fileSize(bytes: number): string {
  for (const [size, mark] of [[2 ** 30, 'GB'], [2 ** 20, 'MB'], [2 ** 10, 'KB']] as const) {
    if (bytes >= size) return `${bytes >= size * 10 ? Math.round(bytes / size) : Math.round((bytes / size) * 10) / 10} ${mark}`;
  }
  return `${bytes} B`;
}

/** A picture's own dots; a video's as the name of its picture (`1080p`, `4K`). */
function qualityOf(facts: SourceFacts, kind: WebItem['kind']): string | undefined {
  if (facts.width !== undefined && facts.height !== undefined) {
    if (kind === 'image') return `${facts.width}×${facts.height}`;
    const lines = Math.min(facts.width, facts.height);
    return lines >= 4320 ? '8K' : lines >= 2160 ? '4K' : lines >= 720 ? `${lines}p` : undefined;
  }
  return facts.badge;
}

/** A row's facts from the item and, beside it, what its source said. */
export function withFacts(details: RowDetails, item: WebItem, facts: SourceFacts): RowDetails {
  return {
    ...details,
    ...(item.book !== undefined && item.book.editions > 1 ? { editions: item.book.editions } : {}),
    // A live says who is watching now; anything else, how often it was seen or taken.
    ...(facts.count === undefined ? {} : { count: `${short(facts.count.n)} ${facts.count.of.toUpperCase()}` }),
    ...(qualityOf(facts, item.kind) === undefined ? {} : { quality: qualityOf(facts, item.kind) }),
    ...(facts.bytes === undefined ? {} : { size: fileSize(facts.bytes) }),
  };
}

const DAY_MS = 86_400_000;
/** A date made from a year alone (books, and the book scans BOOKS lists from the Internet Archive). */
const NEW_YEAR = /-01-01T00:00:00(\.000)?Z$/;

function dayOf(iso: string): string | undefined {
  const at = Date.parse(iso);
  return Number.isNaN(at) ? undefined : new Date(at).toISOString().slice(0, 10);
}

function yearOf(iso: string, now: number): number | undefined {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return undefined;
  const year = new Date(at).getUTCFullYear();
  return year >= 1 && year <= new Date(now).getUTCFullYear() + 1 ? year : undefined;
}

/** YouTube's "3 years ago" given back in its own units (a year of 365 days, a month of 30), so it never reads a year short. */
function youtubeAge(iso: string, now: number): string | undefined {
  const days = Math.floor((now - Date.parse(iso)) / DAY_MS);
  if (days >= 365) return `${Math.floor(days / 365)} yr`;
  if (days >= 30) return `${Math.floor(days / 30)} mo`;
  return ageWords(iso, now) ?? undefined;
}

const lengthOf = (seconds: number | undefined): string | undefined => (seconds !== undefined && Number.isFinite(seconds) && seconds > 0 ? formatMediaTime(seconds) : undefined);

/** What one of the outside platforms' results says of itself. */
export function itemDetails(item: WebItem, now: number = Date.now()): RowDetails {
  if (item.live) return { live: true };
  // A film or show (KINO, a media server): its release year from TMDB's details, never the day this site first saw it.
  if (item.media !== undefined) {
    const released = item.media.details?.date;
    const year = typeof released === 'string' ? Number(/^\d{4}/.exec(released)?.[0]) || undefined : undefined;
    if (item.media.type === 'tv') return { year, seasons: seasonsLine(item.media.details) ?? undefined };
    return { year, length: lengthOf(item.durationSeconds) };
  }
  const length = lengthOf(item.durationSeconds);
  // A source that gave no date has the moment it was read standing in its place: that is not a date to show.
  const given = item.publishedAt !== item.fetchedAt;
  // Openverse dates when it listed the thing, not anything about the thing.
  if (!given || item.platform === 'openverse') return { length };
  switch (item.platform) {
    case 'youtube':
      return { age: youtubeAge(item.publishedAt, now), length };
    case 'books':
    case 'ipfs':
    case 'audiobooks':
    case 'anna':
      return { year: yearOf(item.publishedAt, now), length };
    case 'internet_archive':
      return NEW_YEAR.test(item.publishedAt) ? { year: yearOf(item.publishedAt, now), length } : { added: dayOf(item.publishedAt), length };
    case 'standard_ebooks':
      return { added: dayOf(item.publishedAt) };
    default:
      return { date: dayOf(item.publishedAt), length };
  }
}

/** What one of this site's own files says of itself. A concept sheet's stored date is a stand-in, so it has none. */
export function fileDetails(item: Pick<MediaItem, 'source' | 'createdAt' | 'length'>): RowDetails {
  return { added: item.source === 'sheet' ? undefined : dayOf(item.createdAt), length: item.length || undefined };
}

/** The row's right-hand words: only what is there, always in the same order. Empty when there is nothing. */
export function detailsLine(details: RowDetails): string {
  return [
    details.live ? '● LIVE' : undefined,
    details.year === undefined ? undefined : String(details.year),
    details.age === undefined ? undefined : `${details.age} ago`,
    details.date,
    details.added === undefined ? undefined : `ADDED ${details.added}`,
    details.length,
    details.seasons,
    details.editions === undefined ? undefined : `${details.editions} EDITIONS`,
    details.count,
    details.quality,
    details.size,
  ]
    .filter((part): part is string => part !== undefined && part !== '')
    .join(' · ');
}
