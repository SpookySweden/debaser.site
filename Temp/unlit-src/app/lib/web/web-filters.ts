import { authorList, authorWords, matchesAuthor, MAX_AUTHORS } from './search';
import { isMediaServerId } from './media-servers';
import { PLATFORM_LABELS, STREAM_PLATFORMS, type ReadingPlatform, type WebItem, type WebItemKind, type WebPlatform } from './types';
import { readSort, type SortChoice } from './web-sort';
import { filterLanguage, inLanguage, languageName } from './language';
import { attributesOf, hasAttributes, impossibleWords, matchesAttributes, readDay, readDur, readLic, type Attributes, type AttributeRow } from './attribute-filters';

// A media server's titles are saved rows too (SPEC-media-servers.md): read with the stream, never asked live.
const streamPlatform = (platform: string) => (STREAM_PLATFORMS as readonly string[]).includes(platform) || isMediaServerId(platform);

/**
 * WHERE FROM's READING group (SPEC-media-feed.md, list 3): the four kinds of reading `/api/web/brief` serves. Each is a
 * SOURCE of its own, `in:news`; neither the stream nor a live source is asked for it, the page reads the brief instead
 * (WebStream.tsx), and an ALL search never shows reading. The keys say the kinds in the plural, as the spec wrote them.
 */
export const READING_SOURCES = ['paper', 'news', 'longread', 'tech'] as const satisfies readonly ReadingPlatform[];
const READING_LABELS: Readonly<Record<ReadingPlatform, string>> = { paper: 'PAPERS', news: 'NEWS', longread: 'LONG READS', tech: 'TECH' };

export function isReadingSource(source: unknown): source is ReadingPlatform {
  return typeof source === 'string' && (READING_SOURCES as readonly string[]).includes(source);
}

/**
 * The /web search's two filters (Luke, 2026-10-31: "a search filter that allows you to sort by all of the
 * current aggregates and another that lets you sort by file, similar to the search function in the forum.
 * combine the searches"). Pure and client-safe; `scripts/check-web-filters.cjs` holds it.
 *
 * The search box text is the one truth. The filters are typed in it the forum's way, `in:youtube` and
 * `type:audio`, and the SOURCE and TYPE keys only write those words into the box (`withFilter`), so the keys
 * and the typed words can never disagree. The address carries the same three things: `?q=&in=&type=`.
 *
 * The filters also decide which live sources are asked at all (`sourcesToAsk`): one that cannot match is
 * never called. YouTube is asked only when the filter allows YouTube and video, which saves its daily quota.
 *
 * A third filter, `from:` (Luke, 2026-10-31: "search by author ... similar to the 'from' discord kind of search
 * feature in the forum"): `from:prelinger` or `from:"rick prelinger"` keeps one creator's items (search.ts
 * `matchesAuthor`). Two are either creator, as on the forum; the saved stream reads them all, and a live source,
 * asked about one creator at a time, the first. A creator's name on a row writes it into the box (`withAuthor`).
 *
 * A fourth, `sort:` (SPEC-web-sort.md): `sort:popular`, `sort:newest`, `sort:oldest` (`sort:best`, the default since
 * 2026-11-03, is no word at all). The SORT keys and the flip key write it; the address carries `?sort=popular`,
 * `?sort=date` or `?sort=date&dir=asc`. web-sort.ts says what each order means.
 */

export type FilterKey = 'in' | 'type' | 'from' | 'vibe' | 'sort' | 'lang' | 'is' | keyof Attributes;

/** A sort as typed after `sort:`; BEST MATCH, the default (Luke, 2026-11-03), has no word. */
export type SortWord = 'popular' | 'newest' | 'oldest';

export type SourceValue = 'all' | WebPlatform;
export type TypeValue = 'all' | Exclude<WebItemKind, 'other'>;

/**
 * Every live source and the kinds of item it can return. The client asks exactly these
 * (scripts/check-web-live-merge.cjs holds them against the server's SEARCH_PROVIDERS).
 */
