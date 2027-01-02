'use client';

import { useSyncExternalStore } from 'react';

/** One song at a time, heard for a little while: looking one up, or on somebody's page. */
let sound: HTMLAudioElement | null = null;
let on: string | null = null;
/**
 * The song of the page one is on, when the site's own player has it (it began by itself, `blocks/`): PLAY and PAUSE beside the song
 * are that player's then, so that it is never heard twice.
 */
export type Lent = { src: string; playing: boolean; toggle: () => void };
let lent: Lent | null = null;
const listeners = new Set<() => void>();
const tell = (next: string | null) => {
  on = next;
  listeners.forEach((each) => each());
};

export function lend(next: Lent | null) {
  const was = heard();
  lent = next;
  if (heard() !== was) tell(on);
}
const heard = (): string | null => on ?? (lent?.playing === true ? lent.src : null);

export function hear(src: string) {
  if (lent !== null && lent.src === src) {
    if (!lent.playing) lent.toggle();
    return;
  }
  if (lent?.playing === true) lent.toggle();
  if (sound === null) {
    sound = new Audio();
    sound.volume = 0.7;
    sound.addEventListener('ended', () => tell(null));
  }
  if (on === src) return;
  sound.src = src;
  tell(src);
  // (A browser may refuse a sound nobody asked for: then it is simply quiet.)
  sound.play().catch(() => tell(null));
}

export function hush() {
  if (lent?.playing === true) lent.toggle();
  sound?.pause();
  if (on !== null) tell(null);
}

const subscribe = (each: () => void) => {
  listeners.add(each);
  return () => listeners.delete(each);
};
export const useHeard = (): string | null => useSyncExternalStore(subscribe, heard, () => null);
