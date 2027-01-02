'use client';

import { useSyncExternalStore } from 'react';

/** One song at a time, heard for a little while: looking one up, or on somebody's page. */
let sound: HTMLAudioElement | null = null;
let on: string | null = null;
const listeners = new Set<() => void>();
const tell = (next: string | null) => {
  on = next;
  listeners.forEach((each) => each());
};

export function hear(src: string) {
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
  sound?.pause();
  if (on !== null) tell(null);
}

const subscribe = (each: () => void) => {
  listeners.add(each);
  return () => listeners.delete(each);
};
export const useHeard = (): string | null => useSyncExternalStore(subscribe, () => on, () => null);
