/*
 * The phone's shelves (shelf.ts). SERVER ONLY: `/api/web/shelf` calls `readShelf`. Two public, keyless sources the site asks already:
 *
 * - `books`: Open Library's works of one subject that have a free scan in English, so each opens in the site's reader. Most people's
 *   reading lists first: the count decides the order and is never read. A work carries its English edition's name and cover, and its own
 *   first sentence, which is the "few words of it" one chooses by.
 * - `day`: the newspapers and weeklies the Internet Archive holds of one day (their names say the day), `magazines`: those of a decade,
 *   `papers`: either, by the words of a name. Never an access-restricted item.
 *
 * - `songs`, `aloud`, `radio`: what the Archive holds to hear, by sort, or by words of a name or of who made it.
 *
 * Read live; the shelves everybody sees are kept and renewed by shelf-keep.ts, a search rests in the day-long answer cache. An item's date is the day or year the thing came out (an Archive
 * row elsewhere on the site wears the day it was put up).
 */
import { toWebItem as archiveItem, IA_FIELDS } from './adapters/internet-archive';
import { safeFetchJson, type FetchLike } from './safe-fetch';
import { plausibleIsoDate, sanitiseText } from './sanitise';
import { BOOKS_FIELDS, toBookItem } from './search/providers/books';
import { BOOK_SORTS, isSoundShelf, MAGAZINE_DECADES, SOUND_ALL, SOUND_SORTS, type ShelfAnswer, type ShelfName, type SoundShelf } from './shelf';
import type { WebItem } from './types';
import { buildUrl } from './urls';

/** `words`: letters and digits only (`searchText`); `day` and `decade` are checked by the route. */
export type ShelfAsk = { of: ShelfName; sort: string; day: string; decade: number; words: string; page: number };
export type ShelfDeps = { fetch: FetchLike; now?: () => Date };

const LIBRARY = 'openlibrary.org';
const ARCHIVE = 'archive.org';
const ROWS = 24;
export const SHELF_PAGES = 20;
const TIMEOUT_MS = 15_000;
/** Open Library takes up to fifteen seconds over a shelf nobody has asked for today; after that the answer is kept. */
const LIBRARY_MS = 28_000;

/* ---------------------------------------------------------------- books */

export function bookShelfUrl(sort: string, page: number): string {
  const subject = (BOOK_SORTS.find((each) => each.id === sort) ?? BOOK_SORTS[0]).subject;
  return buildUrl(LIBRARY, ['search.json'], [
    ['q', `subject:"${subject}" ebook_access:public language:eng`],
    ['fields', `${BOOKS_FIELDS},author_alternative_name,first_sentence,editions,editions.title,editions.cover_i`],
    ['lang', 'en'],
    ['sort', 'readinglog'],
    ['limit', String(ROWS)],
    ['page', String(page)],
  ]);
}

const ENGLISH = /\b(the|and|was|of|to|in|is|it|that|had|you|with)\b/gi;
/** What an introduction says, and the book itself does not. */
const ABOUT = /\b(edition|published|publication|novel|novelist|novels|author|introduction|preface|foreword|translat\w*|readers|masterpiece|writer|critics|spoken by|subtitle|chapter|essay|collection|biograph\w*|illustrat\w*|extant|earliest)\b|\b(1[5-9]|20)\d\d\b/i;

/**
 * The book's own first words among the sentences Open Library has (every edition's, in every language, introductions too): English,
 * long enough to say something, and not about the book or its writer. Null when none is sure. Pure.
 */
