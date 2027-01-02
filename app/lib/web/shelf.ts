/**
 * The shelves the phone's MEDIA shows before anybody has searched (`/api/web/shelf`): what each may be asked for. Shared by the page
 * and the route, so neither can ask for, or answer, a shelf the other does not know. Pure.
 */
export type ShelfName = 'books' | 'day' | 'magazines' | 'papers' | SoundShelf;
/** What one hears: songs and records, whole concerts, books read aloud, radio plays. */
export type SoundShelf = 'songs' | 'aloud' | 'radio';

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

/**
 * The sorts of each, and where the Internet Archive keeps them: its 78s (every one a song), its net labels (records given away by who
 * made them), its live concerts, LibriVox's books, its old radio. `wanted`: a query of our own words only.
 */
const SIDES = 'mediatype:audio AND collection:georgeblood';
const LABELS = 'mediatype:audio AND collection:netlabels';
const ALOUD = 'mediatype:audio AND collection:librivoxaudio AND language:(eng OR English)';
const RADIO = 'mediatype:audio AND collection:oldtimeradio';
type SoundSort = { id: string; label: string; wanted: string };
export const SOUND_SORTS: Readonly<Record<SoundShelf, readonly SoundSort[]>> = {
  songs: [
    { id: 'jazz', label: 'Jazz', wanted: `${SIDES} AND subject:(jazz)` },
    { id: 'blues', label: 'Blues', wanted: `${SIDES} AND subject:(blues)` },
    { id: 'rocknroll', label: "Rock 'n' roll", wanted: `${SIDES} AND subject:("rock and roll" OR "rhythm and blues" OR "R&B")` },
    { id: 'electronic', label: 'Electronic', wanted: `${LABELS} AND subject:(electronic)` },
    { id: 'hiphop', label: 'Hip hop', wanted: `${LABELS} AND subject:(hip-hop OR hiphop)` },
    { id: 'ambient', label: 'Calm', wanted: `${LABELS} AND subject:(ambient)` },
    { id: 'rock', label: 'Rock', wanted: `${LABELS} AND subject:(rock OR indie)` },
    { id: 'concerts', label: 'Whole concerts', wanted: 'mediatype:etree' },
    { id: 'classical', label: 'Classical', wanted: `${SIDES} AND subject:(classical)` },
    { id: 'country', label: 'Country', wanted: `${SIDES} AND subject:(country OR hillbilly)` },
    { id: 'dance', label: 'Old dance bands', wanted: `${SIDES} AND subject:(dance OR foxtrot OR "fox trot" OR swing)` },
  ],
  aloud: [
    { id: 'loved', label: 'Most loved', wanted: ALOUD },
    { id: 'detective', label: 'Detective', wanted: `${ALOUD} AND subject:(mystery OR detective)` },
    { id: 'adventure', label: 'Adventure', wanted: `${ALOUD} AND subject:(adventure)` },
    { id: 'future', label: 'Science fiction', wanted: `${ALOUD} AND subject:("science fiction")` },
    { id: 'horror', label: 'Horror', wanted: `${ALOUD} AND subject:(ghost OR horror)` },
    { id: 'love', label: 'Love', wanted: `${ALOUD} AND subject:(romance OR love)` },
    { id: 'funny', label: 'Funny', wanted: `${ALOUD} AND subject:(humor OR humour OR comedy)` },
    { id: 'tales', label: 'Fairy tales', wanted: `${ALOUD} AND subject:("fairy tales" OR "fairy tale")` },
    { id: 'thought', label: 'Philosophy', wanted: `${ALOUD} AND subject:(philosophy)` },
    { id: 'poems', label: 'Poems', wanted: `${ALOUD} AND subject:(poetry OR poems)` },
  ],
  radio: [
    { id: 'loved', label: 'Most loved', wanted: RADIO },
    { id: 'detective', label: 'Detective', wanted: `${RADIO} AND subject:(mystery OR detective)` },
    { id: 'funny', label: 'Comedy', wanted: `${RADIO} AND subject:(comedy)` },
    { id: 'future', label: 'Science fiction', wanted: `${RADIO} AND subject:("science fiction")` },
    { id: 'horror', label: 'Horror', wanted: `${RADIO} AND subject:(horror OR suspense)` },
    { id: 'western', label: 'Western', wanted: `${RADIO} AND subject:(western)` },
  ],
};
/** Where each is looked for by words. */
export const SOUND_ALL: Readonly<Record<SoundShelf, string>> = { songs: '((mediatype:audio AND collection:(georgeblood OR netlabels)) OR mediatype:etree)', aloud: ALOUD, radio: RADIO };
export const isSoundShelf = (value: unknown): value is SoundShelf => value === 'songs' || value === 'aloud' || value === 'radio';
export const isSoundSort = (of: SoundShelf, sort: string): boolean => SOUND_SORTS[of].some((each) => each.id === sort);

/** Our own copy of a book's cover, by Open Library's number of it (shelf-keep.ts). */
export const coverAddress = (number: number): string => `/api/web/shelf/cover/${number}`;
const COVER = /^https:\/\/covers\.openlibrary\.org\/b\/id\/([1-9]\d{0,9})-M\.jpg$/;
export const coverNumber = (address: string | undefined): number | null => {
  const number = COVER.exec(address ?? '')?.[1];
  return number === undefined ? null : Number(number);
};

/** What the route answers. */
export type ShelfAnswer = { items: import('./types').WebItem[]; next: string | null; problem: string | null };
