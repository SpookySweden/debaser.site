import { itemOfThing, toWatch, type LaterThing } from '../watch-later/later';
import { isQueueableWebLink, WATCH_KIND_BY_PLATFORM, watchLinkForItem } from '../web/bridges';
import type { WebItem, WebPlatform } from '../web/types';
import { isBarAudioPlatform, playsInBar } from '../web/web-audio';
import { authorList, matchesAuthor } from '../web/search';
import { authorsOf, formatWebSearch, LIVE_SOURCE_KINDS, parseWebSearch, SOURCE_OPTIONS, sortOf, withFilter, type FilterKey, type SourceValue } from '../web/web-filters';
import type { SortChoice } from '../web/web-sort';
import { nextToPlay } from './rules';
import type { WatchQueueEntry, WatchRoom } from './types';

/**
 * The blank screen of a CYTUBE room (SPEC-cytube.md): what a room shows with nothing playing, and the searches
 * its three keys open the queue window with. Pure and client-safe; `scripts/check-cytube.cjs` holds it.
 *
 * GO LIVE opens a room with an empty queue, so its screen is black with three keys in the middle - VIDEO,
 * MUSIC, BOOKS - each opening the queue window with its search pre-filled. When the queue runs out mid-stream
 * the screen goes back to black with the same keys (it used to loop the last file).
 */

export type BlankKey = 'video' | 'music' | 'books';

/** In Luke's order (2026-11-03: "Books green, video red, music pink"). */
export const BLANK_KEYS: readonly { key: BlankKey; label: string }[] = [
  { key: 'books', label: 'BOOKS' },
  { key: 'video', label: 'VIDEO' },
  { key: 'music', label: 'MUSIC' },
];

/**
 * What a key puts in the queue window's bar: the search's own filter word, written the archive's way
 * (`type:video`), so the person sees what was asked for and can change or delete it.
 */
export function blankPrefill(key: BlankKey): string {
  return `type:${key} `;
}

/** The kinds of archive row a search keeps (before the room's own "can this play here" test). */
export type KeepKinds = 'video' | 'audio' | 'both';

/** One request to the archive search: its words, the TYPE it asks for, and which rows it keeps. */
export type QueueAsk = { words: string; type: 'all' | 'video' | 'audio'; keep: KeepKinds };

export type QueueSearchPlan = {
  /** The words, with the filter words taken out. */
  words: string;
  preset: BlankKey | null;
  /** Which of the site's own files are listed first: its videos, its songs. */
  site: { videos: boolean; songs: boolean };
  /** The archive search to run, or null: nothing to look for, so only the site's own files (BOOKS always asks). */
  ask: QueueAsk | null;
  /** `in:`, one of `QUEUE_SOURCES` or `QUEUE_LOOKUP_SOURCE`; any other source a room cannot play from reads as ALL. */
  source: QueueSource;
  /** `from:` creators as typed (the live search asks about the first, as the archive page's does). */
  authors: readonly string[];
  /** `vibe:on`: mood and tag words. */
  vibe: boolean;
  /** `sort:`, in the archive page's terms. */
  sort: SortChoice;
};

/** `type:audio` is the archive page's word for what the queue calls MUSIC. */
const PRESET = /(^|\s)type:(video|music|audio|books)(?=\s|$)/gi;

/** A word that marks an audiobook, added to a BOOKS search so YouTube and the Archive find the read-aloud ones. */
export const AUDIOBOOK_WORD = 'audiobook';

/**
 * A source a room can play from: a video its player or an official embed takes, or audio the music bar streams (an
 * audiobook's chapters too, as a block: Luke, 2026-11-11). PODCAST is the saved stream's, not a live source: the queue
 * reads the stream's podcast episodes for it (Luke, 2026-11-11: "audiobooks and other audio" in the queue).
 */
export const QUEUE_STREAM_SOURCE: SourceValue = 'podcast';