export function firstWords(sentences: unknown, author: string): string | null {
  if (!Array.isArray(sentences)) return null;
  const surname = author.trim().split(/\s+/).at(-1)?.toLowerCase() ?? '';
  for (const raw of sentences) {
    const said = sanitiseText(raw, 240).replace(/\s+/g, ' ').trim();
    if (said.length < 24 || /[^\u0000-\u024f\u2010-\u2026]/.test(said) || ABOUT.test(said)) continue;
    if ((said.match(ENGLISH) ?? []).length < 2) continue;
    // (A sentence that names the writer is somebody else's.)
    if (surname.length > 2 && said.toLowerCase().includes(surname)) continue;
    // (A first line set in capitals, as printers do: "IT IS A truth".)
    return said.replace(/^(?:[A-Z]+[ ,])+(?=[a-z])/, (line) => line.toLowerCase()).replace(/^[a-z]/, (letter) => letter.toUpperCase()).replace(/\bi\b(?![.'’])/g, 'I');
  }
  return null;
}

/** The most read of those filed in their own letters. (Their other names there hold every slip anybody ever typed.) */
const NAMES: readonly (readonly [RegExp, string])[] = [[/Достоевск/, 'Fyodor Dostoyevsky'], [/Толст/, 'Leo Tolstoy'], [/Чехов/, 'Anton Chekhov'], [/Гогол/, 'Nikolai Gogol'], [/Тургенев/, 'Ivan Turgenev'], [/Пушкин/, 'Alexander Pushkin'], [/老子/, 'Laozi']];
const LATIN = /^[\u0020-\u024f\u2019]+$/;
/** A writer's name in the letters these pages are written in: "孙武 (Sun Tzu)" is Sun Tzu, and Фёдор Достоевский is found among his other names. Pure. */
export function latinName(name: string, others: unknown): string {
  if (LATIN.test(name)) return name;
  const read = NAMES.find(([letters]) => letters.test(name));
  if (read !== undefined) return read[1];
  const inside = /\(([^)]+)\)/.exec(name)?.[1];
  if (inside !== undefined && LATIN.test(inside)) return inside;
  const known = Array.isArray(others) ? others.filter((each): each is string => typeof each === 'string' && LATIN.test(each) && /^[A-Z][\u0061-\u024f'’-]+( [A-Z][\u0061-\u024f'’-]+)+$/.test(each)) : [];
  // (English spelling before others': no accents.)
  return known.find((each) => /^[\u0020-\u007e]+$/.test(each)) ?? known[0] ?? name;
}

/** One work as a row: the English name and cover where the work's own are in another language. */
export function shelfBook(doc: unknown, fetchedAt: string): WebItem | null {
  if (!doc || typeof doc !== 'object') return null;
  const record = doc as Record<string, unknown>;
  const edition = (record.editions as { docs?: unknown[] } | undefined)?.docs?.[0] as Record<string, unknown> | undefined;
  const title = sanitiseText(edition?.title, 300) || record.title;
  const cover = typeof edition?.cover_i === 'number' && edition.cover_i > 0 ? edition.cover_i : record.cover_i;
  // (A work whose year nobody wrote down stands at 1000, which the page does not say.)
  const year = typeof record.first_publish_year === 'number' && record.first_publish_year > 1000 ? record.first_publish_year : 1000;
  const item = toBookItem({ ...record, ...(Array.isArray(record.author_name) ? { author_name: record.author_name.map((name) => (typeof name === 'string' ? latinName(name, record.author_alternative_name) : name)) } : {}), title, cover_i: cover, first_publish_year: year }, fetchedAt, 'en');
  if (item === null || item.thumbnailUrl === undefined) return null;
  const words = firstWords(record.first_sentence, (item.creator ?? '').split(',')[0]);
  return words === null ? item : { ...item, description: words };
}

async function books(ask: ShelfAsk, deps: ShelfDeps): Promise<ShelfAnswer> {
  const body = (await safeFetchJson(bookShelfUrl(ask.sort, ask.page), { allowedHosts: [LIBRARY], fetchImpl: deps.fetch, timeoutMs: LIBRARY_MS })) as { docs?: unknown; numFound?: unknown } | null;
  if (!Array.isArray(body?.docs)) return { items: [], next: null, problem: 'COULD NOT READ' };
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items = body.docs.map((doc) => shelfBook(doc, fetchedAt)).filter((item): item is WebItem => item !== null);
  const found = typeof body.numFound === 'number' ? body.numFound : 0;
  return { items, next: found > ask.page * ROWS && ask.page < SHELF_PAGES ? String(ask.page + 1) : null, problem: null };
}

/* ---------------------------------------------------------------- old papers */

/** Magazines people still open for their own sake; the Archive's whole rack holds manuals and catalogues too. */
const MAGAZINES = ['pulpmagazinearchive', 'popularmechanics', 'pub_punch', 'pub_life', 'pub_national-geographic', 'pub_scientific-american', 'pub_popular-science-monthly', 'pub_vogue', 'pub_the-new-yorker', 'pub_harpers-bazaar', 'pub_saturday-evening-post', 'pub_illustrated-london-news', 'pub_puck', 'radioguide', 'macleansmagazine'];

/** An old paper is of before this year's end, as the newest decade of the magazines is: the Archive's rack holds last year's newsletters too. */
const OLD_UNTIL = Math.max(...MAGAZINE_DECADES) + 9;

export function paperShelfQuery({ of, day, decade, words }: Pick<ShelfAsk, 'of' | 'day' | 'decade' | 'words'>): string {
  return [
    ...(of === 'day'
      ? [`title:"${day}"`, 'collection:(newspapers OR sim_microfilm OR magazine_rack)']
      : of === 'magazines'
        ? [`collection:(${MAGAZINES.join(' OR ')})`, `date:[${decade}-01-01 TO ${decade + 9}-12-31]`]
        : [`title:(${words.split(' ').join(' AND ')})`, 'collection:(newspapers OR sim_microfilm OR magazine_rack OR pulpmagazinearchive)', `date:[1600-01-01 TO ${OLD_UNTIL}-12-31]`]),
    'mediatype:(texts)',
    'language:(eng OR English)',
    'NOT access-restricted-item:true',
    // (Indexes, and what the Archive itself shows no preview of.)
    'NOT title:(index OR snappy OR spicy)',
    'NOT collection:(no-preview OR mensmagazines)',
  ].join(' AND ');
}

export function paperShelfUrl(ask: Pick<ShelfAsk, 'of' | 'day' | 'decade' | 'words' | 'page'>): string {
  return buildUrl(ARCHIVE, ['advancedsearch.php'], [
    ['q', paperShelfQuery(ask)],
    ...IA_FIELDS.map((field) => ['fl[]', field] as const),
    // (The count decides the order and is never read.)
    ...(ask.of === 'papers' ? [] : [['sort[]', 'downloads desc'] as const]),
    ['rows', String(ROWS)],
    ['page', String(ask.page)],
    ['output', 'json'],
  ]);
}

async function papers(ask: ShelfAsk, deps: ShelfDeps): Promise<ShelfAnswer> {
  const body = (await safeFetchJson(paperShelfUrl(ask), { allowedHosts: [ARCHIVE], fetchImpl: deps.fetch, timeoutMs: TIMEOUT_MS })) as { response?: { docs?: unknown; numFound?: unknown } } | null;
  const docs = body?.response?.docs;
  if (!Array.isArray(docs)) return { items: [], next: null, problem: 'COULD NOT READ' };
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items: WebItem[] = [];
  for (const doc of docs) {
    const item = archiveItem(doc, fetchedAt);
    if (item === null || items.some((seen) => seen.id === item.id)) continue;
    const date = ask.of === 'day' ? `${ask.day}T00:00:00.000Z` : plausibleIsoDate([(doc as { date?: unknown }).date].flat()[0], fetchedAt);
    // (One whose day nobody wrote down would stand there as if it were new.)
    if (date === undefined || Number(date.slice(0, 4)) > OLD_UNTIL) continue;
    items.push({ ...item, publishedAt: date });
  }
  const found = typeof body?.response?.numFound === 'number' ? body.response.numFound : 0;
  return { items, next: found > ask.page * ROWS && ask.page < SHELF_PAGES ? String(ask.page + 1) : null, problem: null };
}

/* ---------------------------------------------------------------- what one hears */

export function soundShelfUrl({ of, sort, words, page }: { of: SoundShelf; sort: string; words: string; page: number }): string {
  const all = words.split(' ').join(' AND ');
  const wanted = words === '' ? (SOUND_SORTS[of].find((each) => each.id === sort) ?? SOUND_SORTS[of][0]).wanted : `${SOUND_ALL[of]} AND (title:(${all}) OR creator:(${all}))`;
  return buildUrl(ARCHIVE, ['advancedsearch.php'], [
    ['q', `${wanted} AND NOT access-restricted-item:true`],
    ...[...IA_FIELDS, 'runtime'].map((field) => ['fl[]', field] as const),
    // (The count decides the order and is never read.)
    ['sort[]', 'downloads desc'],
    ['rows', String(ROWS)],
    ['page', String(page)],
    ['output', 'json'],
  ]);
}

/** "0:17:31" or "29:50" in seconds; what is written any other way is not known. */
function runtimeOf(value: unknown): number | undefined {
  const text = String([value].flat()[0] ?? '');
  if (!/^\d{1,3}(:\d{2}){1,2}$/.test(text)) return undefined;
  const seconds = text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
  return seconds > 0 ? seconds : undefined;
}

async function sounds(ask: ShelfAsk & { of: SoundShelf }, deps: ShelfDeps): Promise<ShelfAnswer> {
  const body = (await safeFetchJson(soundShelfUrl(ask), { allowedHosts: [ARCHIVE], fetchImpl: deps.fetch, timeoutMs: TIMEOUT_MS })) as { response?: { docs?: unknown; numFound?: unknown } } | null;
  const docs = body?.response?.docs;
  if (!Array.isArray(docs)) return { items: [], next: null, problem: 'COULD NOT READ' };
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items: WebItem[] = [];
  for (const doc of docs) {
    const item = archiveItem(doc, fetchedAt);
    if (item === null || item.kind !== 'audio' || items.some((seen) => seen.id === item.id)) continue;
    const seconds = runtimeOf((doc as { runtime?: unknown }).runtime);
    // (1000 is how a shelf says: nobody knows. A radio show and a book read aloud wear the day they were put up, so theirs is not said.)
    const made = ask.of === 'songs' ? plausibleIsoDate([(doc as { date?: unknown }).date].flat()[0], fetchedAt) : undefined;
    items.push({ ...item, publishedAt: made ?? '1000-01-01T00:00:00.000Z', ...(seconds === undefined ? {} : { durationSeconds: seconds }) });
  }
  const found = typeof body?.response?.numFound === 'number' ? body.response.numFound : 0;
  return { items, next: found > ask.page * ROWS && ask.page < SHELF_PAGES ? String(ask.page + 1) : null, problem: null };
}

/** One page of one shelf. Never throws: a failure is one line, with nothing of the error in it. */
export async function readShelf(ask: ShelfAsk, deps: ShelfDeps): Promise<ShelfAnswer> {
  try {
    return await (ask.of === 'books' ? books(ask, deps) : isSoundShelf(ask.of) ? sounds({ ...ask, of: ask.of }, deps) : papers(ask, deps));
  } catch {
    return { items: [], next: null, problem: 'NO ANSWER' };
  }
}
