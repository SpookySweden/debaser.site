'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * What the two forum sketches show (`/m/disc/forum?try=a` and `b`; docs/disc.md's FORUM, being designed). Made-up people and
 * words only, one of every kind of post the board holds. What one writes here stays in this browser: nothing is sent.
 */
export type Picture = { src: string; alt: string; at?: string };
export type Say = { id: string; by: string; ago: string; words: string; fresh?: boolean; to?: string; picture?: Picture };
export type Talk = { id: string; title: string; by: string; ago: string; words: string; fresh?: boolean; pictures?: Picture[]; song?: boolean; says: Say[] };

const SHEET = '/assets/concepts/concept-sheet-01.png';
const drawing = (alt: string, at?: string): Picture => ({ src: SHEET, alt, at });

const ROUTE = ['I walked it on Sunday. Two hours, and my feet knew it.', 'Is the bridge open again?', 'Yes, since spring.', 'Then I come too.', 'Bring water, there is nothing on the way.', 'Which end do we start from?', 'The harbour. The wind is behind you then.', 'Saturday?'];
const WALKERS = ['BIRKE', 'ODA', 'TESS', 'JUNO', 'MARLOW'];

export const HERE_NOW = ['TESS', 'BIRKE'];

export const TALKS: readonly Talk[] = [
  {
    id: 'lights',
    title: 'The tram lights were on last night',
    by: 'TESS',
    ago: '2 hours ago',
    fresh: true,
    words: 'No tram has gone down that street for eleven years. At ten past two the signal at the corner went green, stayed green for as long as a tram takes, and went red again. I stood there in my slippers.\n\nHas anybody else seen it?',
    says: [
      { id: 'l1', by: 'BIRKE', ago: '1 hour ago', fresh: true, words: 'Yes. Twice. I thought it was me.' },
      { id: 'l2', by: 'ODA', ago: '40 minutes ago', fresh: true, to: 'BIRKE', words: 'Same time both nights?' },
      { id: 'l3', by: 'BIRKE', ago: '20 minutes ago', fresh: true, to: 'ODA', words: 'Ten past two. I wrote it on my hand.' },
    ],
  },
  { id: 'figure', title: 'Figure study, first colours', by: 'JUNO', ago: 'yesterday', fresh: true, words: 'The coat is still wrong.', pictures: [drawing('A figure study in colour')], says: [] },
  {
    id: 'walk',
    title: 'The long way round the harbour',
    by: 'MARLOW',
    ago: '3 days ago',
    words: 'Who has walked the whole of it?',
    says: Array.from({ length: 40 }, (_, i) => ({ id: `w${i}`, by: WALKERS[i % 5], ago: i > 37 ? '5 hours ago' : `${3 - Math.floor(i / 14)} days ago`, fresh: i > 37, words: ROUTE[i % 8] })),
  },
  { id: 'song', title: 'This one, with the windows open', by: 'ODA', ago: '4 days ago', words: 'Wait for the second half.', song: true, says: [{ id: 's1', by: 'TESS', ago: '4 days ago', words: 'Played it three times. The bass comes in like somebody opening a door downstairs.' }] },
  {
    id: 'three',
    title: 'Three tries at the same coat',
    by: 'JUNO',
    ago: 'last week',
    words: 'Left is too stiff. Right is too soft. Say which.',
    pictures: [drawing('The first try', 'inset(2% 42% 42% 2%)'), drawing('The second try', 'inset(30% 30% 20% 20%)'), drawing('The third try', 'inset(44% 2% 2% 42%)')],
    says: [{ id: 't1', by: 'MARLOW', ago: 'last week', words: 'The middle one. It looks as if it had been rained on.' }, { id: 't2', by: 'JUNO', ago: 'last week', to: 'MARLOW', words: 'Then the middle one it is.' }],
  },
  { id: 'one', title: 'Film on Friday?', by: 'BIRKE', ago: 'last week', words: '', says: [] },
  {
    id: 'word',
    title: 'Words that are longer than the thing they name',
    by: 'ODA',
    ago: '2 weeks ago',
    words: 'Donaudampfschifffahrtsgesellschaftskapitän is the man who steers a boat. Keep going.',
    says: [{ id: 'd1', by: 'BIRKE', ago: '2 weeks ago', words: 'Fussbodenschleifmaschinenverleih: a shop that lends you a thing for the floor.' }],
  },
];

type Kept = { drafts: Record<string, string>; said: Record<string, Say[]>; talks: Talk[] };
const KEY = 'debaser.forum-try.v1';
const NOTHING: Kept = { drafts: {}, said: {}, talks: [] };
let kept: Kept | null = null;
const hearers = new Set<() => void>();

function read(): Kept {
  if (kept !== null) return kept;
  try {
    kept = { ...NOTHING, ...(JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<Kept>) };
  } catch {
    kept = NOTHING;
  }
  return kept;
}

function write(next: Kept) {
  kept = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // A picture too large to keep: it stays for this visit.
  }
  for (const hear of hearers) hear();
}

const subscribe = (hear: () => void) => {
  hearers.add(hear);
  return () => void hearers.delete(hear);
};
const atFirst = () => NOTHING;

export function useTalks() {
  const now = useSyncExternalStore(subscribe, read, atFirst);
  const talks = [...now.talks, ...TALKS].map((talk) => ({ ...talk, says: [...talk.says, ...(now.said[talk.id] ?? [])] }));
  const setDraft = useCallback((id: string, words: string) => write({ ...read(), drafts: { ...read().drafts, [id]: words } }), []);
  const say = useCallback((id: string, one: Omit<Say, 'id' | 'by' | 'ago'>) => {
    const old = read();
    const all = old.said[id] ?? [];
    write({ ...old, drafts: { ...old.drafts, [id]: '' }, said: { ...old.said, [id]: [...all, { ...one, id: `${id}-you-${all.length}`, by: 'YOU', ago: 'now' }] } });
  }, []);
  const start = useCallback((words: string, picture: Picture | undefined) => {
    const old = read();
    const [title, ...rest] = words.trim().split('\n');
    const talk: Talk = { id: `yours-${old.talks.length}`, title: title || 'A picture', by: 'YOU', ago: 'now', words: rest.join('\n').trim(), pictures: picture && [picture], says: [] };
    write({ ...old, drafts: { ...old.drafts, new: '' }, talks: [talk, ...old.talks] });
    return talk.id;
  }, []);
  return { talks, drafts: now.drafts, setDraft, say, start };
}

/** Somebody has said something one has not seen. */
export const isFresh = (talk: Talk) => talk.fresh === true || talk.says.some((each) => each.fresh);

/** What happened last, in one line: `BIRKE answered ODA`. */
export function lastOf(talk: Talk): string {
  const last = talk.says.at(-1);
  return last === undefined ? `${talk.by}, ${talk.ago}` : `${last.by} answered${last.to === undefined ? '' : ` ${last.to}`}, ${last.ago}`;
}
