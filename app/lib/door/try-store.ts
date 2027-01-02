'use client';

import { useSyncExternalStore } from 'react';
import type { Part } from './bring';
import { tidyName } from './try-people';

/**
 * The door as a sketch, `?try=a` (`?try=b`, a second one once, leads to the same; `?try=off` ends it). Nobody sees it without that word in the address.
 * What is typed stays in this tab and is gone when it is closed: no account is made, nothing typed is sent to us.
 *
 * `real` is the same door with accounts behind it: `?try=real`, or for everybody once the site is built with NEXT_PUBLIC_DOOR=1. Who one
 * is then comes from the account alone (`app/components/door/RealDoor.tsx`), and what is changed is kept on the profile.
 */
export type Which = 'a' | 'real';
/** The door is the way in for everybody. Off until its owner says so. */
const FOR_ALL = process.env.NEXT_PUBLIC_DOOR === '1';
export type Picture = { src: string; /** A small one to choose by. */ small: string; /** A moving one's first picture, for a face among many. */ still?: string | null; moves: boolean; title: string; by: string };
export type Song = { title: string; credit: string; cover: string | null; /** Half a minute of it. */ hear: string | null; /** Its own page at Apple, where it came from there. */ page?: string };
export type Me = { name: string; dye: string; picture: Picture | null; words: string; song: Song | null; /** Has a way back from another device. */ kept: boolean };

/** The walk in: a step a screen, in this order. What each holds is kept as one goes, so that loading again loses nothing. */
export const STEPS = ['name', 'face', 'song', 'key'] as const;
export type Step = (typeof STEPS)[number];
/** Gone for the key, perhaps to another site: where they were, what they were about to do, and since when. */
export type Joining = { from: string; what: string; /** They came to be who they were before, not to make a new one. */ back: boolean; at: number; /** Whose account it became. */ who?: string; /** Not all of it is on the account: what still is to come, or null while their page does not answer. */ left?: readonly Part[] | null };
export const JOINING_MS = 15 * 60 * 1000;
export const LOADED_AT = Date.now();
export type Draft = { step: Step; name: string; picture: Picture | null; song: Song | null; joining?: Joining | null; /** The picture was too large for this tab to keep: it is gone once the page is loaded again. */ dropped?: boolean };
export type Sketch = { which: Which | null; me: Me | null; draft: Draft; /** Real only: whether it is known yet who this is. */ known?: boolean; /** Real only: the key has worked and all is kept; the door may go. */ arrived?: boolean; /** Real only: what of the walk is not on the account, in words. */ stuck?: string | null; /** They went in all the same: it waits on their own page. */ later?: boolean; /** How often they asked for it again. */ tries?: number; /** Real only: what was written last on the site, and by whom. */ written?: readonly { who: string; words: string }[] };

const KEY = 'debaser.door.try.v2';
const EMPTY: Draft = { step: 'name', name: '', picture: null, song: null };
const NONE: Sketch = FOR_ALL ? { which: 'real', me: null, draft: EMPTY, known: false } : { which: null, me: null, draft: EMPTY };
/** These have sketches of their own behind the same word, on the record, in the older phone layout and on a desktop. */
const NOT_OURS = /^(?:\/m(?:\/disc)?\/(?:forum|media|room|stream)|\/(?:media|room|stream))(?:\/|$)/;

let now: Sketch | null = null;
const listeners = new Set<() => void>();

/** (Who somebody really is is never kept here: the account says it, each time.) */
const stored = (next: Sketch): Sketch => (next.which === 'real' ? { which: 'real', me: null, draft: next.draft } : next);

function keep(next: Sketch) {
  now = next;
  try {
    if (next.which === null) window.sessionStorage.removeItem(KEY);
    else window.sessionStorage.setItem(KEY, JSON.stringify(stored(next)));
  } catch {
    // (A large picture of one's own may not fit: it is then kept until the page is loaded again, and everything else for longer.)
    try {
      const light = stored(next);
      const { me, draft } = light;
      window.sessionStorage.setItem(KEY, JSON.stringify({ ...light, me: me === null ? null : { ...me, picture: null }, draft: { ...draft, picture: null, dropped: draft.picture !== null || draft.dropped === true } }));
    } catch {
      // No storage at all.
    }
  }
  listeners.forEach((tell) => tell());
}

