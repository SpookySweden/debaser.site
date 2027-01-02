import { MUSIC_ROOT } from '../phone/music/tabs';
import { PHONE_ROOT } from '../phone/paths';
import { YOUTUBE_LINK_ON } from '../web/youtube-link';

/**
 * What is pressed into THE DISC (docs/disc.md): two sides of eight places, each with its parts in the order the small dial
 * turns through them. Pure, so a check can hold it. Every `at` is the phone layout's own address without its `/m`
 * (`app/lib/phone/paths.ts`), so a place shows what `/m` shows and stays right when that screen changes.
 */
export type Dye = { name: string; ink: 'black' | 'white' };

export type DiscPart = { label: string; at: string };

export type DiscPlace = {
  key: string;
  label: string;
  /** What it is, in a few plain words, for the line over its name and for a screen reader. */
  words: string;
  /** Its colour in a light theme (the whole field) and in a dark one (the light on the vinyl). */
  bright: Dye;
  dark: Dye;
  parts: readonly DiscPart[];
  /** Other addresses that belong to it, by their first word: a post is the forum's, a letter is COMMS's. */
  also?: readonly string[];
  /** Made ready while the record rests on it. Not for a place where being there is seen by others (a room). */
  warm?: boolean;
};

/** The part where people are: also what the record is called while somebody's page lies on it. */
const PEOPLE = 'PEOPLE';
export const nameOf = (place: DiscPlace, path: string): string => (place.key === 'comms' && path.startsWith('/profile/') ? PEOPLE : place.label);

/** MY MUSIC's address on the phone, without its `/m`. */
const MUSIC = MUSIC_ROOT.slice(PHONE_ROOT.length);

const dye = (name: string, ink: Dye['ink'] = 'black'): Dye => ({ name: `--dye-${name}`, ink });
const both = (name: string) => ({ bright: dye(name), dark: dye(name) });

export const SIDE_A: readonly DiscPlace[] = [
  {
    key: 'media',
    label: 'MEDIA',
    words: 'Watch, listen and read',
    ...both('flavine'),
    warm: true,
    parts: [
      { label: 'FOR YOU', at: '/media' },
      { label: 'VIDEOS', at: '/media?type=video' },
      { label: 'MUSIC', at: '/media?type=audio' },
      { label: 'READING', at: '/media?type=text' },
      { label: 'LIVE', at: '/media?live=1' },
      ...(YOUTUBE_LINK_ON ? [{ label: 'YOUTUBE', at: '/media?home=youtube' }] : []),
    ],
  },
  {
    key: 'room',
    label: 'ROOM',
    words: 'Watch together',
    ...both('brilliant-pink'),
    parts: [
      { label: 'MY ROOM', at: '/room' },
      { label: 'LIVE', at: '/stream' },
    ],
  },
  {
    key: 'music',
    label: 'MUSIC',
    words: 'Your songs and the queue',
    ...both('daffodil'),
    warm: true,
    parts: [
      { label: 'PLAYING', at: MUSIC },
      { label: 'QUEUE', at: `${MUSIC}?tab=queue` },
      { label: 'LISTS', at: `${MUSIC}?tab=lists` },
      { label: 'RADI-OH', at: `${MUSIC}?tab=radio` },
      { label: 'HISTORY', at: `${MUSIC}?tab=history` },
      { label: 'MINE', at: `${MUSIC}?tab=mine` },
      { label: 'FILES', at: `${MUSIC}?tab=files` },
    ],
  },
  {
    key: 'forum',
    label: 'FORUM',
    words: 'Posts and replies',
    ...both('emerald'),
    warm: true,
    also: ['thread'],
    parts: [
      { label: 'POSTS', at: '/forum' },
      { label: 'GALLERY', at: '/forum?view=gallery' },
      { label: 'STREAMS', at: '/forum?view=streams' },
      { label: 'ACTIVITY', at: '/forum?view=activity' },
    ],
  },
  {
    key: 'comms',
    // COMMS on the rest of the site; here the plain word, because a stranger looking for their messages passed COMMS by.
    label: 'MESSAGES',
    words: 'Talk with people',
    bright: dye('royal-blue', 'white'),
    dark: dye('light-blue'),
    also: ['letters', 'profile'],
    parts: [
      { label: 'CHATS', at: '/comms' },
      { label: PEOPLE, at: '/users' },
    ],
  },
  {
    key: 'alerts',
    label: 'ALERTS',
    words: 'What happened while you were away',
    bright: dye('rose', 'white'),
    dark: dye('light-red'),
    also: ['reports'],
    parts: [
      { label: 'NEW', at: '/notifications' },
      { label: 'DESK', at: '/desk' },
    ],
  },
  {
    key: 'search',
    label: 'SEARCH',
    words: 'Find anything on the site',
    ...both('white'),
    parts: [{ label: 'SEARCH', at: '/search' }],
  },
  {
    key: 'profile',
    label: 'PROFILE',
    words: 'You, and your settings',
    ...both('candy'),
    parts: [
      { label: 'MY PAGE', at: '/you' },
      { label: 'ACCOUNT', at: '/account' },
      { label: 'SETTINGS', at: '/settings' },
    ],
  },
];