function roomPlays(platform: WebPlatform): boolean {
  if (platform === QUEUE_STREAM_SOURCE) return true;
  const kinds = LIVE_SOURCE_KINDS[platform] ?? [];
  return (WATCH_KIND_BY_PLATFORM[platform] !== null && kinds.includes('video')) || (isBarAudioPlatform(platform) && kinds.includes('audio'));
}

/**
 * YOUR YOUTUBE (SPEC-up-next.md step 1; Luke, 2026-11-28: "add your youtube to queue search"): the person's likes, the
 * new videos of channels they follow and their playlists' videos, read by the YouTube link the site already has. Not one
 * of the archive's sources: nothing is searched, their own lists are narrowed (`mineRows`). Typed `in:your-youtube`.
 */
export const QUEUE_MINE_SOURCE = 'your_youtube';
/**
 * WATCH LATER (SPEC-bring-your-history.md, step 2): the list the person keeps on the site, as a source of the queue. Like YOUR YOUTUBE it is
 * one of their own lists, narrowed by the rest of the bar and never searched for (`laterRows`). Typed `in:watch-later`.
 */
export const QUEUE_LATER_SOURCE = 'watch_later';
export type QueueSource = SourceValue | typeof QUEUE_MINE_SOURCE | typeof QUEUE_LATER_SOURCE;
type OwnSource = typeof QUEUE_MINE_SOURCE | typeof QUEUE_LATER_SOURCE;

/** Either of the person's own lists, typed. */
const OWN_WORD = /(^|\s)in:(?:your[-_]youtube|watch[-_]later)(?=\s|$)/gi;

/** Which of the person's own lists the bar's last `in:` is, or null (the last wins, as on the archive page). */
function ownSaid(bar: string): OwnSource | null {
  const said = bar.match(/(^|\s)in:\S+/gi);
  const last = said === null ? '' : said[said.length - 1];
  if (/in:your[-_]youtube$/i.test(last)) return QUEUE_MINE_SOURCE;
  return /in:watch[-_]later$/i.test(last) ? QUEUE_LATER_SOURCE : null;
}

/** The word a person's own list is typed as. */
const ownWord = (source: OwnSource): string => (source === QUEUE_MINE_SOURCE ? 'in:your-youtube' : 'in:watch-later');

/** The queue search's SOURCE keys (Luke, 2026-11-04: "similar search filters" to the archive's), from the registries. */
export const QUEUE_SOURCES: readonly { value: QueueSource; label: string }[] = SOURCE_OPTIONS.filter(
  (option) => option.value === 'all' || ((option.value in LIVE_SOURCE_KINDS || option.value === QUEUE_STREAM_SOURCE) && roomPlays(option.value)),
).flatMap((option): { value: QueueSource; label: string }[] => (option.value === 'youtube' ? [option, { value: QUEUE_MINE_SOURCE, label: 'YOUR YOUTUBE' }, { value: QUEUE_LATER_SOURCE, label: 'WATCH LATER' }] : [option]));

/** The TYPE keys: the blank screen's three, in Luke's order, behind ALL. A room cannot play a picture or a text. */
export const QUEUE_TYPES: readonly { value: BlankKey | 'all'; label: string }[] = [
  { value: 'all', label: 'ALL' },
  ...BLANK_KEYS.map(({ key, label }) => ({ value: key, label })),
];

function isQueueSource(value: SourceValue): boolean {
  return QUEUE_SOURCES.some((option) => option.value === value);
}

/**
 * The IMDB key's source (Luke, 2026-11-05: posters and info inside the stream UI). KINO, TMDB's films and shows: a room
 * cannot play them, so it has no SOURCE key and its rows have no ADD. They are for looking a title up.
 */
export const QUEUE_LOOKUP_SOURCE: SourceValue = 'kino';

