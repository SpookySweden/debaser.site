'use client';

import { useSyncExternalStore } from 'react';
import { tidyName } from './try-people';

/**
 * The door's two sketches, `?try=a` and `?try=b` (`?try=off` ends it). Nobody sees them without that word in the address.
 * What is typed stays in this tab and is gone when it is closed: no account is made, nothing typed is sent to us.
 */
export type Which = 'a' | 'b';
export type Picture = { src: string; /** A small one to choose by. */ small: string; /** A moving one's first picture, for a face among many. */ still?: string | null; moves: boolean; title: string; by: string };
export type Song = { title: string; credit: string; cover: string | null; /** Half a minute of it. */ hear: string | null };
export type Me = { name: string; dye: string; picture: Picture | null; words: string; song: Song | null; /** Has a way back from another device. */ kept: boolean };

/** The walk in: a step a screen, in this order. What each holds is kept as one goes, so that loading again loses nothing. */
export const STEPS = ['name', 'face', 'song', 'key'] as const;
export type Step = (typeof STEPS)[number];
export type Draft = { step: Step; name: string; picture: Picture | null; song: Song | null };
export type Sketch = { which: Which | null; me: Me | null; draft: Draft };

const KEY = 'debaser.door.try.v2';
const EMPTY: Draft = { step: 'name', name: '', picture: null, song: null };
const NONE: Sketch = { which: null, me: null, draft: EMPTY };
/** These have sketches of their own behind the same word, on the record, in the older phone layout and on a desktop. */
const NOT_OURS = /^(?:\/m(?:\/disc)?\/(?:forum|media|room|stream)|\/(?:media|room|stream))(?:\/|$)/;

let now: Sketch | null = null;
const listeners = new Set<() => void>();

function keep(next: Sketch) {
  now = next;
  try {
    if (next.which === null) window.sessionStorage.removeItem(KEY);
    else window.sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // (A large picture of one's own may not fit: it is then kept until the page is loaded again.)
  }
  listeners.forEach((tell) => tell());
}

function read(): Sketch {
  if (now !== null) return now;
  let found = NONE;
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as Sketch | null;
    if (kept?.which === 'a' || kept?.which === 'b') found = kept;
    const words = new URLSearchParams(window.location.search);
    const asked = NOT_OURS.test(window.location.pathname) || words.has('watch') ? null : words.get('try');
    if (asked === 'off') found = NONE;
    else if ((asked === 'a' || asked === 'b') && asked !== found.which) found = { ...found, which: asked };
    if (found.which === null) window.sessionStorage.removeItem(KEY);
    else window.sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch {
    // No storage: the address alone says it.
  }
  now = found;
  return now;
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

/**
 * Somebody without a name does what needs one: the walk comes up over the page they are on, and they are back on it afterwards, with
 * nothing of theirs lost. `what` is the word for what they were doing ("ANSWER"), or '' when they only asked to come in.
 */
type Asking = { what: string; done: (came: boolean) => void };
export type Door = { /** What is waited for; null: nobody asked. */ what: string | null; /** What they can go on with, once they are in. */ then: string | null };
const SHUT: Door = { what: null, then: null };
let door: Door = SHUT;
let asking: Asking | null = null;
const setDoor = (next: Door) => {
  door = next;
  listeners.forEach((tell) => tell());
};
export function answerWho(came: boolean) {
  const was = asking;
  asking = null;
  if (was === null) return;
  setDoor({ what: null, then: came && was.what !== '' ? was.what : null });
  was.done(came);
}
export function askWho(what: string): Promise<boolean> {
  answerWho(false);
  return new Promise((done) => {
    asking = { what, done };
    if (read().me === null) setDoor({ what, then: null });
    else answerWho(true);
  });
}
export const forgetThen = () => setDoor({ ...door, then: null });
export const useDoor = (): Door => useSyncExternalStore(subscribe, () => door, () => SHUT);
/** Whether this tab shows one of the sketches. */
export const sketchOn = (): boolean => typeof window !== 'undefined' && read().which !== null;

export const useSketch = (): Sketch => useSyncExternalStore(subscribe, read, () => NONE);

/** The colours one can have, each readable under black letters. */
export const DYES = ['daffodil', 'brilliant-pink', 'emerald', 'tangerine', 'light-blue', 'candy', 'flavine', 'light-red', 'mint', 'cyan', 'peach', 'white'] as const;
/** The colour a name comes with, always the same for the same name; it is changed on one's own page. */
export const dyeFor = (name: string): string => (name === '' ? DYES[0] : DYES[[...name].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 997, 7) % (DYES.length - 1)]);

export const walk = (patch: Partial<Draft>) => {
  const before = read();
  keep({ ...before, draft: { ...before.draft, ...patch } });
};
/** A name somebody already goes by here (a guest's in a room) lies ready on the label; one they have begun to write is never touched. */
export const offerName = (name: string) => {
  const { me, draft } = read();
  if (me === null && draft.name === '' && draft.step === 'name') walk({ name });
};
/** In: what was gathered on the walk, or somebody who was here before. */
export function comeIn(who?: Partial<Me> & { name: string }) {
  const before = read();
  const { picture, song } = before.draft;
  const name = tidyName(before.draft.name).toUpperCase();
  const me: Me = who === undefined ? { name, dye: dyeFor(name), picture, words: '', song, kept: true } : { dye: dyeFor(who.name), picture: null, words: '', song: null, kept: true, ...who };
  keep({ ...before, me, draft: EMPTY });
  answerWho(true);
}
export const startAgain = () => keep({ ...read(), me: null, draft: EMPTY });
export function change(patch: Partial<Me>) {
  const before = read();
  if (before.me !== null) keep({ ...before, me: { ...before.me, ...patch } });
}
