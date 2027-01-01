'use client';

import { useEffect, useState } from 'react';
import { NAME_MAX, personCalled, PEOPLE, tidyName } from '../../lib/door/try-people';

/** What both doors do with a name while it is typed. */
export function useName() {
  const [typed, setTyped] = useState('');
  const name = tidyName(typed).toUpperCase();
  const taken = name === '' ? null : personCalled(name);
  const long = [...name].length >= 2;
  return { typed, type: (words: string) => setTyped(words.slice(0, NAME_MAX)), name, taken, ready: long && taken === null };
}

/** One line at a time of what is going on inside, so that a stranger sees there is somebody in. */
export function useLately(every = 4200): { who: string; words: string } {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setAt((before) => (before + 1) % PEOPLE.length), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return { who: PEOPLE[at].name, words: PEOPLE[at].lately };
}

/** How high the part of the screen over the keyboard is (Safari lays its keyboard over the page and says so only here). */
export function useSeenHeight(): number | null {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    const look = () => setHeight(Math.round(view?.height ?? window.innerHeight));
    look();
    view?.addEventListener('resize', look);
    window.addEventListener('resize', look);
    return () => {
      view?.removeEventListener('resize', look);
      window.removeEventListener('resize', look);
    };
  }, []);
  return height;
}

export const stillAsked = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
