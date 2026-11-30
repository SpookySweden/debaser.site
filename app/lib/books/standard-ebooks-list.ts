import { STANDARD_EBOOKS_DATA as LIST } from './standard-ebooks-data';
import { wordsMatch, wordsOf } from './book-sources';
import { isStandardEbookPath } from './standard-ebooks';

/**
 * Standard Ebooks' catalogue as the site keeps it (R1130-01): `standard-ebooks-data.ts`, made by
 * `scripts/standard-ebooks-list.cjs` and committed, about 1,500 books. Server only (it is ~270 KB): BOOKS search
 * (`search/providers/books.ts`) and the book info and EPUB routes (`lib/web/books.ts`) read it; the browser never does.
 * Every entry is checked again here, so a bad line in the file never shows.
 */

/** One book: its id (`h-g-wells_the-time-machine`), page path, title, author, and the day Standard Ebooks released it. */
export type StandardEbook = { id: string; path: string; title: string; author: string; released: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** An entry search may list: a checked path its id matches, a title, an author, and a real release day. */
export function usableStandardEbook(book: StandardEbook): boolean {
  return (
    typeof book.id === 'string' &&
    typeof book.path === 'string' &&
    isStandardEbookPath(book.path, book.id) &&
    typeof book.title === 'string' &&
    book.title.trim().length > 0 &&
    book.title.length <= 300 &&
    typeof book.author === 'string' &&
    book.author.length <= 200 &&
    typeof book.released === 'string' &&
    DAY.test(book.released) &&
    !Number.isNaN(Date.parse(book.released))
  );
}

export const STANDARD_EBOOKS: readonly StandardEbook[] = LIST.filter(usableStandardEbook);
const BY_ID = new Map(STANDARD_EBOOKS.map((book) => [book.id, book]));

/** The book an id names, or null when the list has no such book. */
export function standardEbookById(id: string): StandardEbook | null {
  return BY_ID.get(id) ?? null;
}

/**
 * The books a BOOKS search finds, by `book-sources.ts`'s word matching: every word of the search in the title or the
 * author, and every `from:` word in the author. Books whose title holds every word come first, then the rest, each by
 * title. Nothing for an empty search.
 */
export function findStandardEbooks(words: string, author = '', books: readonly StandardEbook[] = STANDARD_EBOOKS): StandardEbook[] {
  const asked = wordsOf(words);
  const by = wordsOf(author);
  if (asked.length === 0 && by.length === 0) return [];
  const inTitle = (book: StandardEbook) => {
    const title = new Set(wordsOf(book.title));
    return asked.length > 0 && asked.every((word) => title.has(word));
  };
  return books
    .filter((book) => usableStandardEbook(book) && wordsMatch(book.title, book.author, asked, by))
    .map((book) => ({ book, first: inTitle(book) ? 0 : 1 }))
    .sort((a, b) => a.first - b.first || a.book.title.localeCompare(b.book.title))
    .map(({ book }) => book);
}
