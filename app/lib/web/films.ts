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

/** The sources in the order they stand. `draws`: a poster tile that opens to the full row, or the usual media card. */
export const FILM_SOURCES: readonly { id: FilmSourceId; label: string; heading: string; draws: 'tile' | 'card' }[] = [
  { id: 'tmdb', label: 'TMDB', heading: 'TMDB', draws: 'tile' },
  { id: 'jellyfin', label: 'JELLYFIN', heading: "JELLYFIN · FRIENDS' SERVERS", draws: 'tile' },
  { id: 'archive', label: 'INTERNET ARCHIVE', heading: 'INTERNET ARCHIVE', draws: 'card' },
  { id: 'youtube', label: 'YOUTUBE', heading: 'YOUTUBE', draws: 'card' },
];

export function isFilmSource(value: unknown): value is FilmSourceId {
  return FILM_SOURCES.some((source) => source.id === value);
}

/** How many a heading shows before MORE, and how many MORE adds: one line of posters, or one line of cards. */
export const FILM_FIRST: Readonly<Record<'tile' | 'card', number>> = { tile: 8, card: 4 };
export const FILM_MORE = 8;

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
};

const MINUTE = 60;
/** The shortest and longest a YouTube video may be to count. */
export const YOUTUBE_LENGTHS: Readonly<Record<FilmPart, { from: number; to: number }>> = {
  movies: { from: 40 * MINUTE, to: 4 * 60 * MINUTE },
  shows: { from: 18 * MINUTE, to: 12 * 60 * MINUTE },
};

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

/** What YouTube is asked: with no words, the public-domain classics, which hold far fewer fake uploads than "full movie" alone. */
export function youtubeFilmQuery(part: FilmPart, words: string): string {
  if (words === '') return part === 'movies' ? 'public domain full movie' : 'classic tv full episode';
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
