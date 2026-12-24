import type { Play } from '../history/types';
import { PEERTUBE_INSTANCES } from '../web/hosts';
import type { WebItemKind } from '../web/types';
import { readFormat, type FormatRead } from './up-next-format';
import { PLAYED_DAYS, playedKeys, titleWords } from './up-next-pick';

/**
 * UP NEXT, FOR YOU and MEDIA's feed: what the person's own doings teach (SPEC-up-next.md step 7; Luke, 2026-11-28: "alter
 * the algorithms efficiency, by drawing from more elsewhere"). Pure: `read-learned.ts` does the reading.
 *
 * Taste is kept per format, so music taste is not video taste. A thing finished or played again teaches for its maker and
 * words, one left within 30 seconds against; a song liked for, a song BARR'd against; a page from a video or music site
 * in BROWSER's history a little, by its title alone. What usually follows what is kept apart. Thumbs are weighed where
 * they are used. These numbers decide order only: they are never shown, saved or sent anywhere.
 */

/** A play left within this long of starting was skipped. */
export const SKIPPED_UNDER_SECONDS = 30;
/** This much of a thing's length is finishing it. */
export const FINISHED_SHARE = 0.9;
/** The next play within this long of the last one is "what followed it". */
const FOLLOWS_WITHIN_MS = 30 * 60_000;

const DAY_MS = 86_400_000;
const HALF_LIFE_DAYS = 30;
const SAID = { finished: 2, played: 1, skipped: -1 } as const;
const AGAIN = 2;
const CHOSEN = 0.5;
const LIKED = 3;
const BARRED = -2;
const BROWSED = 0.5;
/** A thing played 30 seconds or more in an ordinary tab (step 8): a play of its own, known by its title alone. */
const TABBED = { played: 1, finished: 2 } as const;

/** What was brought in from elsewhere (SPEC-bring-your-history.md, step 4): old watches count less, halved every three months. */
const BROUGHT_HALF_LIFE_DAYS = 90;
/** A watch brought in, and a page that was only opened. */
const BROUGHT_WATCHED = 1;
const BROUGHT_OPENED = 0.5;
/**
 * All that was brought in about one maker or one word, however many lines say it, is worth less than one thing played here
 * (1), so a huge import never drowns what the person does on the site today. A word can be taught by watches and by pages:
 * the two together stay under 1 too.
 */
export const BROUGHT_MAKER_MOST = 1;
export const BROUGHT_WORD_MOST = 0.6;
/** A page from any other site: a light push for its title's words. */
export const BROUGHT_SUBJECT_MOST = 0.35;
/**
 * This many recent watches are half of the most; in a big import it is a quarter of the most-watched one's, so that a
 * channel watched lately still stands above one watched as much long ago.
 */
const BROUGHT_HALF_AT = 3;
const BROUGHT_HALF_OF_TOP = 0.25;
/** The most makers, and title words, kept of it for each format: taste stays quick whatever the size of the import. */
export const BROUGHT_MAKERS_KEPT = 200;
export const BROUGHT_WORDS_KEPT = 300;

export type Verdict = keyof typeof SAID;

/**
 * One thing the person did, as taste hears it. `maker` may be empty: then only the title's words teach. `subject`: words of
 * a page brought in from a site that plays nothing; they order video, sound and MEDIA's rows, and are never searched for.
 */
export type Lesson = { format: FormatRead | 'subject'; maker: string; title: string; weight: number };

/** One line brought in: a YouTube or YouTube Music watch, or a page opened in another browser. */
export type Brought = { source: 'youtube' | 'youtube-music' | 'browser'; address: string; title: string; maker: string; at: number };

/** A song the person likes or has BARR'd. */
export type SongSaid = { title: string; maker: string };

/** One page of BROWSER's history. */
export type Browsed = { address: string; title: string; at: number };

/** One thing played in an ordinary tab (`tab_watches`, SPEC-up-next.md step 8): seconds played in all, its length, last played. */
export type Tabbed = { address: string; title: string; seconds: number; length: number | null; at: number };

export type LearnedInput = {
  plays: readonly Play[];
  liked?: readonly SongSaid[];
  barred?: readonly SongSaid[];
  /** BROWSER's history; empty when the switch is off. */
  browsed?: readonly Browsed[];
  /** Media played in ordinary tabs; empty unless the extension's switch was turned on. */
  tabbed?: readonly Tabbed[];
  /** Lines brought in; empty unless LEARN FROM BROUGHT-IN HISTORY is on (`history/visits/suggest.ts`). */
  brought?: readonly Brought[];
  now: number;
};

