/*
 * MOVIES and SHOWS (Luke, 2026-12-24: "when i say all the sources i mean like, internet archive and youtube when they hold
 * movies too, as well as tmdb and jellyfin. but do list them seperately"). Pure and client-safe: the four sources, what one
 * answer looks like, and what counts as a whole film or show. The reading is server-only (films-read.ts, /api/web/films).
 *
 * WHOLE FILM OR SHOW:
 * - Internet Archive: its feature films collection for MOVIES, its classic television collection for SHOWS; a length it
 *   gives must pass the floor.
 * - YouTube: asked for long videos only; 40 minutes or more for a film (the Academy's own line for a feature), 18 or more
 *   for a show (a half-hour programme without its breaks); never a trailer, clip, review, recap or the like; and it must be
 *   public, embeddable, not age-locked and not blocked where the reader is (SPEC-kino-sources.md's rule).
 * - TMDB and friends' servers name films and shows, so nothing there needs judging.
 */
import type { WebItem } from './types';
import type { FilmPart } from './media-parts';

export type FilmSourceId = 'tmdb' | 'jellyfin' | 'archive' | 'youtube';

/** The sources in the order their shelves stand. */
export const FILM_SOURCES: readonly { id: FilmSourceId; label: string; heading: string }[] = [
  { id: 'tmdb', label: 'TMDB', heading: 'TMDB' },
  { id: 'jellyfin', label: 'JELLYFIN', heading: "JELLYFIN · FRIENDS' SERVERS" },
  { id: 'archive', label: 'INTERNET ARCHIVE', heading: 'INTERNET ARCHIVE' },
  { id: 'youtube', label: 'YOUTUBE', heading: 'YOUTUBE' },
];

export function isFilmSource(value: unknown): value is FilmSourceId {
  return FILM_SOURCES.some((source) => source.id === value);
}

/** How many a shelf shows before MORE, and how many MORE adds. */
export const FILM_FIRST = 8;
export const FILM_MORE = 8;

/** A poster from TMDB's picture host: the only other picture an Archive or YouTube title is drawn with. */
export function isPosterUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('https://image.tmdb.org/t/p/') && !value.includes('..') && !value.includes('?');
}

/** A length as it is read at a glance: `1H 40M`, or `45M`. */
export function lengthWords(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}H ${minutes % 60}M` : `${minutes}M`;
}

/** Why a source gave nothing, in fixed words; null when it answered (with rows or without). */
export type FilmProblem = 'NO ANSWER' | 'NOT SET UP' | 'DAILY LIMIT REACHED' | 'KEY REFUSED' | 'COULD NOT READ';

export type FilmsAnswer = {
  items: WebItem[];
  /** The next page's place, or null when there is no more. */
  next: string | null;
  problem: FilmProblem | null;
  /** Friends' servers that did not answer, by name (the others' titles are still listed). */
  silent?: string[];
  /** A friend's server here can only be searched by title, not listed. */
  searchOnly?: string[];
  /** By item id: the film's poster, for an Archive or YouTube title Wikidata knows as a film or show. */
  posters?: Record<string, string>;
};

const MINUTE = 60;
/** The shortest and longest a YouTube video may be to count. */
export const YOUTUBE_LENGTHS: Readonly<Record<FilmPart, { from: number; to: number }>> = {
  movies: { from: 40 * MINUTE, to: 4 * 60 * MINUTE },
  shows: { from: 18 * MINUTE, to: 12 * 60 * MINUTE },
};

/** Words that say a thing is for adults, in a title or in the source's own subjects and collections. */
const FOR_ADULTS = /\b(sex|sexy|sexual|sexuality|erotic\w*|porn\w*|xxx|nude|nudes|nudity|nudist|hentai|burlesque|striptease|sexploitation|adults? only)\b/i;
/** The Klan's own propaganda film: it shouldn't greet anybody (2026-12-24). */
const NOT_A_GREETING = /\bbirth of a nation\b/i;

/**
 * What the shelves leave off as they OPEN, with nothing typed: nothing for adults, by the source's own marks and a short
 * list of words, and that one film. A search still finds everything.
 */
export function keptOffShelf(title: string, marks: readonly string[] = []): boolean {
  return FOR_ADULTS.test(title) || NOT_A_GREETING.test(title) || marks.some((mark) => FOR_ADULTS.test(mark) || mark === 'no-preview');
}

/** Words in a title that say a video is about a film or show, or is pieces of several, rather than being one. */
const NOT_WHOLE = /\b(trailers?|teasers?|clips?|reviews?|reactions?|reacts?|recaps?|explained|explanation|analysis|breakdown|soundtrack|ost|behind the scenes|making of|deleted scenes?|best scenes?|funniest moments|top \d+|interview|podcast|commentary|walkthrough|gameplay|audio ?books?|promos?|bumpers?|commercials?|sponsor)\b/i;
/** A film is one film: several in one video are not. */
const SEVERAL = /\b(triple|double) feature\b|\bmarathon\b|\bcompilation\b|\b\d+ (hours|movies|films)\b/i;

export function notWhole(part: FilmPart, title: string): boolean {
  return NOT_WHOLE.test(title) || (part === 'movies' && SEVERAL.test(title));
}

const plain = (text: string) => ` ${text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

/** Every word of the search stands in the title, as a whole word. No words: everything does. */
export function titleHolds(title: string, words: string): boolean {
  const have = plain(title);
  return plain(words).trim().split(' ').every((word) => word === '' || have.includes(` ${word} `));
}

/** Whether a YouTube result is offered as a whole film or show for the words typed. */
export function wholeOnYouTube(part: FilmPart, item: Pick<WebItem, 'title' | 'durationSeconds'>, words: string): boolean {
  const seconds = item.durationSeconds;
  const { from, to } = YOUTUBE_LENGTHS[part];
  return seconds !== undefined && seconds >= from && seconds <= to && !notWhole(part, item.title) && titleHolds(item.title, words);
}

/** What YouTube is asked for the words typed. With none it is not searched: the shelf is Wikidata's (films-read.ts). */
export function youtubeFilmQuery(part: FilmPart, words: string): string {
  return `${words} ${part === 'movies' ? 'full movie' : 'full episode'}`;
}

/** The Archive's `runtime` as it writes it (`1:23:45`, `20:33`, `108 min`), in seconds, or null. */
export function archiveSeconds(value: unknown): number | null {
  const text = typeof value === 'string' ? value.trim() : Array.isArray(value) && typeof value[0] === 'string' ? value[0].trim() : '';
  const clock = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})(?:\.\d+)?$/.exec(text);
  if (clock) return Number(clock[1] ?? 0) * 3600 + Number(clock[2]) * MINUTE + Number(clock[3]);
  const minutes = /^(\d{1,3}(?:\.\d+)?)\s*(?:min|mins|minutes?|m)\.?$/i.exec(text);
  return minutes ? Math.round(Number(minutes[1]) * MINUTE) : null;
}

/** The decades films and series can be asked for (`/api/web/films?decade=`), the newest first. */
export const FILM_DECADES: readonly number[] = [2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930, 1920];
