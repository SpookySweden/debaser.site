/**
 * Made-up evenings for the two sketches of a room (`?with=`): made-up people and words round films that are really there (the
 * Blender Foundation's open films). Nothing of it is anybody's, and nothing is sent.
 */
export type Film = { id: string; name: string; facts: string; /** Its YouTube name; none for a song, which the sketch only shows. */ tube?: string };
export type Line = { id: string; who: string; words: string; when: string };
export type Past = { film: Film; at: string; said: readonly Line[] };
export type Evening = {
  /** Whose room it is; null for one's own. */
  host: string | null;
  /** What one is called here; null for somebody without a name. */
  me: string | null;
  others: readonly string[];
  on: { film: Film; by: string } | null;
  said: readonly Line[];
  /** What the others will say while one sits there. */
  coming: readonly Line[];
  next: readonly Film[];
  before: readonly Past[];
  began: string;
};

const SINTEL: Film = { id: 'sintel', name: 'Sintel', facts: 'A short film, 15 minutes', tube: 'eRsGyueVLvQ' };
const TEARS: Film = { id: 'tears', name: 'Tears of Steel', facts: 'A short film, 12 minutes', tube: 'R6MlUcmOul8' };
const SPRING: Film = { id: 'spring', name: 'Spring', facts: 'A short film, 8 minutes', tube: 'WhWc3b3KhnY' };
const COSMOS: Film = { id: 'cosmos', name: 'Cosmos Laundromat', facts: 'A short film, 12 minutes', tube: 'Y-rmzh0PI3c' };
const ELEPHANTS: Film = { id: 'elephants', name: 'Elephants Dream', facts: 'A short film, 11 minutes', tube: 'TLkA0RELQ1g' };
const BUNNY: Film = { id: 'bunny', name: 'Big Buck Bunny', facts: 'A short film, 10 minutes', tube: 'aqz-KE-bpKQ' };
const SONG: Film = { id: 'song', name: 'The harbour at night', facts: 'A song by THE ROWERS, 4 minutes' };
const SONG_2: Film = { id: 'song-2', name: 'Two rooms, one window', facts: 'A song by THE ROWERS, 3 minutes' };

const line = (id: string, who: string, words: string, when: string): Line => ({ id, who, words, when });
const SIX = ['BIRKE', 'ODA', 'JUNO', 'MARLOW', 'TESS'];
const CHAT = ['The dragon!', 'Wait, is that the same one?', 'I have seen this four times and it gets me each time.', 'No.', 'Yes!', 'Who did the music?', 'Turn it up', 'My tram was late, what did I miss?', 'She found him when he was small. Now she looks for him.', 'Oh no', 'I am not crying, you are', 'Next one is mine', 'Look at the snow there', 'Ha'];
const chat = (from: number, count: number, when: (i: number) => string) => Array.from({ length: count }, (_, i) => line(`c${from + i}`, SIX[(from + i * 2) % 5], CHAT[(from + i) % CHAT.length], when(i)));

const EARLIER: readonly Past[] = [
  { film: SPRING, at: '20:31', said: [line('p1', 'TESS', 'That was short and good.', '20:39'), line('p2', 'YOU', 'The dog is the best of it.', '20:40')] },
  { film: ELEPHANTS, at: '20:12', said: [] },
];
const TWO: Evening = {
  host: null,
  me: 'DRIVE C',
  others: ['TESS'],
  on: { film: SINTEL, by: 'TESS' },
  said: [line('s1', 'TESS', 'This is the one with the dragon.', '9 min ago'), line('s2', 'YOU', 'Is it sad?', '8 min ago'), line('s3', 'TESS', 'Just watch.', '8 min ago')],
  coming: [line('n1', 'TESS', 'Here it comes.', 'now')],
  next: [TEARS, COSMOS, BUNNY],
  before: EARLIER,
  began: '20:12',
};

export const EVENINGS = {
  two: TWO,
  alone: { ...TWO, others: [], said: [], coming: [], on: { film: SINTEL, by: 'YOU' }, before: [{ ...EARLIER[1] }] },
  six: { ...TWO, others: SIX, said: chat(0, 40, (i) => `${41 - i} min ago`), coming: chat(40, 30, () => 'now') },
  nothing: { ...TWO, others: [], on: null, said: [], coming: [], next: [COSMOS, SPRING, BUNNY], before: [] },
  song: { ...TWO, on: { film: SONG, by: 'YOU' }, next: [SONG_2], said: TWO.said.slice(2), coming: [], before: [] },
  guest: { ...TWO, host: 'TESS', me: null, others: ['TESS', 'ODA'], said: [line('g1', 'TESS', 'Somebody is at the door.', '2 min ago'), line('g2', 'ODA', 'Come in, it has only just begun.', '1 min ago')] },
  friend: { ...TWO, host: 'TESS' },
} satisfies Record<string, Evening>;

export const eveningOf = (name: string | null): Evening => EVENINGS[name as keyof typeof EVENINGS] ?? TWO;