export type Learned = {
  lessons: readonly Lesson[];
  /** The one name (`playedKeys(ref).own`) of what was played, opened in BROWSER or played in a tab, in the last 30 days, and of everything brought in that was read. */
  seen: ReadonlySet<string>;
  /** The part of `seen` that was brought in: FOR YOU, which reads its own history for the rest, leaves these out too. */
  elsewhere: ReadonlySet<string>;
  /** A thing's one name -> what you have played straight after it, most often first. */
  follows: ReadonlyMap<string, readonly string[]>;
};

export const NOTHING_LEARNED: Learned = { lessons: [], seen: new Set(), elsewhere: new Set(), follows: new Map() };

export function playVerdict(play: Pick<Play, 'kind' | 'leftAtSeconds' | 'lengthSeconds'>): Verdict {
  const { kind, leftAtSeconds: left, lengthSeconds: length } = play;
  if (left === null) return 'played';
  if (length !== null && length > 0 && left >= length * FINISHED_SHARE) return 'finished';
  return kind !== 'book' && left < SKIPPED_UNDER_SECONDS ? 'skipped' : 'played';
}

export function formatOfPlay(play: Pick<Play, 'kind' | 'ref' | 'title'>): FormatRead {
  return readFormat({ ref: play.ref, src: play.ref, title: play.title, inReader: play.kind === 'book', kind: play.kind === 'song' ? 'audio' : null });
}

const VIDEO_HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', ...PEERTUBE_INSTANCES];
const MUSIC_HOSTS = ['music.youtube.com', 'bandcamp.com', 'soundcloud.com'];

const onHost = (host: string, of: string) => host === of || host.endsWith(`.${of}`);

/**
 * Whether a BROWSER page is from a video or music site, and which. Other pages are never used. An Internet Archive page
 * may be anything, so it says no format: it only counts as seen.
 */
export function mediaPage(address: string): { format: 'video' | 'music' | null } | null {
  let host: string;
  try {
    const url = new URL(address);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  } catch {
    return null;
  }
  if (MUSIC_HOSTS.some((of) => onHost(host, of))) return { format: 'music' };
  if (VIDEO_HOSTS.some((of) => onHost(host, of))) return { format: 'video' };
  return onHost(host, 'archive.org') ? { format: null } : null;
}

/** A site's name tacked on a page's title says nothing about the thing. */
const siteTitle = (title: string) => title.replace(/\s+[-|·]\s+(YouTube Music|YouTube|Vimeo|Twitch|SoundCloud|Bandcamp)\s*$/i, '').trim();

/** A YouTube Music channel is named "Someone - Topic": the maker is Someone. */
const broughtMaker = (maker: string) => maker.replace(/\s+-\s+Topic$/i, '').trim();

