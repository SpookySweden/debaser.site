import type { Picture, Song } from './try-store';

/** Made-up people for the door's sketches (`try-store.ts`). None of them is anybody. */
export type Said = { who: string; words: string };
export type Person = {
  id: string;
  name: string;
  dye: string;
  picture: Picture | null;
  words: string;
  song: Song | null;
  /** What they were last seen doing, for the door. */
  lately: string;
  about: string;
  posts: readonly { title: string; replies: number }[];
  said: readonly Said[];
  /** Somebody who is really here, shown in the sketch's clothes: nothing can be said to them from a sketch. */
  real?: boolean;
};

/** Made-up songs: on the made-up people, and offered while no search answers, so that nobody is stuck on a step. */
export const SONGS: readonly Song[] = [
  { title: 'Trams at Four in the Morning', credit: 'The Night Staff', cover: null, hear: null },
  { title: 'Salt on the Window', credit: 'Ferry Weather', cover: null, hear: null },
  { title: 'Eleven Lamps', credit: 'Odd Harbour', cover: null, hear: null },
  { title: 'Slow Lift', credit: 'Basement Choir', cover: null, hear: null },
];

export const PEOPLE: readonly Person[] = [
  {
    id: 'sol',
    name: 'SOL',
    dye: 'tangerine',
    picture: null,
    words: 'up too late, as usual',
    song: SONGS[0],
    lately: 'asks: has anybody read chapter three backwards?',
    about: 'I draw maps of places that are not there. Ask me about the tram lines.',
    posts: [
      { title: 'Has anybody read chapter three backwards?', replies: 7 },
      { title: 'A map of the harbour, second try', replies: 3 },
    ],
    said: [
      { who: 'NOVA', words: 'The map with the two harbours is still my favourite.' },
      { who: 'PIM', words: 'Come to the room on Friday!' },
    ],
  },
  {
    id: 'nova',
    name: 'NOVA',
    dye: 'light-blue',
    picture: { src: '/assets/concepts/concept-sheet-01.png', small: '/assets/concepts/concept-sheet-01.png', moves: false, title: '', by: '' },
    words: 'watching old films in my room',
    song: SONGS[1],
    lately: 'is watching a film. Three people are there.',
    about: 'Films, mostly. My room is open when the light is on.',
    posts: [{ title: 'Friday: something with a lighthouse in it', replies: 5 }],
    said: [{ who: 'SOL', words: 'Best seat in the house is the floor.' }],
  },
  {
    id: 'pim',
    name: 'PIM',
    dye: 'brilliant-pink',
    picture: null,
    words: 'new here too',
    song: null,
    lately: 'put on a song: Eleven Lamps',
    about: '',
    posts: [{ title: 'Hello from a very small town', replies: 9 }],
    said: [{ who: 'SOL', words: 'Hello PIM!' }],
  },
  {
    id: 'oda-marie',
    name: 'ODA MARIE',
    dye: 'emerald',
    picture: null,
    words: 'reading it all again from the start',
    song: SONGS[3],
    lately: 'found something on page nine.',
    about: 'I read slowly and write long answers. Sorry in advance.',
    posts: [
      { title: 'The keeper knew. Look at page nine.', replies: 12 },
      { title: 'What is the smallest thing you noticed?', replies: 4 },
    ],
    said: [],
  },
];

/** Two names are one when they differ only in capitals, spaces and signs. */
export const nameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const personCalled = (name: string) => PEOPLE.find((each) => nameKey(each.name) === nameKey(name)) ?? null;
export const personOf = (id: string) => PEOPLE.find((each) => each.id === id) ?? null;

export const NAME_MAX = 24;
export const tidyName = (name: string) => name.replace(/\s+/g, ' ').trim();