export const LIVE_SOURCE_KINDS: Readonly<Partial<Record<WebPlatform, readonly WebItemKind[]>>> = {
  youtube: ['video'],
  internet_archive: ['video', 'audio', 'image', 'text', 'other'],
  wikimedia_commons: ['video', 'audio', 'image', 'text', 'other'],
  peertube: ['video'],
  openverse: ['image'],
  // TMDB's films and shows: asked only when KINO is the SOURCE (`sourcesToAsk`), never in an ALL search.
  kino: ['video'],
  // Asked only when chosen, as KINO is (`sourcesToAsk`): Open Library's books and LibriVox's audiobooks (SPEC-books.md).
  books: ['text'],
  audiobooks: ['audio'],
  // Anna's Archive (Luke, 2026-11-13: "annahs archive as a specific search option under where from"). Reaches the
  // real mirrors through the server's shadow-books fetch (DoH, proxies — Vercel's DNS refuses the real hosts). When
  // nothing is reachable the source answers with no items; the panel still lists it so the reader can pick it.
  anna: ['text'],
  // Twitch's channels live now (SPEC-live-streams.md): video, and only ever live.
  twitch: ['video'],
};

/** The live sources that can say what is on now: the only ones the `[ ● LIVE ]` key asks (SPEC-live-streams.md). */
export const ON_NOW_SOURCES: readonly WebPlatform[] = ['twitch', 'youtube'];

export const LIVE_PROVIDERS = Object.keys(LIVE_SOURCE_KINDS) as WebPlatform[];

/** How many creators the `from:` suggestion list offers at once. */
const MAX_CREATOR_SUGGESTIONS = 8;

/** A platform as it is typed after `in:`: its id with hyphens, `internet-archive`. */
export function sourceWord(value: SourceValue): string {
  return value.replace(/_/g, '-');
}

/**
 * The SOURCE choices, from the registries: KINO, then every platform the stream reads or a search asks, in
 * the labels' order. A new provider or stream adapter appears here by itself. (Vimeo, reached only by a pasted
 * link, is neither, so it is not offered.) The media servers are not choices (Luke, 2026-11-02: "remove the
 * 'server 1 server 2' search parameters"): their titles show in every search, with a SERVER button each.
 * SAVED (the hourly stream alone) is not a choice either (Luke, 2026-11-03): the stream shows in every ALL search.
 */
export const SOURCE_OPTIONS: readonly { value: SourceValue; label: string }[] = [
  { value: 'all', label: 'ALL' },
  { value: 'kino', label: PLATFORM_LABELS.kino },
  ...(Object.keys(PLATFORM_LABELS) as WebPlatform[])
    .filter((platform) => platform !== 'kino' && !isMediaServerId(platform) && (platform in LIVE_SOURCE_KINDS || streamPlatform(platform)))
    .map((platform) => ({ value: platform, label: PLATFORM_LABELS[platform] })),
  ...READING_SOURCES.map((platform) => ({ value: platform, label: READING_LABELS[platform] })),
];

// Luke, 2026-11-13 ("two book buttons in the media filter"): the TEXT kind is back under WHAT KIND and the BOOKS group
// is back under WHERE FROM with Anna's Archive as a new source. One filter of each kind for books, as before.
export const TYPE_OPTIONS: readonly { value: TypeValue; label: string }[] = [
  { value: 'all', label: 'ALL' },
  { value: 'video', label: 'VIDEO' },
  { value: 'audio', label: 'AUDIO' },
  { value: 'image', label: 'IMAGE' },
  { value: 'text', label: 'TEXT' },
];

/** Short words people will type, beside each platform's own (`in:archive`, `in:commons`). */
const SOURCE_ALIASES: Readonly<Record<string, SourceValue>> = {
  archive: 'internet_archive',
  ia: 'internet_archive',
  commons: 'wikimedia_commons',
  wikimedia: 'wikimedia_commons',
  yt: 'youtube',
  ttv: 'twitch',
  tmdb: 'kino',
  annas: 'anna',
  annas_archive: 'anna',
  papers: 'paper',
  long_read: 'longread',
  long_reads: 'longread',
  longreads: 'longread',
  reads: 'longread',
};

