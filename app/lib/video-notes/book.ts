import type { FloatingAsk, FloatingEntry } from '../ui/floating-player';
import { embedWithPlace } from '../web/embed-time';
import { readDrawing, type Drawing } from './drawing';

/**
 * What one watched in the site's one player, and what one wrote at which moment of it. Pure: where it is kept is `./store.ts`,
 * how it looks `app/components/video-notes/`.
 */

export type Watched = {
  /** The video itself, whichever of our rows or outside players it ran in (`videoKey`). */
  key: string;
  title: string;
  picture: string | null;
  /** How far one was; null where its player never says. */
  seconds: number | null;
  duration: number | null;
  /** When it was last put on. */
  at: number;
  /** How to put it on again; null for a copy kept offline, whose address is gone with the page. */
  ask: FloatingAsk | null;
  /** The page it was put on from. */
  home: string;
};

/** Words, a drawing on the picture, or both. */
export type Note = { id: string; video: string; seconds: number | null; text: string; at: number; drawing?: Drawing };

export type Book = { watched: Watched[]; notes: Note[] };

export const EMPTY_BOOK: Book = { watched: [], notes: [] };

/** So many videos are kept; one with notes is never dropped. */
export const MOST_WATCHED = 300;
/** Ending within this of the end is having seen it all: it starts from the top again. */
const END_SECONDS = 10;
/** A clock that stands this near to where one pressed NOTE is the player's last word about that press, not somewhere else. */
const LAST_WORD_SECONDS = 3;

/** A film or an episode in any of the players that take TMDB's numbers. */
const FILM = /^\/(?:embed\/)?(movie|tv)\/(\d+)(?:\/(\d+)\/(\d+))?$/;
const YOUTUBE = /^\/embed\/([A-Za-z0-9_-]{5,20})$/;
const VIMEO = /^\/video\/(\d+)/;

const addressOf = (src: string): URL | null => {
  try {
    return new URL(src, 'https://here.invalid');
  } catch {
    return null;
  }
};

/** What plays, by an address that outlives the page: a copy kept offline has only its row's own word for that, where there is one. */
function lastingPlayer({ player, details }: Pick<FloatingEntry, 'player' | 'details'>): FloatingEntry['player'] | null {
  if (!player.src.startsWith('blob:')) return player;
  const from = (details as { from?: unknown } | null | undefined)?.from;
  return typeof from === 'string' ? { kind: 'file', src: from } : null;
}

/** The same video has the same key on the phone and the desktop, and a film the same in each of its players. */
export function videoKey(entry: Pick<FloatingEntry, 'id' | 'player' | 'details'>): string {
  const url = addressOf(lastingPlayer(entry)?.src ?? '');
  if (url === null || url.pathname === '/') return `row:${entry.id}`;
  const host = url.hostname.replace(/^www\./, '');
  const tube = host.startsWith('youtube') ? YOUTUBE.exec(url.pathname) : null;
  if (tube !== null) return `youtube:${tube[1]}`;
  const vimeo = host === 'player.vimeo.com' ? VIMEO.exec(url.pathname) : null;
  if (vimeo !== null) return `vimeo:${vimeo[1]}`;
  const film = ['vidsrc.sh', 'vidlink.pro', 'nontongo.win'].includes(host) ? FILM.exec(url.pathname) : null;
  if (film !== null) return `${film[1]}:${film[2]}${film[3] === undefined ? '' : `:${film[3]}:${film[4]}`}`;
  if (host === 'here.invalid') return url.pathname;
  // (What follows the ? of a file of ours is a pass that runs out.)
  if (entry.player.kind === 'file') return `${host}${url.pathname}`;
  // (A friend's media server says which film in its address's question or after its #.)
  return `${host}${url.pathname}${url.search}${url.hash}`;
}

/** A video, and not a strip of sound or a picture that stands still. */
export function worthKeeping(entry: FloatingEntry | null): entry is FloatingEntry {
  return entry !== null && entry.shape === 'video' && entry.player.kind !== 'picture';
}

function askOf(entry: FloatingEntry): FloatingAsk | null {
  const player = lastingPlayer(entry);
  if (player === null) return null;
  const { id, title, shape, bar, room, details } = entry;
  return { id, title, shape, player, ...(bar === undefined ? {} : { bar }), ...(room === undefined ? {} : { room }), ...(details === undefined ? {} : { details }) };
}

/** A video is put on: it comes to the front, with the place it had. */
export function putOn(book: Book, entry: FloatingEntry, now: number): Book {
  const key = videoKey(entry);
  const was = book.watched.find((each) => each.key === key);
  const tube = key.startsWith('youtube:') ? key.slice(8) : null;
  const next: Watched = {
    key,
    title: entry.title,
    picture: tube === null ? null : `https://i.ytimg.com/vi/${tube}/mqdefault.jpg`,
    seconds: was?.seconds ?? null,
    duration: was?.duration ?? null,
    at: now,
    ask: askOf(entry),
    home: entry.home,
  };
  const noted = new Set(book.notes.map((note) => note.video));
  const rest = book.watched.filter((each) => each.key !== key);
  return { ...book, watched: [next, ...rest.filter((each, n) => n < MOST_WATCHED - 1 || noted.has(each.key))] };
}

