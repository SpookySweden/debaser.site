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
/** These two have sketches of their own behind the same word. */
const NOT_OURS = /^\/m\/disc\/(forum|media)(\/|$)/;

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
    const asked = NOT_OURS.test(window.location.pathname) ? null : new URLSearchParams(window.location.search).get('try');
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

export const useSketch = (): Sketch => useSyncExternalStore(subscribe, read, () => NONE);

/** The colours one can have, each readable under black letters. */
export const DYES = ['daffodil', 'brilliant-pink', 'emerald', 'tangerine', 'light-blue', 'candy', 'flavine', 'light-red', 'mint', 'cyan', 'peach', 'white'] as const;
/** The colour a name comes with, always the same for the same name; it is changed on one's own page. */
export const dyeFor = (name: string): string => (name === '' ? DYES[0] : DYES[[...name].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) % 997, 7) % (DYES.length - 1)]);

export const walk = (patch: Partial<Draft>) => {
  const before = read();
  keep({ ...before, draft: { ...before.draft, ...patch } });
};
/** In: what was gathered on the walk, or somebody who was here before. */
export function comeIn(who?: Partial<Me> & { name: string }) {
  const before = read();
  const { picture, song } = before.draft;
  const name = tidyName(before.draft.name).toUpperCase();
  const me: Me = who === undefined ? { name, dye: dyeFor(name), picture, words: '', song, kept: true } : { dye: dyeFor(who.name), picture: null, words: '', song: null, kept: true, ...who };
  keep({ ...before, me, draft: EMPTY });
}
export const startAgain = () => keep({ ...read(), me: null, draft: EMPTY });
export function change(patch: Partial<Me>) {
  const before = read();
  if (before.me !== null) keep({ ...before, me: { ...before.me, ...patch } });
}