export function readSource(word: unknown): SourceValue | null {
  if (typeof word !== 'string') return null;
  const wanted = word.trim().toLowerCase().replace(/-/g, '_');
  const alias = Object.prototype.hasOwnProperty.call(SOURCE_ALIASES, wanted) ? SOURCE_ALIASES[wanted] : undefined;
  if (alias !== undefined) return alias;
  // Without the hyphen is the same source: `in:server1` is `in:server-1` (Luke, 2026-11-01).
  const squashed = wanted.replace(/_/g, '');
  return (
    SOURCE_OPTIONS.find((option) => option.value === wanted)?.value ??
    SOURCE_OPTIONS.find((option) => option.value.replace(/_/g, '') === squashed)?.value ??
    null
  );
}

export function readType(word: unknown): TypeValue | null {
  if (typeof word !== 'string') return null;
  const wanted = word.trim().toLowerCase();
  return TYPE_OPTIONS.find((option) => option.value === wanted)?.value ?? null;
}

export type WebSearch = {
  /** What is left once the filters are taken out: the words of the search, or a pasted link. */
  text: string;
  source: SourceValue;
  type: TypeValue;
  /** `from:` creators as typed, at most MAX_AUTHORS, each with a letter or digit in it. Absent: anyone. */
  authors?: readonly string[];
  /** `vibe:on` (the VIBE key): mood and tag words (search-intent.ts). Absent: off. */
  vibe?: true;
  /** `sort:` (the SORT keys and the flip key). Absent: BEST MATCH. */
  sort?: SortWord;
  /** `lang:` (the LANGUAGE row; Luke's list, 2026-11-14, M13): a two-letter language. Absent: any language. */
  lang?: string;
  /** `is:live` (the `[ ● LIVE ]` key, SPEC-live-streams.md): only what is on now. Absent: everything. */
  live?: true;
} & Attributes; // `dur:` `since:` `until:` `lic:` (attribute-filters.ts)

const FILTER = /(^|\s)(in|type|from|vibe|sort|lang|is|dur|since|until|lic):("[^"]*"?|\S*)/gi;

/** `is:live` as typed (`is:on`, `is:now` too); `is:all` / `is:any` clears it; anything else is no change. */
function readIs(word: string): boolean | null {
  const wanted = word.trim().toLowerCase();
  if (wanted === 'live' || wanted === 'on' || wanted === 'now') return true;
  return wanted === 'all' || wanted === 'any' || wanted === 'off' ? false : null;
}

/**
 * The LANGUAGE row's keys (M13), the languages most of MEDIA's sources carry. Any other is typed: `lang:` takes a code
 * (`lang:fi`), a library code (`lang:fin`) or its English name (`lang:finnish`).
 */
export const LANGUAGE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: 'en', label: 'ENGLISH' },
  { value: 'es', label: 'SPANISH' },
  { value: 'fr', label: 'FRENCH' },
  { value: 'de', label: 'GERMAN' },
  { value: 'it', label: 'ITALIAN' },
  { value: 'pt', label: 'PORTUGUESE' },
  { value: 'nl', label: 'DUTCH' },
  { value: 'ru', label: 'RUSSIAN' },
  { value: 'ja', label: 'JAPANESE' },
  { value: 'zh', label: 'CHINESE' },
  { value: 'ko', label: 'KOREAN' },
  { value: 'ar', label: 'ARABIC' },
];

/** `lang:` as typed: a language, `all`/`any` to clear it (`'all'`), or null for no change. */
function readLang(word: string): string | 'all' | null {
  const wanted = word.trim().toLowerCase();
  if (wanted === 'all' || wanted === 'any') return 'all';
  return filterLanguage(wanted);
}

/** A language's name for the page: the key's label, else its English name in capitals. */
export function languageLabel(lang: string): string {
  return LANGUAGE_OPTIONS.find((option) => option.value === lang)?.label ?? languageName(lang).toUpperCase();
}

/** Words people will type after `sort:`; the default's words (`best`, `match`) clear it. Anything else: no change. */
const SORT_WORDS: Readonly<Record<string, SortWord | 'best'>> = {
  best: 'best',
  match: 'best',
  relevance: 'best',
  popular: 'popular',
  popularity: 'popular',
  top: 'popular',
  newest: 'newest',
  new: 'newest',
  latest: 'newest',
  date: 'newest',
  oldest: 'oldest',
  old: 'oldest',
};

function readSortWord(word: string): SortWord | 'best' | null {
  const wanted = word.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(SORT_WORDS, wanted) ? SORT_WORDS[wanted] : null;
}

