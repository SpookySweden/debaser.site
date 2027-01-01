import raw from './snapshot.json';

/**
 * What the three MEDIA sketches show (`/m/disc/media?try=a|b|c`): real things with real covers, from one snapshot
 * (scripts/media-try-snapshot.cjs). Pure. Throwaway with the sketches; the real page will ask the feed.
 */
export type Kind = 'film' | 'show' | 'video' | 'live' | 'music' | 'talk' | 'book' | 'read' | 'news' | 'picture';

export type Thing = {
  id: string;
  kind: Kind;
  platform: string;
  title: string;
  maker?: string;
  pic?: string;
  /** The picture's own size. */
  w?: number;
  h?: number;
  link: string;
  embed?: string;
  tmdb?: number;
  /** A year, or a decade's first year when `exact` is false. */
  year?: number;
  exact?: boolean;
  minutes?: number;
  words: string[];
  language?: string;
};

/** (A live channel's picture is of that minute: kept in a snapshot it is a grey stand-in, so here it goes by its name, in type.) */
export const ALL: readonly Thing[] = (raw as unknown as readonly Thing[]).map((thing) => (thing.kind === 'live' ? { ...thing, pic: undefined } : thing));
export const BY_ID: ReadonlyMap<string, Thing> = new Map(ALL.map((thing) => [thing.id, thing]));

/** What one calls it, and what a tap on it does. */
export const KIND_WORDS: Readonly<Record<Kind, { one: string; act: string }>> = {
  film: { one: 'film', act: 'PLAY' },
  show: { one: 'show', act: 'PLAY' },
  video: { one: 'video', act: 'PLAY' },
  live: { one: 'live now', act: 'WATCH LIVE' },
  music: { one: 'music', act: 'LISTEN' },
  talk: { one: 'to listen to', act: 'LISTEN' },
  book: { one: 'book', act: 'READ' },
  read: { one: 'long read', act: 'READ' },
  news: { one: 'news', act: 'READ' },
  picture: { one: 'picture', act: 'LOOK' },
};

export function lengthWords(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
}

export const yearWords = (thing: Thing): string | null => (thing.year === undefined ? null : thing.exact ? String(thing.year) : `${Math.floor(thing.year / 10) * 10}s`);

/** What it is, in one plain line. */
export function factsOf(thing: Thing): string {
  const first = KIND_WORDS[thing.kind].one;
  const year = thing.kind === 'live' || thing.kind === 'news' ? null : yearWords(thing);
  return [first[0].toUpperCase() + first.slice(1), year, thing.minutes === undefined ? null : lengthWords(thing.minutes), thing.maker ?? null].filter((each) => each !== null).join(' · ');
}

/** The five parts of MEDIA's dome, from the address the part has. */
export type Part = 'all' | 'watch' | 'hear' | 'read' | 'live' | 'youtube';
export function partOf(params: { get(name: string): string | null }): Part {
  if (params.get('home') === 'youtube') return 'youtube';
  if (params.get('live') === '1') return 'live';
  const type = params.get('type');
  return type === 'video' ? 'watch' : type === 'audio' ? 'hear' : type === 'text' ? 'read' : 'all';
}
export const COLUMN_OF: Readonly<Record<Kind, 'watch' | 'hear' | 'read'>> = { film: 'watch', show: 'watch', video: 'watch', live: 'watch', music: 'hear', talk: 'hear', book: 'read', read: 'read', news: 'read', picture: 'read' };
export function inPart(thing: Thing, part: Part): boolean {
  if (part === 'all') return true;
  if (part === 'live') return thing.kind === 'live';
  if (part === 'youtube') return thing.platform === 'youtube';
  return COLUMN_OF[thing.kind] === part;
}

