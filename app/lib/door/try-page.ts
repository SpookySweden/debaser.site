'use client';

import { useSyncExternalStore } from 'react';
import type { ProfileLayout } from '../profile/layout';
import type { StoredProfileLook } from '../profile/look';

/**
 * What one's own page holds in the sketch (`?try=a`), beside what the walk asked (`try-store.ts`): its blocks, its look, a line about
 * oneself and the pictures in its frames. It stays in this tab, as everything does there. With accounts all of it is the profile's.
 */
export type TryPage = { layout: ProfileLayout | null; look: StoredProfileLook | null; bio: string; songAutoplay: boolean; pictures: readonly { id: string; src: string; title: string }[] };

const KEY = 'debaser.door.try.page.v1';
/** A new page begins with little: a line about oneself and a box. */
const FIRST: ProfileLayout = [
  { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
  { id: 'picture', kind: 'picture', x: 0, y: 4, w: 4, h: 8 },
  { id: 'song', kind: 'song', x: 4, y: 4, w: 5, h: 8 },
  { id: 'bio', kind: 'bio', x: 0, y: 13, w: 6, h: 6 },
  { id: 'textbox-1', kind: 'textbox', x: 7, y: 14, w: 5, h: 5, text: { title: '', words: '' } },
];
const EMPTY: TryPage = { layout: FIRST, look: null, bio: '', songAutoplay: false, pictures: [] };

let now: TryPage | null = null;
const listeners = new Set<() => void>();

function read(): TryPage {
  if (now !== null) return now;
  now = EMPTY;
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null') as Partial<TryPage> | null;
    if (kept !== null) now = { ...EMPTY, ...kept };
  } catch {
    // No storage: it begins anew.
  }
  return now;
}

export function keepTryPage(patch: Partial<TryPage>) {
  now = { ...read(), ...patch };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    // (A large picture may not fit: it is kept until the page is loaded again.)
  }
  listeners.forEach((tell) => tell());
}

export function forgetTryPage() {
  now = EMPTY;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};
export const useTryPage = (): TryPage => useSyncExternalStore(subscribe, read, () => EMPTY);

/** The pages of the made-up people, so that somebody new sees what a page can be. */
const head = FIRST.slice(0, 3);
export const MADE_UP: Record<string, Partial<TryPage>> = {
  sol: {
    look: { v: 1, theme: 'marmalade-nectarine', constitution: 'bevel', backdrop: 'mystify' },
    layout: [
      ...head,
      { id: 'bio', kind: 'bio', x: 0, y: 13, w: 6, h: 5 },
      { id: 'textbox-1', kind: 'textbox', x: 8, y: 14, w: 4, h: 6, text: { title: 'OPEN FOR', words: 'Maps on request. Bring a place that does not exist and one thing that can be seen from its harbour.' } },
      { id: 'board', kind: 'board', x: 0, y: 20, w: 6, h: 7 },
    ],
  },
  nova: {
    layout: [
      ...head,
      { id: 'frame', kind: 'frame', x: 0, y: 13, w: 7, h: 11, pictureId: 'sheet' },
      { id: 'bio', kind: 'bio', x: 8, y: 13, w: 4, h: 5 },
      { id: 'textbox-1', kind: 'textbox', x: 8, y: 20, w: 4, h: 5, text: { title: 'TONIGHT', words: 'Something with a lighthouse in it. Nine o’clock, lights off.' } },
      { id: 'board', kind: 'board', x: 0, y: 26, w: 6, h: 5 },
    ],
    pictures: [{ id: 'sheet', src: '/assets/concepts/concept-sheet-01.png', title: '' }],
  },
};
