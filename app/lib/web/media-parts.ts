/*
 * MEDIA's parts (Luke, 2026-12-24: "this media tab needs selectable parts at the top for movies shows youtube news papers
 * books ... with movies and shows using all our sources, dont remove anything"). Pure and client-safe.
 *
 * YOUTUBE, NEWS, PAPERS and BOOKS are MEDIA's own WHERE FROM filter under a bigger key: a part writes `in:` into the search
 * box, so the address (`?in=news`), the filters, the search and Back all behave as they always did. MOVIES and SHOWS have
 * no such word, because they are several sources shown apart (films.ts): their address is `?part=movies&q=`.
 * ALL is MEDIA as it was.
 */
import { formatWebSearch, parseWebSearch, searchAddress, type SourceValue } from './web-filters';

export type FilmPart = 'movies' | 'shows';
export type PartId = 'all' | FilmPart | 'youtube' | 'news' | 'papers' | 'books';

/** The keys, in the order they stand. `says`: its explanation. */
export const PARTS: readonly { id: PartId; label: string; says: string }[] = [
  { id: 'all', label: 'ALL', says: 'Shows everything: every kind from every source, mixed.' },
  { id: 'movies', label: 'MOVIES', says: 'Shows only whole films, each source under its own heading.' },
  { id: 'shows', label: 'SHOWS', says: 'Shows only whole shows and episodes, each source under its own heading.' },
  { id: 'youtube', label: 'YOUTUBE', says: 'Shows only YouTube videos.' },
  { id: 'news', label: 'NEWS', says: 'Shows only the news: the broadcasters, the newspapers and Wikipedia\'s "In the news".' },
  { id: 'papers', label: 'PAPERS', says: 'Shows only research papers, from arXiv and Europe PMC.' },
  { id: 'books', label: 'BOOKS', says: 'Shows only books, to read on the site.' },
];

/** The WHERE FROM word each of the four filter parts writes into the box. */
const PART_SOURCE: Readonly<Partial<Record<PartId, SourceValue>>> = { youtube: 'youtube', news: 'news', papers: 'paper', books: 'books' };

export function isFilmPart(value: unknown): value is FilmPart {
  return value === 'movies' || value === 'shows';
}

/** MOVIES or SHOWS as the address says (`part=`), or null. */
export function filmPartFrom(value: string | null | undefined): FilmPart | null {
  return isFilmPart(value) ? value : null;
}

/** Which of the four a WHERE FROM choice is, `all` for no choice, or null when it is a source with no key up here. */
export function partOfSource(source: SourceValue): PartId | null {
  if (source === 'all') return 'all';
  return PARTS.find((part) => PART_SOURCE[part.id] === source)?.id ?? null;
}

/** The words MOVIES and SHOWS search for: the box with every filter word taken out. */
export function partWords(box: string): string {
  return parseWebSearch(box).text;
}

/** The box as a part leaves it: its `in:` (or none), the words and the other filters kept. MOVIES and SHOWS keep the words alone. */
export function partBox(part: PartId, box: string): string {
  const search = parseWebSearch(box);
  if (isFilmPart(part)) return search.text;
  return formatWebSearch({ ...search, source: PART_SOURCE[part] ?? 'all' });
}

/** The address a part and a box stand for, so a part can be linked and Back goes to the one before. */
export function partAddress(part: PartId, box: string): string {
  if (!isFilmPart(part)) return searchAddress(parseWebSearch(partBox(part, box)));
  const words = partWords(box);
  const params = new URLSearchParams({ part });
  if (words.length > 0) params.set('q', words);
  return `/media?${params.toString()}`;
}
