import type { WebItem } from '../web/types';
import { titleWords, type Candidate, type UpNextJob } from './up-next-pick';

/**
 * UP NEXT in the reader (SPEC-up-next.md step 5; Luke, 2026-11-28: "three books when you finish reading one"). Pure: which
 * books are looked for and which found ones may be offered; `use-up-next-books.ts` does the looking, `up-next-pick.ts`
 * the choosing (one format, one card a job, nothing played in the last 30 days, nothing thumbed down).
 *
 * Only books the reader opens free: a Project Gutenberg copy, a library's scan from the Internet Archive, or a Standard
 * Ebooks edition (R1130-01). Never the finished book again in another edition. Never a
 * borrow-only or link-only book, never a shadow copy. A card's key opens the book; nothing is downloaded by the cards.
 */

/** The book that was just finished: the reader's own name for it, its title, and who wrote it. */
export type EndedBook = { ref: string; title: string; author: string };

/** The Open Library work a reader name is a copy of: `books:OL1W-pg11` and `books:OL1W` are the same book. */
export const workOf = (ref: string): string => ref.replace(/-pg\d+$/, '');

export const sameWork = (a: string, b: string): boolean => workOf(a) === workOf(b);

/** Whether the reader opens this found book free of charge, with no borrowing and no outside link. */
export function freeBook(item: Pick<WebItem, 'platform' | 'externalId' | 'kind' | 'book'>): boolean {
  if (item.kind !== 'text') return false;
  if (item.platform === 'books') return /-pg[1-9]\d*$/.test(item.externalId) || item.book?.scan === true;
  // Standard Ebooks' editions (R1130-01, Luke 2026-11-30): free, and the reader opens every one.
  if (item.platform === 'standard_ebooks') return true;
  // The Archive's library scans (a lending-library item never reaches here: the source drops it).
  return item.platform === 'internet_archive';
}

/** The words of a name, so "Carroll, Lewis" and "Lewis Carroll" are one person. */
const nameWords = (name: string): string[] => name.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word.length > 1);

/** Whether two author lines name the same person: every word of the shorter is in the longer. */
export function sameAuthor(a: string, b: string): boolean {
  const first = nameWords(a);
  const second = nameWords(b);
  if (first.length === 0 || second.length === 0) return false;
  const [few, many] = first.length <= second.length ? [first, second] : [second, first];
  return few.every((word) => many.includes(word));
}

/** Whether two titles are the same words, ignoring case and punctuation. */
const sameTitle = (a: string, b: string): boolean => {
  const words = (title: string) => title.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
  return words(a) !== '' && words(a) === words(b);
};

/**
 * What to look for, a job each: the author for CARRY ON, the telling words of the title for LIKE THIS, and for SOMETHING
 * ELSE the strongest word of the reader's own book taste that the title does not hold (`tasteWords`, strongest first).
 */
export function bookQueries(ended: EndedBook, tasteWords: readonly string[]): { job: UpNextJob; query: string }[] {
  const asked: { job: UpNextJob; query: string }[] = [];
  const own = titleWords([ended.title], 3);
  if (ended.author.trim() !== '') asked.push({ job: 'carry', query: ended.author.trim() });
  if (own.length > 0) asked.push({ job: 'like', query: own.join(' ') });
  const other = tasteWords.find((word) => !own.includes(word.toLowerCase()));
  if (other !== undefined) asked.push({ job: 'else', query: other });
  return asked;
}

/** Found books as cards. The finished book is left out; CARRY ON keeps to its author, SOMETHING ELSE to anybody else's. */
export function bookCandidates(ended: EndedBook, found: readonly { job: UpNextJob; item: WebItem }[]): Candidate[] {
  const cards: Candidate[] = [];
  for (const { job, item } of found) {
    if (!freeBook(item) || sameWork(item.id, ended.ref)) continue;
    const maker = item.creator ?? '';
    const theirs = ended.author !== '' && sameAuthor(maker, ended.author);
    // The finished book in another edition (Open Library's after Standard Ebooks', or the other way) is not a next book.
    if (theirs && sameTitle(item.title, ended.title)) continue;
    if (job === 'carry' && !theirs) continue;
    if (job === 'else' && theirs) continue;
    cards.push({
      job,
      ref: item.id,
      clues: { ref: item.id, title: item.title, inReader: true, maker },
      title: item.title,
      maker,
      picture: item.thumbnailUrl ?? null,
      why: job === 'carry' ? `MORE BY ${maker.toUpperCase()}` : job === 'like' ? `LIKE ${ended.title.toUpperCase()}` : 'FROM YOUR WIDER TASTE',
      add: { kind: 'web', item },
    });
  }
  return cards;
}