/** How far one is in it now. */
export function gotTo(book: Book, key: string, seconds: number, duration: number | null): Book {
  return { ...book, watched: book.watched.map((each) => (each.key === key ? { ...each, seconds, duration: duration ?? each.duration } : each)) };
}

/** Where it goes on: from the top when it was seen to its end, or when its player never said. */
export function startOf(watched: Pick<Watched, 'seconds' | 'duration'>): number {
  const { seconds, duration } = watched;
  if (seconds === null || (duration !== null && seconds > duration - END_SECONDS)) return 0;
  return Math.floor(seconds);
}

/** How to put it on again from a second. Our own files go by the place their row had (`notePlace`), said beside this. */
export function askFrom(ask: FloatingAsk, seconds: number, origin: string): FloatingAsk {
  const { player } = ask;
  if (player.kind !== 'frame') return ask;
  const url = addressOf(player.src);
  if (url === null) return ask;
  let src = player.src;
  if (player.timeFrom === 'vidsrc' || player.timeFrom === 'vidlink') {
    url.searchParams.delete('startAt');
    if (seconds >= 1) url.searchParams.set('startAt', String(Math.floor(seconds)));
    src = url.toString();
  } else if (player.timeFrom !== null) {
    url.searchParams.delete('start');
    url.hash = '';
    src = embedWithPlace(url.toString(), player.timeFrom, seconds, origin);
  }
  return { ...ask, player: { ...player, src } };
}

/** Something taken away, whole, so that UNDO can give it back: a note, or a video off the list with all that was written on it. */
export type Taken = { watched: Watched | null; notes: Note[] };

/** Takes a video off the list. Its notes go with it: with no video to find them by, nobody would see them again. */
export function takeOff(book: Book, key: string): Book {
  return { watched: book.watched.filter((each) => each.key !== key), notes: book.notes.filter((note) => note.video !== key) };
}

/** Gives back what was taken, where it was. */
export function giveBack(book: Book, { watched, notes }: Taken): Book {
  const ids = new Set(notes.map((note) => note.id));
  const list = watched === null || book.watched.some((each) => each.key === watched.key) ? book.watched : [...book.watched, watched].sort((a, b) => b.at - a.at);
  return { watched: list, notes: [...book.notes.filter((each) => !ids.has(each.id)), ...notes] };
}

/** The second a note belongs to: where one pressed NOTE, or where the player says it then came to stand. */
export function momentOf(pressed: number | null, clock: { seconds: number; paused: boolean } | null): number | null {
  if (pressed === null || clock === null || !clock.paused) return pressed;
  return Math.abs(clock.seconds - pressed) < LAST_WORD_SECONDS ? clock.seconds : pressed;
}

/** The notes of one video as they come in it; those without a second last. */
export function notesOf(book: Book, key: string | null): Note[] {
  const last = Number.POSITIVE_INFINITY;
  return book.notes.filter((note) => note.video === key).sort((a, b) => (a.seconds ?? last) - (b.seconds ?? last) || a.at - b.at);
}

/** As one types it: no matter the capitals or the accents. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The videos whose name or notes hold every word, newest first, each with the notes that do. No words: everything, no notes. */
export function findIn(book: Book, words: string): { watched: Watched; found: Note[] }[] {
  const wanted = plain(words).split(/\s+/).filter((word) => word !== '');
  if (wanted.length === 0) return book.watched.map((watched) => ({ watched, found: [] }));
  const holds = (text: string) => wanted.every((word) => text.includes(word));
  return book.watched.flatMap((watched) => {
    const title = plain(watched.title);
    const found = notesOf(book, watched.key).filter((note) => holds(`${title} ${plain(note.text)}`) && !holds(title));
    return found.length > 0 || holds(title) ? [{ watched, found }] : [];
  });
}

const isNumberOrNull = (value: unknown): value is number | null => value === null || (typeof value === 'number' && Number.isFinite(value));

/** What the browser kept, with anything that is not ours left out. */
export function readBook(value: unknown): Book {
  const { watched, notes } = (value ?? {}) as { watched?: unknown; notes?: unknown };
  return {
    watched: (Array.isArray(watched) ? (watched as Watched[]) : []).filter((each) => typeof each?.key === 'string' && typeof each.title === 'string' && typeof each.at === 'number' && isNumberOrNull(each.seconds) && isNumberOrNull(each.duration)),
    notes: (Array.isArray(notes) ? (notes as Note[]) : []).filter((each) => typeof each?.id === 'string' && typeof each.video === 'string' && typeof each.text === 'string' && typeof each.at === 'number' && isNumberOrNull(each.seconds)).flatMap((each) => {
      if (each.drawing === undefined) return [each];
      const drawing = readDrawing(each.drawing);
      return drawing !== undefined ? [{ ...each, drawing }] : each.text === '' ? [] : [{ ...each, drawing: undefined }];
    }),
  };
}