export const SIDE_B: readonly DiscPlace[] = [
  { key: 'comic', label: 'COMIC', words: 'Read Debaser', ...both('daffodil'), warm: true, parts: [{ label: 'CHAPTERS', at: '/comic' }] },
  {
    key: 'lore',
    label: 'LORE',
    words: 'People and places of the story',
    ...both('brilliant-pink'),
    warm: true,
    parts: [
      { label: 'LORE', at: '/lore' },
      { label: 'CONCEPTS', at: '/concepts' },
      { label: 'NOTES', at: '/notes' },
    ],
  },
  { key: 'docs', label: 'DOCS', words: 'Write together', ...both('white'), parts: [{ label: 'DOCS', at: '/docs' }] },
  { key: 'files', label: 'FILES', words: 'Everything the site keeps', ...both('emerald'), parts: [{ label: 'FILES', at: '/files' }] },
  {
    key: 'discover',
    label: 'DISCOVER',
    words: 'Wander from word to word',
    ...both('flavine'),
    parts: [
      { label: 'MAP', at: '/discover' },
      { label: 'TIPS', at: '/recommendations' },
    ],
  },
  {
    key: 'projects',
    label: 'PROJECTS',
    words: 'What is being made',
    bright: dye('royal-blue', 'white'),
    dark: dye('light-blue'),
    parts: [
      { label: 'PROJECTS', at: '/projects' },
      { label: 'LINKS', at: '/links' },
    ],
  },
  {
    key: 'arcade',
    label: 'ARCADE',
    words: 'Play something',
    bright: dye('rose', 'white'),
    dark: dye('light-red'),
    parts: [
      { label: 'GAMES', at: '/arcade' },
      { label: 'LEAGUE', at: '/leaguebot' },
    ],
  },
  { key: 'books', label: 'BOOKS', words: 'Your shelf', ...both('candy'), also: ['read'], parts: [{ label: 'SHELF', at: '/read' }] },
];

export const SIDES = [SIDE_A, SIDE_B] as const;

export type DiscSpot = { side: 0 | 1; place: number; part: number };

const firstWord = (pathname: string) => pathname.split('/')[1] ?? '';

/**
 * Where on the record an address (without `/m/disc`) lies, or null for the whole record (`/`) and for an address nothing
 * here owns. A part is the one whose own words are all in the address; a deeper address of a place (a post, a letter, a
 * book) is on that place's record too, on the part it was opened from when that is known.
 */
export function spotOf(pathname: string, search: string, before?: DiscSpot | null): DiscSpot | null {
  if (pathname === '/' || pathname === '') return null;
  const words = new URLSearchParams(search);
  const first = firstWord(pathname);
  // A book's page lives under MEDIA's address but is a book.
  const book = pathname.startsWith('/media/book/');
  for (const side of [0, 1] as const) {
    for (const [place, each] of SIDES[side].entries()) {
      let best = -1;
      let bestWords = -1;
      each.parts.forEach((part, index) => {
        const [at, asked = ''] = part.at.split('?');
        if (book || firstWord(at) !== first) return;
        const wanted = [...new URLSearchParams(asked)];
        if (!wanted.every(([key, value]) => words.get(key) === value)) return;
        if (wanted.length > bestWords) {
          best = index;
          bestWords = wanted.length;
        }
      });
      if (best >= 0) return { side, place, part: best };
      if (each.also?.includes(first) || (book && each.key === 'books')) {
        // Somebody's page is one of the people, wherever it was opened from.
        const people = first === 'profile' ? each.parts.findIndex((part) => part.label === PEOPLE) : -1;
        if (people >= 0) return { side, place, part: people };
        const kept = before !== undefined && before !== null && before.side === side && before.place === place ? before.part : 0;
        return { side, place, part: kept };
      }
    }
  }
  return null;
}