/** The bar's `type:` word (the last wins) and the rest of the bar. */
function takePreset(bar: string): { preset: BlankKey | null; rest: string } {
  let preset: BlankKey | null = null;
  const rest = bar
    .replace(PRESET, (_whole, space: string, word: string) => {
      const said = word.toLowerCase();
      preset = (said === 'audio' ? 'music' : said) as BlankKey;
      return space;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { preset: preset as BlankKey | null, rest };
}

/**
 * How the queue window searches for what is in its bar.
 *
 * - No `type:` word: as before - the site's videos and songs, and (with words) every archive row the room can play.
 * - `type:video`: the site's videos; the archive asked for videos only.
 * - `type:music`: the site's songs; the archive's audio, and its videos too - a song or an album uploaded as a
 *   video (YouTube) is music the room plays in the picture.
 * - `type:books`: audiobooks, as audio and as video (read-aloud books on YouTube), found by adding the word
 *   "audiobook" to the words; with no words it lists audiobooks at large. A book's text cannot play in a room,
 *   so text rows are never listed.
 * - `in:`, `from:`, `vibe:` and `sort:` read as on the archive page (web-filters.ts). As there, the site's own files
 *   are for a search with SOURCE ALL; one source is about that source.
 * - `in:your-youtube`: only the person's own YouTube lists, narrowed by the rest of the bar (`mineRows`). Nothing is asked.
 * - `in:watch-later`: only the person's WATCH LATER, narrowed the same way (`laterRows`). Nothing is asked.
 */
export function queueSearchPlan(bar: string): QueueSearchPlan {
  const { preset, rest } = takePreset(bar);
  const typed = parseWebSearch(rest);
  const words = typed.text;
  const authors = authorsOf(typed);
  const own = ownSaid(rest);
  const lookup = own === null && typed.source === QUEUE_LOOKUP_SOURCE;
  const source: QueueSource = own !== null ? own : isQueueSource(typed.source) || lookup ? typed.source : 'all';
  const anywhere = source === 'all';
  const filters = { source, authors, vibe: typed.vibe === true, sort: sortOf(typed) };
  if (own !== null) return { words, preset, site: { videos: false, songs: false }, ask: null, ...filters };
  // Films and shows, whatever TYPE was typed: nothing of the site's, and words are the only thing TMDB can look for.
  if (lookup) return { words, preset: null, site: { videos: false, songs: false }, ask: words.length === 0 ? null : { words, type: 'video', keep: 'video' }, ...filters };
  // A creator is something to look for, with no words at all.
  const empty = words.length === 0 && authors.length === 0;
  if (preset === 'video') return { words, preset, site: { videos: anywhere, songs: false }, ask: empty ? null : { words, type: 'video', keep: 'video' }, ...filters };
  if (preset === 'music') return { words, preset, site: { videos: false, songs: anywhere }, ask: empty ? null : { words, type: 'all', keep: 'both' }, ...filters };
  if (preset === 'books') {
    const asked = words.length === 0 ? AUDIOBOOK_WORD : `${words} ${AUDIOBOOK_WORD}`;
    return { words, preset, site: { videos: false, songs: false }, ask: { words: asked, type: 'all', keep: 'both' }, ...filters };
  }
  return { words, preset: null, site: { videos: anywhere, songs: anywhere }, ask: empty ? null : { words, type: 'all', keep: 'both' }, ...filters };
}

/**
 * A filter key pressed: the bar with that filter set (or taken out, for ALL and the defaults), its words untouched,
 * and any filter the queue does not read (`type:image`, `in:podcast`) tidied away. The bar stays the one truth, as on the
 * archive page. `type:` goes first, where a blank screen's key puts it. IMDB's lookup has no TYPE: pressing IMDB drops
 * the TYPE, and pressing a TYPE leaves the lookup for a search of what a room can play.
 */
export function withQueueFilter(bar: string, key: FilterKey, value: string): string {
  // YOUR YOUTUBE's or WATCH LATER's word is kept aside while the others are read, and goes last, where typing goes on from.
  const unmined = bar.replace(OWN_WORD, '$1').replace(/\s+/g, ' ').trim();
  const pressedOwn: OwnSource | null = key === 'in' && (value === QUEUE_MINE_SOURCE || value === QUEUE_LATER_SOURCE) ? value : null;
  const own = pressedOwn ?? (key !== 'in' ? ownSaid(bar) : null);
  if (own !== null) {
    const others = pressedOwn !== null ? siteFilter(unmined, 'in', 'all') : siteFilter(withFilter(unmined, 'in', 'all'), key, value);
    return [others, ownWord(own)].filter((part) => part.length > 0).join(' ');
  }
  return siteFilter(unmined, key, value);
}

/** `withQueueFilter` for every other source. */
function siteFilter(bar: string, key: FilterKey, value: string): string {
  const { preset, rest } = takePreset(bar);
  const typed = parseWebSearch(key === 'type' ? rest : withFilter(rest, key, value));
  const lookup = typed.source === QUEUE_LOOKUP_SOURCE && key !== 'type';
  const typeKey = key === 'type' ? (QUEUE_TYPES.find((option) => option.value === value && option.value !== 'all')?.value as BlankKey | undefined) ?? null : preset;
  const chosen = lookup ? null : typeKey;
  const others = formatWebSearch({ ...typed, type: 'all', source: isQueueSource(typed.source) || lookup ? typed.source : 'all' });
  return [chosen === null ? '' : `type:${chosen}`, others].filter((part) => part.length > 0).join(' ');
}

/** Whether a row of one of the plan's searches is kept. */
export function keepsKind(keep: KeepKinds, kind: string): boolean {
  if (keep === 'video') return kind === 'video';
  if (keep === 'audio') return kind === 'audio';
  return kind === 'video' || kind === 'audio';
}

/**
 * Whether a search result is listed in a room's queue browser: of a kind the search keeps, and something a room can play, or a
 * KINO lookup (looked up, not added). A title on a friend's media server plays in a room from that server (its WATCH ON row);
 * it has no platform player, so until 2026-11-08 it was dropped from every search but a KINO one.
 */
export function roomListable(
  item: WebItem,
  keep: KeepKinds,
  lookingUp: boolean,
): boolean {
  if (!keepsKind(keep, item.kind)) return false;
  if (lookingUp) return true;
  if (playsInBar(item)) return true;
  if (item.media !== undefined && item.media.copies.length > 0) return true;
  const link = watchLinkForItem(item);
  return link !== null && isQueueableWebLink(link);
}

/** A person's own videos, as the YouTube link read them; `watchLater` and `watched`: youtube.com's own two lists, read by the extension on a press (SPEC-up-next.md step 9). */
export type MineLists = { liked: readonly WebItem[]; uploads: readonly WebItem[]; playlistVideos: readonly WebItem[]; watchLater?: readonly WebItem[]; watched?: readonly WebItem[] };

/**
 * YOUR YOUTUBE's rows: likes (newest like first), new uploads (newest first), playlist videos, Watch Later and watch history
 * take turns, each video once. The words narrow them as they are typed, part words too, against the title and the channel (`vibe:on` takes any
 * word, else every word); `from:` keeps a channel; BOOKS keeps what says audiobook; DATE orders by the video's own day.
 * There are no counts here, so POPULAR is the plain order.
 */
export function mineRows(lists: MineLists, plan: Pick<QueueSearchPlan, 'words' | 'preset' | 'authors' | 'vibe' | 'sort'>): WebItem[] {
  const newestFirst = (a: WebItem, b: WebItem) => b.publishedAt.localeCompare(a.publishedAt);
  const turns = [lists.liked, [...lists.uploads].sort(newestFirst), lists.playlistVideos, lists.watchLater ?? [], lists.watched ?? []];
  const once = new Map<string, WebItem>();
  for (let at = 0; at < Math.max(...turns.map((list) => list.length)); at += 1) {
    for (const list of turns) if (at < list.length && !once.has(list[at].id)) once.set(list[at].id, list[at]);
  }
  const lower = (text: string) => text.normalize('NFKC').toLowerCase();
  const wanted = lower(plan.words).split(/\s+/).filter((word) => word.length > 0);
  const authors = authorList(plan.authors);
  const rows = [...once.values()].filter((item) => {
    if (!roomListable(item, 'video', false)) return false;
    if (authors !== null && !matchesAuthor(item, authors)) return false;
    if (plan.preset === 'books' && !lower(item.title).includes(AUDIOBOOK_WORD)) return false;
    const have = lower(`${item.title} ${item.creator ?? ''}`);
    if (wanted.length === 0) return true;
    return plan.vibe ? wanted.some((word) => have.includes(word)) : wanted.every((word) => have.includes(word));
  });
  if (plan.sort.sort !== 'date') return rows;
  return rows.sort(plan.sort.dir === 'asc' ? (a, b) => -newestFirst(a, b) : newestFirst);
}

/**
 * WATCH LATER's rows for the queue (kind-aware: each is the MEDIA card the line was saved from, `itemOfThing`, so QUEUE draws it as it draws
 * any result). Only what is still to watch, and only what a room can play (`roomListable`). The words narrow them as they are typed, part words too,
 * against the title and the channel (`vibe:on` takes any word, else every word); `from:` keeps a channel; BOOKS keeps what says audiobook;
 * DATE orders by the day it was saved, newest first. Nothing is asked of anybody.
 */
export function laterRows(things: readonly LaterThing[], plan: Pick<QueueSearchPlan, 'words' | 'preset' | 'authors' | 'vibe' | 'sort'>): WebItem[] {
  const lower = (text: string) => text.normalize('NFKC').toLowerCase();
  const wanted = lower(plan.words).split(/\s+/).filter((word) => word.length > 0);
  const authors = authorList(plan.authors);
  const kept = toWatch(things).filter((thing) => {
    const item = itemOfThing(thing);
    if (item === null || !roomListable(item, 'both', false)) return false;
    if (authors !== null && !matchesAuthor(item, authors)) return false;
    if (plan.preset === 'books' && !lower(item.title).includes(AUDIOBOOK_WORD)) return false;
    if (plan.preset === 'video' && item.kind !== 'video') return false;
    if (plan.preset === 'music' && item.kind !== 'audio') return false;
    const have = lower(`${item.title} ${item.creator ?? ''}`);
    if (wanted.length === 0) return true;
    return plan.vibe ? wanted.some((word) => have.includes(word)) : wanted.every((word) => have.includes(word));
  });
  // The list is newest saved first; DATE oldest first turns it round.
  const rows = kept.map((thing) => itemOfThing(thing) as WebItem);
  return plan.sort.sort === 'date' && plan.sort.dir === 'asc' ? rows.reverse() : rows;
}

/** Black: nothing on screen - no current play, or one the queue no longer holds. */
export function screenIsBlank(room: Pick<WatchRoom, 'currentEntryId'>, queue: readonly WatchQueueEntry[]): boolean {
  return room.currentEntryId === null || !queue.some((entry) => entry.id === room.currentEntryId);
}

/**
 * What the host's player does when a file ends (or SKIP is pressed): the next thing queued, or, with nothing
 * left, back to black. A live stream never ends, so it never gets here.
 */
export function afterFile(queue: WatchQueueEntry[]): { kind: 'next'; entry: WatchQueueEntry } | { kind: 'black' } {
  const next = nextToPlay(queue);
  return next === undefined ? { kind: 'black' } : { kind: 'next', entry: next };
}

/** A black screen with something now in the queue: the host starts it. Null while there is nothing, or a file is on. */
export function blankStart(room: Pick<WatchRoom, 'currentEntryId'>, queue: WatchQueueEntry[]): WatchQueueEntry | null {
  if (!screenIsBlank(room, queue)) return null;
  return nextToPlay(queue) ?? null;
}