const hostOf = (address: string): string => {
  try {
    return new URL(address).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
};

/**
 * What the lines brought in teach, added up by maker and by title word and each held under its most, so tens of thousands of
 * lines are a few hundred lessons. Everything read counts as already seen. A site is never a maker, nor its name a word.
 */
function broughtLearning(lines: readonly Brought[], now: number): { lessons: Lesson[]; seen: string[] } {
  const makers = new Map<Lesson['format'], Map<string, number>>();
  const words = new Map<Lesson['format'], Map<string, number>>();
  const seen: string[] = [];
  const add = (into: typeof makers, format: Lesson['format'], name: string, by: number) => {
    let of = into.get(format);
    if (of === undefined) into.set(format, (of = new Map()));
    of.set(name, (of.get(name) ?? 0) + by);
  };

  for (const line of lines) {
    if (!Number.isFinite(line.at)) continue;
    seen.push(playedKeys(line.address).own);
    const fade = 0.5 ** (Math.max(0, now - line.at) / DAY_MS / BROUGHT_HALF_LIFE_DAYS);
    let format: Lesson['format'];
    let maker = '';
    let strength = BROUGHT_OPENED;
    if (line.source === 'browser') {
      const site = mediaPage(line.address);
      // An Internet Archive page may be anything: as with BROWSER's own, it only counts as seen.
      if (site !== null && site.format === null) continue;
      format = site?.format ?? 'subject';
    } else {
      format = line.source === 'youtube-music' ? 'music' : 'video';
      maker = broughtMaker(line.maker);
      strength = BROUGHT_WATCHED;
    }
    if (maker !== '') add(makers, format, maker.toLowerCase(), strength * fade);
    const host = format === 'subject' ? hostOf(line.address) : '';
    for (const word of titleWords([siteTitle(line.title)], 20)) if (host === '' || !host.includes(word)) add(words, format, word, strength * fade);
  }

  const lessons: Lesson[] = [];
  const held = (from: typeof makers, most: number, kept: number, lesson: (format: Lesson['format'], name: string, weight: number) => Lesson) => {
    for (const [format, of] of from) {
      const under = format === 'subject' ? BROUGHT_SUBJECT_MOST : most;
      const largest = [...of].sort((a, b) => b[1] - a[1]).slice(0, kept);
      const half = Math.max(BROUGHT_HALF_AT, (largest[0]?.[1] ?? 0) * BROUGHT_HALF_OF_TOP);
      for (const [name, sum] of largest) lessons.push(lesson(format, name, (under * sum) / (sum + half)));
    }
  };
  held(makers, BROUGHT_MAKER_MOST, BROUGHT_MAKERS_KEPT, (format, maker, weight) => ({ format, maker, title: '', weight }));
  held(words, BROUGHT_WORD_MOST, BROUGHT_WORDS_KEPT, (format, title, weight) => ({ format, maker: '', title, weight }));
  return { lessons, seen };
}

export function learn({ plays, liked = [], barred = [], browsed = [], tabbed = [], brought = [], now }: LearnedInput): Learned {
  const lessons: Lesson[] = [];
  const seen = new Set<string>();
  const after = new Map<string, Map<string, number>>();
  const times = new Map<string, number>();
  const taughtAgain = new Set<string>();
  const fade = (at: number) => 0.5 ** (Math.max(0, now - at) / DAY_MS / HALF_LIFE_DAYS);
  const recent = (at: number) => now - at < PLAYED_DAYS * DAY_MS;

  const inOrder = plays
    .map((play) => ({ play, at: Date.parse(play.playedAt), verdict: playVerdict(play) }))
    .filter((one) => Number.isFinite(one.at))
    .sort((a, b) => a.at - b.at);

  let before: { key: string; at: number } | null = null;
  for (const { play, at, verdict } of inOrder) {
    const key = playedKeys(play.ref).own;
    if (recent(at)) seen.add(key);
    const chosen = play.how === 'yourself' || play.how === 'own_queue' || play.how === 'playlist';
    const weight = (SAID[verdict] + (chosen && verdict !== 'skipped' ? CHOSEN : 0)) * fade(at);
    lessons.push({ format: formatOfPlay(play), maker: play.maker, title: play.title, weight });
    if (verdict === 'skipped') continue;
    times.set(key, (times.get(key) ?? 0) + 1);
    if (times.get(key) === 2 && !taughtAgain.has(key)) {
      taughtAgain.add(key);
      lessons.push({ format: formatOfPlay(play), maker: play.maker, title: play.title, weight: AGAIN * fade(at) });
    }
    if (before !== null && before.key !== key && at - before.at <= FOLLOWS_WITHIN_MS) {
      const next = after.get(before.key) ?? new Map<string, number>();
      next.set(key, (next.get(key) ?? 0) + 1);
      after.set(before.key, next);
    }
    before = { key, at };
  }

  for (const song of liked) lessons.push({ format: 'music', maker: song.maker, title: song.title, weight: LIKED });
  for (const song of barred) lessons.push({ format: 'music', maker: song.maker, title: song.title, weight: BARRED });

  for (const page of browsed) {
    const site = mediaPage(page.address);
    if (site === null) continue;
    if (recent(page.at)) seen.add(playedKeys(page.address).own);
    if (site.format !== null) lessons.push({ format: site.format, maker: '', title: siteTitle(page.title), weight: BROWSED * fade(page.at) });
  }

  for (const watch of tabbed) {
    const site = mediaPage(watch.address);
    if (site === null || !Number.isFinite(watch.at)) continue;
    if (recent(watch.at)) seen.add(playedKeys(watch.address).own);
    const finished = watch.length !== null && watch.length > 0 && watch.seconds >= watch.length * FINISHED_SHARE;
    if (site.format !== null) lessons.push({ format: site.format, maker: '', title: siteTitle(watch.title), weight: TABBED[finished ? 'finished' : 'played'] * fade(watch.at) });
  }

  const fromElsewhere = broughtLearning(brought, now);
  for (const lesson of fromElsewhere.lessons) lessons.push(lesson);
  for (const key of fromElsewhere.seen) seen.add(key);

  const follows = new Map([...after].map(([key, next]) => [key, [...next].sort((a, b) => b[1] - a[1]).map(([one]) => one)]));
  return { lessons, seen, elsewhere: new Set(fromElsewhere.seen), follows };
}

const makerName = (maker: string) => maker.trim().toLowerCase();

function tasteOf(lessons: readonly Lesson[], hears: (format: Lesson['format']) => boolean): { makers: Record<string, number>; words: Record<string, number> } {
  const makers: Record<string, number> = {};
  const words: Record<string, number> = {};
  for (const lesson of lessons) {
    if (!hears(lesson.format)) continue;
    const maker = makerName(lesson.maker);
    if (maker !== '') makers[maker] = (makers[maker] ?? 0) + lesson.weight;
    for (const word of titleWords([lesson.title], 20)) words[word] = (words[word] ?? 0) + lesson.weight;
  }
  return { makers, words };
}

/**
 * One format's taste: how much each maker and title word has been taught. Another format's lessons are not heard. A
 * brought-in page's subjects are heard by every format but books, whose words are searched for (`use-up-next-books.ts`).
 */
export function formatTaste(lessons: readonly Lesson[], format: FormatRead): { makers: Record<string, number>; words: Record<string, number> } {
  return tasteOf(lessons, (of) => of === format || (of === 'subject' && format !== 'book'));
}

const held =(value: number, most: number) => Math.max(-most, Math.min(most, value));

/** A thumb up teaches as much as MORE LIKE THIS; one down, a little against (and the thing is never offered). */
const THUMB_UP = 4;
const THUMB_DOWN = -1;

export function thumbLessons(thumbs: readonly { format: FormatRead; title: string; maker: string; up: boolean }[]): Lesson[] {
  return thumbs.map((thumb) => ({ format: thumb.format, maker: thumb.maker, title: thumb.title, weight: thumb.up ? THUMB_UP : THUMB_DOWN }));
}

/** MEDIA's rows are weighed twice as heavily as UP NEXT's candidates: its other signals run to larger numbers. */
const FEED_SHARE = 2;

/** For MEDIA's feed: what the format of each row has taught, and only that format. */
export function feedLean(lessons: readonly Lesson[]): (item: { platform: string; kind: WebItemKind; title: string; creator?: string | null }) => number {
  const byFormat = new Map<FormatRead, ReturnType<typeof leanOf>>();
  return (item) => {
    const format = readFormat({ ref: `${item.platform}:`, kind: item.kind, title: item.title });
    let lean = byFormat.get(format);
    if (lean === undefined) {
      // MEDIA's articles read as books here: this only orders rows, so their subjects are heard too.
      lean = leanOf(tasteOf(lessons, (of) => of === format || of === 'subject'));
      byFormat.set(format, lean);
    }
    return FEED_SHARE * lean({ title: item.title, maker: item.creator ?? '' });
  };
}

/** FOR YOU's taste (tags and makers) with one format's lessons added, for the lane that holds that format. */
export function withLessons<T extends { tags: Record<string, number>; creators: Record<string, number> }>(base: T, lessons: readonly Lesson[], format: FormatRead): T {
  const learned = formatTaste(lessons, format);
  const add = (into: Record<string, number>, more: Record<string, number>) => {
    const sum = { ...into };
    for (const [key, weight] of Object.entries(more)) sum[key] = (sum[key] ?? 0) + weight;
    return sum;
  };
  return { ...base, tags: add(base.tags, learned.words), creators: add(base.creators, learned.makers) };
}

/** How far one format's taste leans a thing, from -1.5 to 1.5: next to a thumb on its maker (1), about as much. */
export function leanOf(taste: ReturnType<typeof formatTaste>): (thing: { title: string; maker: string }) => number {
  return (thing) => {
    const maker = held((taste.makers[makerName(thing.maker)] ?? 0) / 4, 1);
    let word = 0;
    for (const one of titleWords([thing.title], 20)) word += held((taste.words[one] ?? 0) / 4, 1);
    return maker + 0.25 * held(word, 2);
  };
}
