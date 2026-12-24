import { parseWebAudioSrc } from '../web/web-audio';
import { screenIsBlank } from './blank-screen';
import { youtubeId } from './links';
import { playedSinceCleared } from './music-rooms';
import { upcoming } from './rules';
import type { WatchLink, WatchQueueEntry, WatchRoomRead } from './types';
import { readFormat, sameFormat, type FormatClues } from './up-next-format';
import { loneEpisodeAllowed, showOrder, type ShowClues } from './up-next-series';
import type { WebItem } from '../web/types';

/**
 * UP NEXT: when a room's cards show, and which three (SPEC-up-next.md "The three cards" and "When the queue does not
 * end"). Pure: the reading is `up-next-gather.ts`, the drawing `UpNextCards.tsx`.
 *
 * The gatherer hands over candidates for each job, best first. Here they are held to the rules: one format, never
 * mixed; one card per job; nothing BARR'd, nothing thumbed down, nothing played in the last 30 days (CARRY ON may offer
 * the next unplayed one), nothing twice, and no episode from the middle of a story unless it is CARRY ON's next one. A
 * job with nothing good has no card: another job never fills its place.
 *
 * Thumbs also lean the order (SPEC-up-next.md "Thumbs"), within the ending's format alone: a maker or a title word you
 * have thumbed up comes a little sooner, one you have thumbed down a little later. So do what your own plays have taught
 * about that format (`up-next-taste.ts`) and what you usually play straight after what ended.
 */

export type UpNextJob = 'carry' | 'like' | 'else';

/**
 * What a card's key does for this viewer: `play` (a crown: into the queue, so it starts), `add` (onto their own list),
 * `login` (a guest), or no key (somebody who may not add here).
 */
export type UpNextKey = 'play' | 'add' | 'login' | null;

export const UP_NEXT_JOBS: readonly UpNextJob[] = ['carry', 'like', 'else'];

export const JOB_NAMES: Record<UpNextJob, string> = { carry: 'CARRY ON', like: 'LIKE THIS', else: 'SOMETHING ELSE' };

/** How long a play keeps a thing off the cards. */
export const PLAYED_DAYS = 30;

/** What a press on a card gives the room: the same shapes the queue search's ADD takes. */
export type UpNextAdd = { kind: 'link'; link: WatchLink } | { kind: 'file'; mediaItemId: string } | { kind: 'web'; item: WebItem };

export type Candidate = {
  job: UpNextJob;
  /** What it is: the address it plays at, `file:<id>`, or a WEB item's `platform:id`. */
  ref: string;
  /** For the same-format rule. */
  clues: FormatClues;
  title: string;
  maker: string;
  /** The source's own picture. */
  picture: string | null;
  /** One line saying why, in the viewer's own browser only. */
  why: string;
  add: UpNextAdd;
  /** The address a room would queue it at, when that isn't the ref: a play of that address is a play of this. */
  alsoAt?: string;
  /** CARRY ON's next unplayed one: offered even when its ref counts as played. */
  nextUnplayed?: boolean;
  /** CARRY ON: its title names the very next number after what ended (`followsOn`). */
  follows?: boolean;
  /** A podcast's own `itunes:type`, when its feed says. */
  itunesType?: ShowClues['itunesType'];
};

/** PLAY FOR YOU running, a repeat switch on, or following someone's listening: the queue does not end, so no cards. */
export function cardsAllowed(state: { radio: boolean; loop: boolean; following: boolean }): boolean {
  return !state.radio && !state.loop && !state.following;
}

/**
 * What just ended, when a room's queue has run out: the screen is black, nothing waits in the queue, and something has
 * played here since it was last cleared. Null otherwise.
 */
export function endedEntry(read: Pick<WatchRoomRead, 'room' | 'queue'>): WatchQueueEntry | null {
  if (read.room.endedAt !== null || !screenIsBlank(read.room, read.queue) || upcoming(read.queue).length > 0) return null;
  const played = playedSinceCleared(read);
  return played[played.length - 1] ?? null;
}

