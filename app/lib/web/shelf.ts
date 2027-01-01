/**
 * The shelves the phone's MEDIA shows before anybody has searched (`/api/web/shelf`): what each may be asked for. Shared by the page
 * and the route, so neither can ask for, or answer, a shelf the other does not know. Pure.
 */
export type ShelfName = 'books' | 'day' | 'magazines' | 'papers';

/** The sorts of book one chooses by, and the subject Open Library files each under. */
export const BOOK_SORTS = [
  { id: 'loved', label: 'Most loved', subject: 'fiction' },
  { id: 'adventure', label: 'Adventure', subject: 'adventure stories' },
  { id: 'detective', label: 'Detective', subject: 'detective and mystery stories' },
  { id: 'future', label: 'Science fiction', subject: 'science fiction' },
  { id: 'horror', label: 'Horror', subject: 'horror tales' },
  { id: 'love', label: 'Love', subject: 'love stories' },
  { id: 'funny', label: 'Funny', subject: 'humor' },
  { id: 'tales', label: 'Fairy tales', subject: 'fairy tales' },
  { id: 'thought', label: 'Philosophy', subject: 'philosophy' },
  { id: 'poems', label: 'Poems', subject: 'poetry' },
] as const;
export type BookSort = (typeof BOOK_SORTS)[number]['id'];
export const isBookSort = (value: unknown): value is BookSort => BOOK_SORTS.some((each) => each.id === value);

/** The decades with magazines enough to choose from. */
export const MAGAZINE_DECADES: readonly number[] = [1890, 1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970];

/** A whole day between 1800 and 1999, as the Archive writes it into a newspaper's name. */
export const isPaperDay = (value: unknown): value is string =>
  typeof value === 'string' && /^1[89]\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value);

/** What the route answers. */
export type ShelfAnswer = { items: import('./types').WebItem[]; next: string | null; problem: string | null };