function read(): Sketch {
  if (now !== null) return now;
  let found = NONE;
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as Sketch | null;
    if (kept !== null && kept.which !== null) found = { ...kept, which: kept.which === 'real' || FOR_ALL ? 'real' : 'a', me: kept.which === 'real' || FOR_ALL ? null : kept.me, known: false, arrived: false };
    // (What was still to come on the account is tried again by itself, without the door.)
    if (found.draft.joining?.left !== undefined) found = { ...found, later: true };
    else if (found.draft.dropped && (found.draft.joining ?? null) === null) found = { ...found, draft: { ...found.draft, step: 'face' } };
    const words = new URLSearchParams(window.location.search);
    const asked = NOT_OURS.test(window.location.pathname) || words.has('watch') ? null : words.get('try');
    if (asked === 'off') found = NONE;
    // (A song picked in the sketch may be one that is only to be heard there.)
    else if (asked === 'real') found = { ...found, which: 'real', me: null, draft: found.which === 'real' ? found.draft : { ...found.draft, song: null, step: found.draft.step === 'key' ? 'song' : found.draft.step } };
    else if (!FOR_ALL && (asked === 'a' || asked === 'b')) found = { ...found, which: 'a' };
    if (found.which === null) window.sessionStorage.removeItem(KEY);
    else window.sessionStorage.setItem(KEY, JSON.stringify(stored(found)));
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
/** Whether this tab shows the sketch. */
export const sketchOn = (): boolean => typeof window !== 'undefined' && read().which !== null;

/** Whether there are accounts behind it. */
export const realDoor = (): boolean => sketchOn() && read().which === 'real';

export const useSketch = (): Sketch => useSyncExternalStore(subscribe, read, () => NONE);

/** The colours one can have, each readable under black letters. */
export const DYES = ['daffodil', 'brilliant-pink', 'emerald', 'tangerine', 'light-blue', 'candy', 'flavine', 'light-red', 'mint', 'cyan', 'peach', 'white'] as const;
/** The colour a name comes with, always the same for the same name; it is changed on one's own page. */
export const dyeFor = (name: string): string => (name === '' ? DYES[0] : DYES[[...name].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 997, 7) % (DYES.length - 1)]);

export const walk = (patch: Partial<Draft>) => {
  // (Going for the key anew, or nothing left to bring: what was put off before is over.)
  const fresh = 'joining' in patch && patch.joining?.left === undefined ? { stuck: null, later: false } : {};
  const before = read();
  keep({ ...before, ...fresh, draft: { ...before.draft, ...patch, ...(patch.picture ? { dropped: false } : {}) } });
};
/** A name somebody already goes by here (a guest's in a room) lies ready on the label; one they have begun to write is never touched. */
export const offerName = (name: string) => {
  const { me, draft } = read();
  if (me === null && draft.name === '' && draft.step === 'name') walk({ name });
};
/** Real only: who the account says this is (null: nobody), and how a change is kept. Somebody who was waited for goes on with what they were at. */
let keeper: ((patch: Partial<Me>) => Promise<string | null>) | null = null;
export function setReal(me: Me | null, known: boolean, keepIt: typeof keeper) {
  keeper = keepIt;
  const before = read();
  if (before.which !== 'real') return;
  if (before.me === me && before.known === known) return;
  now = { ...before, me, known };
  listeners.forEach((tell) => tell());
  if (me !== null && (before.draft.joining ?? null) === null) answerWho(true);
}
export const setWritten = (written: Sketch['written']) => {
  now = { ...read(), written };
  listeners.forEach((tell) => tell());
};
/** The key has worked. `lost`: what could not be put on the account, in words. */
export function arrive(lost: string | null) {
  said = lost;
  const before = read();
  keep({ ...before, arrived: true, stuck: null });
  // (They are in already: no door has to go.)
  if (before.later) settle();
}
/** Some of it did not come along: said at the door, or on their own page once they have gone in. */
export const stick = (words: string) => keep({ ...read(), stuck: words });
export const tryAgain = () => {
  const before = read();
  keep({ ...before, stuck: null, tries: (before.tries ?? 0) + 1 });
};
/** They go in without it; it is kept, and tried again when the page is loaded, or when they say so on their own page. */
export function goInWithout() {
  keep({ ...read(), later: true });
  answerWho(true);
}
let said: string | null = null;
/** The walk is over: it is forgotten, and whoever waits goes on. Answers where they came from. */
export function settle(): { joining: Joining | null; lost: string | null } {
  const before = read();
  const joining = before.draft.joining ?? null;
  keep({ ...before, draft: EMPTY, arrived: false, stuck: null, later: false });
  answerWho(true);
  // (Loaded again on the way, nobody waits any more: it is said all the same.)
  if (said !== null || (joining !== null && joining.what !== '' && door.then === null)) setDoor({ what: null, then: joining?.what || 'HELLO' });
  return { joining, lost: said };
}
/** What could not be put on the account, for the word under the page. */
export const lostWords = () => said;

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
/** Answers what went wrong, in words, or null when it is kept. */
export async function change(patch: Partial<Me>): Promise<string | null> {
  const before = read();
  if (before.me === null) return 'Nobody is signed in.';
  if (before.which === 'real') return keeper === null ? 'That was not kept. Try again.' : keeper(patch);
  keep({ ...before, me: { ...before.me, ...patch } });
  return null;
}