const ARCHIVE_PAGE = /^https:\/\/(?:www\.)?archive\.org\/(?:embed|details)\/([^/?#]+)/;
const ARCHIVE_FILE = /^https:\/\/(?:www\.)?archive\.org\/download\/([^/?#]+)\//;

/**
 * One name for a thing however its address is written. `own` is the thing itself; `wider` is what a play of it also
 * counts against (an episode's file counts against its Archive item, so the whole item is not offered again, while the
 * item's other episodes still are).
 */
export function playedKeys(ref: string): { own: string; wider: string[] } {
  const web = parseWebAudioSrc(ref);
  if (web) return { own: `${web.platform}:${web.externalId}`, wider: [] };
  const page = ARCHIVE_PAGE.exec(ref);
  if (page) return { own: `internet_archive:${page[1]}`, wider: [] };
  const file = ARCHIVE_FILE.exec(ref);
  if (file) return { own: ref, wider: [`internet_archive:${file[1]}`] };
  try {
    const url = new URL(ref);
    const video = url.protocol === 'https:' || url.protocol === 'http:' ? youtubeId(url) : null;
    if (video !== null) return { own: `youtube:${video}`, wider: [] };
  } catch {
    // Not an address: a `file:` or `platform:id` ref, kept as it is.
  }
  return { own: ref, wider: [] };
}

/** Every key the given plays count against. */
export function playedSet(refs: Iterable<string>): Set<string> {
  const keys = new Set<string>();
  for (const ref of refs) {
    const { own, wider } = playedKeys(ref);
    keys.add(own);
    for (const one of wider) keys.add(one);
  }
  return keys;
}

/**
 * Whether what ended says which format it is. A YouTube video YouTube said nothing about, or an Archive player the
 * Archive did not describe, may be music or not: no cards then, rather than a mix.
 */
export function endingTold(clues: FormatClues, archiveKind: string | null = null): boolean {
  const src = clues.src ?? '';
  if (playedKeys(src).own.startsWith('youtube:')) return typeof clues.youtubeCategory === 'string';
  return !ARCHIVE_PAGE.test(src) || archiveKind !== null;
}

const name = (maker: string) => maker.trim().toLowerCase();

export type PickContext = {
  /** `playedSet` of what the room and the viewer played in the last `PLAYED_DAYS`. */
  played: ReadonlySet<string>;
  /** `playedSet` of the viewer's BARR'd songs. */
  barred: ReadonlySet<string>;
  /** The makers of the last few plays, one entry a play. */
  recentMakers: readonly string[];
  /** The viewer's thumbs. */
  thumbs?: readonly Rated[];
  /** How far the viewer's own taste in the ending's format leans a candidate (`leanOf`). */
  taste?: (candidate: Candidate) => number;
  /** The one names of what the viewer usually plays straight after what ended, most often first. */
  follows?: readonly string[];
};

/** What is usually played straight after what ended counts as much as a thumb on its maker, and a little more. */
const FOLLOWS_LEAN = 1.5;

/** A thumb as the picking needs it: `ref` is the thing's one name (`playedKeys(ref).own`). */
export type Rated = { ref: string; format: string; title: string; maker: string; up: boolean };

/** Words in a title that say nothing about what it is like. */
const PLAIN_WORDS = new Set(
  'about after again also audio audiobook book chapter episode from full have here into movie music official part podcast season show some that their them then there these they this trailer video what when where which will with your lyrics remastered version feat live free'.split(' '),
);

/** The telling words of some titles, most often first, then as they came: what LIKE THIS looks for. */
export function titleWords(titles: readonly string[], most = 3): string[] {
  const counted = new Map<string, number>();
  for (const title of titles) {
    for (const word of title.toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
      if (word.length < 4 || /\d/.test(word) || PLAIN_WORDS.has(word)) continue;
      counted.set(word, (counted.get(word) ?? 0) + 1);
    }
  }
  return [...counted].sort((a, b) => b[1] - a[1]).slice(0, most).map(([word]) => word);
}

/** The same list started somewhere else, always the same place for the same ending: SOMETHING ELSE is not always the first thing. */
export function rotated<Item>(list: readonly Item[], seed: string): Item[] {
  let sum = 0;
  for (const letter of seed) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  const start = list.length === 0 ? 0 : sum % list.length;
  return [...list.slice(start), ...list.slice(0, start)];
}

/** The names a candidate goes by: its ref, and the address a room would queue it at. */
const keysOf = (candidate: Candidate) => [candidate.ref, ...(candidate.alsoAt ? [candidate.alsoAt] : [])].map((ref) => playedKeys(ref).own);

/** How much one title word leans a card, next to 1 for its maker; and the most words that count. */
const WORD_LEAN = 0.25;
const WORDS_COUNTED = 2;

/**
 * How far the thumbs lean a candidate: above 0 sooner, below 0 later. A maker, or a word, counts by which way most of
 * its thumbs point, never by how many there are: a little, not a ban.
 */
function leaning(thumbs: readonly Rated[]): (candidate: Candidate) => number {
  const makers = new Map<string, number>();
  const words = new Map<string, number>();
  const add = (map: Map<string, number>, key: string, up: boolean) => map.set(key, (map.get(key) ?? 0) + (up ? 1 : -1));
  for (const thumb of thumbs) {
    if (name(thumb.maker)) add(makers, name(thumb.maker), thumb.up);
    for (const word of titleWords([thumb.title], 20)) add(words, word, thumb.up);
  }
  return (candidate) => {
    const maker = Math.sign(makers.get(name(candidate.maker)) ?? 0);
    let word = 0;
    for (const one of titleWords([candidate.title], 20)) word += Math.sign(words.get(one) ?? 0);
    return maker + WORD_LEAN * Math.max(-WORDS_COUNTED, Math.min(WORDS_COUNTED, word));
  };
}

/** Up to three cards, one a job, in the jobs' order. */
export function pickCards(ended: FormatClues, candidates: readonly Candidate[], context: PickContext): Candidate[] {
  const recent = new Map<string, number>();
  for (const maker of context.recentMakers) if (name(maker)) recent.set(name(maker), (recent.get(name(maker)) ?? 0) + 1);
  const justHad = (candidate: Candidate) => recent.get(name(candidate.maker)) ?? 0;
  const thumbs = context.thumbs ?? [];
  const down = new Set(thumbs.filter((thumb) => !thumb.up).map((thumb) => thumb.ref));
  const format = readFormat(ended);
  const lean = leaning(thumbs.filter((thumb) => thumb.format === format));

  const taken = new Set<string>();
  const cards: Candidate[] = [];
  for (const job of UP_NEXT_JOBS) {
    let wanted = candidates.filter((candidate) => candidate.job === job);
    // SOMETHING ELSE: a maker you have not just had.
    if (job === 'else') wanted = wanted.filter((candidate) => justHad(candidate) === 0);
    // CARRY ON: the next one before anything else by the same maker.
    const next = (candidate: Candidate) => job === 'carry' && (candidate.nextUnplayed === true || candidate.follows === true);
    // LIKE THIS: a maker you have just had a lot of comes lower. Each job: what the thumbs lean towards comes sooner.
    const usual = (candidate: Candidate) => {
      const at = Math.min(...keysOf(candidate).map((key) => context.follows?.indexOf(key) ?? -1).filter((one) => one >= 0));
      return Number.isFinite(at) ? FOLLOWS_LEAN / (1 + at / 4) : 0;
    };
    const score = (candidate: Candidate) => lean(candidate) + (context.taste?.(candidate) ?? 0) + usual(candidate) - (job === 'like' ? justHad(candidate) : 0);
    wanted = [...wanted].sort((a, b) => Number(next(b)) - Number(next(a)) || score(b) - score(a));
    const card = wanted.find((candidate) => {
      const keys = keysOf(candidate);
      if (keys.some((key) => taken.has(key) || context.barred.has(key) || down.has(key))) return false;
      if (!(job === 'carry' && candidate.nextUnplayed === true) && keys.some((key) => context.played.has(key))) return false;
      // YouTube said nothing about this one: it may be music or not.
      if (keys[0].startsWith('youtube:') && typeof candidate.clues.youtubeCategory !== 'string') return false;
      // A single episode nobody has started: only episode one of a story. (CARRY ON's next one knows where you are.)
      const kind = readFormat(candidate.clues);
      if (!next(candidate) && kind !== 'music' && !loneEpisodeAllowed(showOrder({ format: kind, itunesType: candidate.itunesType }), candidate.title, false)) return false;
      return sameFormat(ended, candidate.clues);
    });
    if (card === undefined) continue;
    for (const key of keysOf(card)) taken.add(key);
    cards.push(card);
  }
  return cards;
}