/** The order a search is shown in (web-sort.ts). */
export function sortOf(search: Pick<WebSearch, 'sort'>): SortChoice {
  if (search.sort === 'popular') return { sort: 'popular', dir: 'desc' };
  if (search.sort === 'newest' || search.sort === 'oldest') return { sort: 'date', dir: search.sort === 'oldest' ? 'asc' : 'desc' };
  return { sort: 'best', dir: 'desc' };
}

/** The word for an order (the reverse of `sortOf`); undefined for the default. */
function sortWordOf(choice: SortChoice): SortWord | undefined {
  if (choice.sort === 'best') return undefined;
  if (choice.sort === 'popular') return 'popular';
  return choice.dir === 'asc' ? 'oldest' : 'newest';
}

/** `vibe:on` / `vibe:off` as typed; anything else is no change. */
function readVibe(word: string): boolean | null {
  const wanted = word.trim().toLowerCase();
  if (wanted === 'on' || wanted === 'yes' || wanted === '1') return true;
  return wanted === 'off' || wanted === 'no' || wanted === '0' ? false : null;
}

/** The creators of a search, or none (an absent list and an empty one are the same search). */
export function authorsOf(search: Pick<WebSearch, 'authors'>): readonly string[] {
  return search.authors ?? [];
}

/**
 * What the box says. The last `in:` and `type:` win; every `from:` counts (the same creator once). A filter
 * with an unknown or empty value is simply dropped.
 */
export function parseWebSearch(box: string): WebSearch {
  let source: SourceValue = 'all';
  let type: TypeValue = 'all';
  let vibe = false;
  let sort: SortWord | 'best' = 'best';
  let lang: string | 'all' = 'all';
  let live = false;
  const attributes: Record<keyof Attributes, string> = { dur: 'any', since: 'any', until: 'any', lic: 'any' };
  const authors: string[] = [];
  const text = box
    .replace(FILTER, (_whole, space: string, key: string, raw: string) => {
      const value = raw.replace(/^"|"$/g, '');
      const filter = key.toLowerCase();
      if (filter === 'dur' || filter === 'since' || filter === 'until' || filter === 'lic') attributes[filter] = readAttribute(filter, value) ?? attributes[filter];
      else if (filter === 'lang') lang = readLang(value) ?? lang;
      else if (filter === 'is') live = readIs(value) ?? live;
      else if (filter === 'in') source = readSource(value) ?? source;
      else if (filter === 'type') type = readType(value) ?? type;
      else if (filter === 'vibe') vibe = readVibe(value) ?? vibe;
      else if (filter === 'sort') sort = readSortWord(value) ?? sort;
      else if (authorWords(value) !== null) authors.push(value.trim());
      return space;
    })
    .replace(/\s+/g, ' ')
    .trim();
  const kept = keptAuthors(authors);
  const search: WebSearch = kept.length > 0 ? { text, source, type, authors: kept } : { text, source, type };
  if (vibe) search.vibe = true;
  if (sort !== 'best') search.sort = sort;
  if (lang !== 'all') search.lang = lang;
  if (live) search.live = true;
  for (const key of ATTRIBUTE_KEYS) if (attributes[key] !== 'any') setAttribute(search, key, attributes[key]);
  return search;
}

const ATTRIBUTE_KEYS = ['dur', 'since', 'until', 'lic'] as const satisfies readonly (keyof Attributes)[];

/** A value as typed after one of the four: the value kept, `any` to clear it, or null for no change. */
function readAttribute(key: keyof Attributes, word: string): string | null {
  return key === 'dur' ? readDur(word) : key === 'lic' ? readLic(word) : readDay(word);
}

/** Sets one of the four, or takes it out when the word is `any` or no value at all. */
function setAttribute(search: Attributes, key: keyof Attributes, word: string): void {
  const value = readAttribute(key, word);
  if (value === null || value === 'any') delete search[key];
  else Object.assign(search, { [key]: value });
}