/** A number of its own for a thing, the same everywhere, other each day. */
function lot(id: string, day: number): number {
  let n = 2166136261 ^ day;
  for (let i = 0; i < id.length; i += 1) n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

/** Runs from one touch: YouTube takes the order to start. VidLink (KINO's films here) starts by chance and takes no orders. */
export const startsAtOnce = (thing: Thing): boolean => thing.platform === 'youtube' && thing.embed !== undefined;
/** What one meets first must play when it is touched: the first film that does stands in front, the rest keep their order. */
export function playingFirst(things: readonly Thing[]): Thing[] {
  const first = things.find((thing) => startsAtOnce(thing) && thing.kind === 'film') ?? things.find(startsAtOnce);
  return first === undefined ? [...things] : [first, ...things.filter((thing) => thing !== first)];
}

/** Good to meet first: a large cover, a name one can read, something known about it. */
function worth(thing: Thing): number {
  const size = Math.min(thing.w ?? 0, thing.h ?? 0);
  return (size >= 300 ? 0.5 : size >= 170 ? 0.15 : 0) + (/^[\x20-\u024f]+$/.test(thing.title) ? 0.3 : 0) + Math.min(3, thing.words.length) * 0.1 + (thing.title.length < 50 ? 0.15 : 0) + (startsAtOnce(thing) ? 0.4 : 0);
}

export const DAY = Math.floor(Date.now() / 86400000);
export const shuffled = (things: readonly Thing[], day = DAY): Thing[] => things.map((thing) => ({ thing, at: worth(thing) + lot(thing.id, day) })).sort((a, b) => b.at - a.at).map((each) => each.thing);

/** One of each kind in turn, so that no two alike follow one another. */
const TURN: readonly Kind[] = ['film', 'music', 'show', 'read', 'video', 'film', 'live', 'talk', 'news', 'show', 'picture', 'book', 'video'];
export function mixed(things: readonly Thing[], day = DAY): Thing[] {
  const piles = new Map<Kind, Thing[]>();
  for (const thing of shuffled(things, day)) piles.set(thing.kind, [...(piles.get(thing.kind) ?? []), thing]);
  const out: Thing[] = [];
  while (out.length < things.length) for (const kind of TURN) {
    const next = piles.get(kind)?.shift();
    if (next !== undefined) out.push(next);
  }
  return out;
}

const COMMON = new Map<string, number>();
for (const thing of ALL) for (const word of thing.words) COMMON.set(word, (COMMON.get(word) ?? 0) + 1);

/** The nearest to a thing first: the words they share (a rare one says more), its time, its kind, its maker. */
export function like(thing: Thing, among: readonly Thing[] = ALL): Thing[] {
  const words = new Set(thing.words);
  return among
    .filter((other) => other.id !== thing.id)
    .map((other) => {
      let near = 0;
      for (const word of other.words) if (words.has(word)) near += 3 / Math.log2(2 + (COMMON.get(word) ?? 1));
      if (near === 0 && other.maker !== thing.maker) return { other, near: 0 };
      if (thing.maker !== undefined && other.maker === thing.maker) near += 1.5;
      if (other.kind === thing.kind) near += 0.35;
      if (thing.year !== undefined && other.year !== undefined) near += Math.max(0, 0.5 - Math.abs(thing.year - other.year) / 40);
      return { other, near: near + worth(other) * 0.3 };
    })
    .filter((each) => each.near > 0)
    .sort((a, b) => b.near - a.near)
    .map((each) => each.other);
}

/** What was typed, found as a person means it: a name, a maker, a kind, a word, "60s". */
export function found(typed: string): Thing[] {
  const asked = typed.toLowerCase().split(/\s+/).filter((word) => word !== '');
  if (asked.length === 0) return [];
  return ALL.map((thing) => {
    const title = thing.title.toLowerCase();
    const rest = [thing.maker ?? '', KIND_WORDS[thing.kind].one, COLUMN_OF[thing.kind], thing.language ?? '', ...thing.words].join(' ').toLowerCase();
    const decade = thing.year === undefined ? '' : `${Math.floor(thing.year / 10) * 10}s`;
    let score = 0;
    for (const word of asked) {
      const stem = word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word;
      if (title.split(/[^\p{L}\p{N}]+/u).some((each) => each.startsWith(word))) score += 3;
      else if (rest.includes(stem)) score += 2;
      else if (String(thing.year) === word || (/^(\d\d)?\d0s$/.test(word) && decade.endsWith(word))) score += 2;
      else return { thing, score: 0 };
    }
    return { thing, score: score + worth(thing) };
  })
    .filter((each) => each.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 40)
    .map((each) => each.thing);
}

/** A smaller copy of a cover where its host offers one, for when it is drawn small. */
export function smallPic(pic: string): string {
  return pic.replace('image.tmdb.org/t/p/w500/', 'image.tmdb.org/t/p/w154/').replace(/\/hqdefault\.jpg$/, '/mqdefault.jpg');
}

/** Where one was in each sketch and part, kept while the site is open: back is exactly where one was. */
export const PLACES = new Map<string, unknown>();

const OPENED = 'debaser.media.try.opened.v1';
/** What was opened in these sketches, newest first, in this browser only. */
export function openedBefore(): Thing[] {
  try {
    const ids: unknown = JSON.parse(window.localStorage.getItem(OPENED) ?? '[]');
    return (Array.isArray(ids) ? ids : []).map((id) => BY_ID.get(String(id))).filter((thing): thing is Thing => thing !== undefined);
  } catch {
    return [];
  }
}
export function noteOpenedHere(thing: Thing) {
  try {
    window.localStorage.setItem(OPENED, JSON.stringify([thing.id, ...openedBefore().map((each) => each.id).filter((id) => id !== thing.id)].slice(0, 12)));
  } catch {
    // Not remembered, then.
  }
}