/** Names whose words are the same are one creator; at most MAX_AUTHORS, in the order typed. */
function keptAuthors(names: readonly string[]): string[] {
  const seen = new Set<string>();
  return names
    .filter((name) => {
      const key = authorWords(name)?.join(' ');
      if (key === undefined || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_AUTHORS);
}

/** A creator as it is typed after `from:`: quoted when it has a space; a quote inside it is dropped. */
export function authorWord(name: string): string {
  const plain = name.replace(/"/g, '').trim();
  return /\s/.test(plain) ? `"${plain}"` : plain;
}

/** The box text for a search: the words first, then the filters that are not ALL. */
export function formatWebSearch(search: WebSearch): string {
  return [
    search.text,
    search.source === 'all' ? '' : `in:${sourceWord(search.source)}`,
    search.type === 'all' ? '' : `type:${search.type}`,
    ...authorsOf(search).map((name) => `from:${authorWord(name)}`),
    search.vibe ? 'vibe:on' : '',
    search.sort ? `sort:${search.sort}` : '',
    search.lang ? `lang:${search.lang}` : '',
    search.live ? 'is:live' : '',
    ...ATTRIBUTE_KEYS.map((key) => (search[key] ? `${key}:${search[key]}` : '')),
  ]
    .filter((part) => part.length > 0)
    .join(' ');
}

/** A creator's name pressed on a row: everything from them, under the same SOURCE and TYPE, words dropped. */
export function withAuthor(box: string, name: string): string {
  const search = parseWebSearch(box);
  return formatWebSearch({ source: search.source, type: search.type, text: '', authors: keptAuthors([name]), ...(search.vibe ? { vibe: true as const } : {}), ...(search.sort ? { sort: search.sort } : {}), ...(search.lang ? { lang: search.lang } : {}), ...(search.live ? { live: true as const } : {}), ...attributesOf(search) });
}

/** `[ × NAME ]` on a chosen creator: the box without that `from:`, everything else untouched. */
export function withoutAuthor(box: string, name: string): string {
  const search = parseWebSearch(box);
  const left = authorsOf(search).filter((author) => author !== name);
  if (left.length > 0) search.authors = left;
  else delete search.authors;
  return formatWebSearch(search);
}

/** `[ RESET FILTERS ]`: every filter back to its start (ALL, ALL, anyone, VIBE off, BEST MATCH), the words kept. */
export function withoutFilters(box: string): string {
  return formatWebSearch({ text: parseWebSearch(box).text, source: 'all', type: 'all' });
}

/** Whether a box sets any filter at all (RESET has nothing to do otherwise). */
export function hasFilters(search: WebSearch): boolean {
  return search.source !== 'all' || search.type !== 'all' || authorsOf(search).length > 0 || search.vibe === true || search.sort !== undefined || search.lang !== undefined || search.live === true || hasAttributes(search);
}

/**
 * The WHERE FROM section's small groups (Luke, 2026-11-13: "organised and much clearer"). Every SOURCE choice lands in
 * one group: a platform not named here goes to OTHER, so a new provider can never go missing from the panel
 * (`scripts/check-web-filters.cjs` holds it). ALL stays its own key above the groups.
 */
const SOURCE_GROUP_OF: Readonly<Partial<Record<WebPlatform, string>>> = {
  kino: 'FILMS AND VIDEO',
  youtube: 'FILMS AND VIDEO',
  peertube: 'FILMS AND VIDEO',
  vimeo: 'FILMS AND VIDEO',
  twitch: 'FILMS AND VIDEO',
  internet_archive: 'ARCHIVES (EVERY KIND)',
  podcast: 'SOUND',
  audiobooks: 'SOUND',
  openverse: 'PICTURES',
  wikimedia_commons: 'PICTURES',
  books: 'BOOKS',
  ipfs: 'BOOKS',
  standard_ebooks: 'BOOKS',
  anna: 'BOOKS',
  paper: 'READING',
  news: 'READING',
  longread: 'READING',
  tech: 'READING',
};
const SOURCE_GROUP_ORDER = ['FILMS AND VIDEO', 'SOUND', 'PICTURES', 'BOOKS', 'READING', 'ARCHIVES (EVERY KIND)', 'OTHER'];

export function sourceGroups(): { heading: string; options: { value: SourceValue; label: string }[] }[] {
  const groups = new Map<string, { value: SourceValue; label: string }[]>();
  for (const option of SOURCE_OPTIONS) {
    if (option.value === 'all') continue;
    const heading = SOURCE_GROUP_OF[option.value] ?? 'OTHER';
    groups.set(heading, [...(groups.get(heading) ?? []), option]);
  }
  return SOURCE_GROUP_ORDER.flatMap((heading) => {
    const options = groups.get(heading);
    return options === undefined ? [] : [{ heading, options }];
  });
}

/** A SOURCE or TYPE key pressed: the box with that filter set (or taken out, for ALL), words untouched. */
export function withFilter(box: string, key: FilterKey, value: string): string {
  const search = parseWebSearch(box);
  if (key === 'dur' || key === 'since' || key === 'until' || key === 'lic') setAttribute(search, key, value);
  else if (key === 'in') search.source = readSource(value) ?? 'all';
  else if (key === 'vibe') {
    if (readVibe(value) === true) search.vibe = true;
    else delete search.vibe;
  } else if (key === 'sort') {
    const word = readSortWord(value);
    if (word === null || word === 'best') delete search.sort;
    else search.sort = word;
  } else if (key === 'lang') {
    const lang = readLang(value);
    if (lang === null || lang === 'all') delete search.lang;
    else search.lang = lang;
  } else if (key === 'is') {
    if (readIs(value) === true) search.live = true;
    else delete search.live;
  } else search.type = readType(value) ?? 'all';
  return formatWebSearch(search);
}

/** The address for a search, so it can be shared: `/media?q=&in=&type=` with only what is set (the page was /web, then /archive). */
export function searchAddress(search: WebSearch): string {
  const params = new URLSearchParams();
  if (search.text.length > 0) params.set('q', search.text);
  if (search.source !== 'all') params.set('in', sourceWord(search.source));
  if (search.type !== 'all') params.set('type', search.type);
  for (const name of authorsOf(search)) params.append('from', name);
  if (search.vibe) params.set('vibe', 'on');
  if (search.lang) params.set('lang', search.lang);
  if (search.live) params.set('live', '1');
  for (const key of ATTRIBUTE_KEYS) {
    const value = search[key];
    if (value) params.set(key, value);
  }
  const choice = sortOf(search);
  if (choice.sort === 'popular') params.set('sort', 'popular');
  else if (choice.sort === 'date') {
    params.set('sort', 'date');
    if (choice.dir === 'asc') params.set('dir', 'asc');
  }
  const query = params.toString();
  return query.length > 0 ? `/media?${query}` : '/media';
}

/** The box text an address stands for (the reverse of `searchAddress`). Unknown values are dropped. */
export function boxFromAddress(params: { get(name: string): string | null; getAll?(name: string): string[] }): string {
  const attributes: Attributes = {};
  for (const key of ATTRIBUTE_KEYS) setAttribute(attributes, key, params.get(key) ?? '');
  return formatWebSearch({
    ...attributes,
    text: (params.get('q') ?? '').slice(0, 600),
    source: readSource(params.get('in')) ?? 'all',
    type: readType(params.get('type')) ?? 'all',
    authors: keptAuthors((params.getAll?.('from') ?? []).map((name) => name.slice(0, 100))),
    ...(readVibe(params.get('vibe') ?? '') === true ? { vibe: true as const } : {}),
    ...withSortWord(readSort(params.get('sort'), params.get('dir'))),
    ...(params.get('live') === '1' ? { live: true as const } : {}),
    ...(() => {
      const lang = readLang(params.get('lang') ?? '');
      return lang === null || lang === 'all' ? {} : { lang };
    })(),
  });
}

function withSortWord(choice: SortChoice): { sort?: SortWord } {
  const word = sortWordOf(choice);
  return word === undefined ? {} : { sort: word };
}

/**
 * Which sources a search asks: the saved stream when it could match, and only the live sources whose
 * platform the SOURCE filter allows and which can return the TYPE asked for. Nothing is asked of the rest.
 */
/** Sources an ALL search never asks: each only when it is the SOURCE (KINO; BOOKS and AUDIOBOOKS, SPEC-books.md). */
export const ASKED_ONLY_WHEN_CHOSEN: readonly WebPlatform[] = ['kino', 'books', 'audiobooks', 'anna'];

export function sourcesToAsk(search: Pick<WebSearch, 'source' | 'type'> & Partial<Pick<WebSearch, 'live'>> & Attributes): { stream: boolean; live: WebPlatform[] } {
  // Dates that can match nothing (since after until, or after today): nobody is asked.
  if (impossibleWords(search) !== null) return { stream: false, live: [] };
  const typeOk = (kinds: readonly WebItemKind[]) => search.type === 'all' || kinds.includes(search.type);
  // The `[ ● LIVE ]` key: only the sources that can say what is on now; the saved stream holds no lives.
  if (search.live === true) {
    return { stream: false, live: ON_NOW_SOURCES.filter((platform) => (search.source === 'all' || search.source === platform) && typeOk(LIVE_SOURCE_KINDS[platform] ?? [])) };
  }
  // KINO is asked only when it is the SOURCE: an ALL search never fills up with TMDB's titles.
  const live = LIVE_PROVIDERS.filter(
    (platform) => (search.source === platform || (search.source === 'all' && !ASKED_ONLY_WHEN_CHOSEN.includes(platform))) && typeOk(LIVE_SOURCE_KINDS[platform] ?? []),
  );
  // KINO reads the stream too, for the titles a media server holds: those rows play, and take the KINO row's place.
  const stream = search.source === 'all' || search.source === 'kino' || streamPlatform(search.source);
  return { stream, live };
}

/**
 * Which single search request runs the media-server wildcard lookup, so it goes out exactly once per search
 * (wildcard-search.ts, called from the search route). The page fans an ALL search out into one request per live
 * provider and anchors the lookup on the first of them (internet-archive). A KINO search has only its own request,
 * and a media server's titles belong in KINO (`matchesFilters`), so it anchors there. Any other single source
 * (`in:youtube`, ...) never shows a media server, so it runs no lookup. `hasFirstProvider`: this request includes
 * SEARCH_PROVIDERS[0]. Before 2026-11-07 the route tested `hasFirstProvider` alone, so a KINO search — whose only
 * request is the kino one — never ran the lookup and wildcard servers never appeared under KINO.
 */
export function anchorsWildcard(only: string | null, hasFirstProvider: boolean): boolean {
  return hasFirstProvider || only === 'kino';
}

/** Whether a row belongs in the list under the filters. `fromStream`: it came from the stream, not a live search. */
export function matchesFilters(
  item: Pick<WebItem, 'platform' | 'kind' | 'creator' | 'media'> & Partial<Pick<WebItem, 'title' | 'description' | 'language'>> & AttributeRow,
  search: Pick<WebSearch, 'source' | 'type' | 'authors' | 'lang'> & Partial<Pick<WebSearch, 'live'>> & Attributes,
  fromStream: boolean,
): boolean {
  if (search.type !== 'all' && item.kind !== search.type) return false;
  // LENGTH, DATE, LICENCE: a row that says and does not match goes; one that does not say stays (attribute-filters.ts).
  if (!matchesAttributes(item, search)) return false;
  // The `[ ● LIVE ]` key: only what is on now.
  if (search.live === true && (item as { live?: true }).live !== true) return false;
  // LANGUAGE (M13): a row whose language is known and is the one asked; for English, also a row that says none (language.ts).
  if (search.lang !== undefined && !inLanguage({ ...item, title: item.title ?? '' }, search.lang)) return false;
  const authors = authorList(authorsOf(search));
  if (authors !== null && !matchesAuthor(item, authors)) return false;
  if (search.source === 'all') return true;
  // KINO: TMDB's rows, plus any media server's film or show — a live copy from a wildcard server (its row then
  // takes the KINO row's place, live-merge.ts `swap`), or a saved copy read from the stream. Before 2026-11-07 this
  // kept a media row only when `fromStream`, so a wildcard server's titles (found live, never ingested) were dropped
  // here and every KINO row read "NO SERVER HAS THIS".
  if (search.source === 'kino') return item.platform === 'kino' || (item.media?.copies.length ?? 0) > 0 || (fromStream && item.media !== undefined);
  // BOOKS: Open Library's Gutenberg works and the Internet Archive's library scans it asks for (Luke, 2026-11-11), a scan
  // keeping its own source's name. The saved stream isn't asked for BOOKS, so this only keeps what BOOKS found live.
  if (search.source === 'books' && !fromStream && item.platform === 'internet_archive' && item.kind === 'text') return true;
  // And the books on IPFS named in the site's own list (ipfs-catalogue.ts, Luke 2026-11-11), as IPFS rows.
  if (search.source === 'books' && !fromStream && item.platform === 'ipfs') return true;
  // And Standard Ebooks' editions from the site's own list (R1130-01, Luke 2026-11-30), as STANDARD EBOOKS rows.
  if (search.source === 'books' && !fromStream && item.platform === 'standard_ebooks') return true;
  // READING keeps its own rows here (`news` for `in:news`); the brief's news videos and lectures served under a kind are
  // let through by the page itself, which knows they came from the brief (WebStream.tsx `settle`).
  // A media-server title is one row for every server holding it: `in:server-2` keeps it when server 2 has a copy.
  return item.platform === search.source || (item.media?.copies.some((copy) => copy.server === search.source) ?? false);
}

/**
 * What the suggestion list offers while a filter's value is being typed, narrowed by what was typed. For `from:`,
 * the creators of the rows on the page (`creators`), like the forum offering the people on the board.
 */
export function suggestFilterValues(key: FilterKey, partial: string, creators: readonly string[] = []): { word: string; label: string }[] {
  const wanted = partial.trim().toLowerCase();
  if (key === 'from') {
    const typed = wanted.replace(/"/g, '');
    const seen = new Set<string>();
    return creators
      .filter((name) => {
        const key = authorWords(name)?.join(' ');
        if (key === undefined || seen.has(key) || !name.toLowerCase().includes(typed)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, MAX_CREATOR_SUGGESTIONS)
      .map((name) => ({ word: authorWord(name), label: 'CREATOR' }));
  }
  if (key === 'sort') {
    return [
      { word: 'best', label: 'BEST MATCH' },
      { word: 'popular', label: 'POPULAR' },
      { word: 'newest', label: 'NEWEST FIRST' },
      { word: 'oldest', label: 'OLDEST FIRST' },
    ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
  }
  if (key === 'lang') {
    return LANGUAGE_OPTIONS.map((option) => ({ word: option.value, label: option.label })).filter(
      (option) => wanted.length === 0 || option.word.startsWith(wanted) || option.label.toLowerCase().startsWith(wanted),
    );
  }
  if (key === 'is') {
    return [
      { word: 'live', label: 'ON NOW' },
      { word: 'all', label: 'EVERYTHING' },
    ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
  }
  if (key === 'dur') {
    return [
      { word: 'short', label: 'UNDER 4 MIN' },
      { word: 'medium', label: '4 TO 20 MIN' },
      { word: 'long', label: 'OVER 20 MIN' },
    ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
  }
  if (key === 'lic') {
    return [
      { word: 'pd', label: 'PUBLIC DOMAIN' },
      { word: 'cc', label: 'CREATIVE COMMONS' },
      { word: 'open', label: 'OPEN' },
    ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
  }
  // A date is typed: nothing to offer.
  if (key === 'since' || key === 'until') return [];
  if (key === 'vibe') {
    return [
      { word: 'on', label: 'MOOD AND TAG WORDS' },
      { word: 'off', label: 'PLAIN WORDS' },
    ].filter((option) => wanted.length === 0 || option.word.startsWith(wanted));
  }
  const all = key === 'in' ? SOURCE_OPTIONS : TYPE_OPTIONS;
  return all
    .filter((option) => option.value !== 'all')
    .map((option) => ({ word: key === 'in' ? sourceWord(option.value as SourceValue) : option.value, label: option.label }))
    .filter((option) => wanted.length === 0 || option.word.startsWith(wanted) || option.label.toLowerCase().includes(wanted));
}

/** The filter whose value the caret is in (`in:you|`), with where that value sits, or null. */
export function activeFilter(box: string, caret: number): { key: FilterKey; partial: string; start: number; end: number } | null {
  // A creator may be quoted with spaces in it (`from:"rick pre|`); the other values are one word.
  const pattern = /(?:^|\s)(in|type|from|vibe|sort|lang|is|dur|since|until|lic):("[^"]*"?|\S*)/gi;
  for (let match = pattern.exec(box); match !== null; match = pattern.exec(box)) {
    const start = match.index + match[0].indexOf(':') + 1;
    const end = start + match[2].length;
    if (caret >= start && caret <= end) return { key: match[1].toLowerCase() as FilterKey, partial: match[2], start, end };
  }
  return null;
}
