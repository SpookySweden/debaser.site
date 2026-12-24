'use client';

/**
 * Results while you type (SPEC-search-everything.md: "Search as you type"). The site's own things follow every letter. The
 * outside platforms are asked once the words have stood still, from three letters, or at once on Enter. Web sites and films
 * wait for Enter, so half a word never goes to a search engine; so does anything that holds an address.
 */
import { useEffect, useState } from 'react';
import { holdsAddress } from '../web/link-shape';

export const REST_MS = 900;
export const TYPED_FROM = 3;

/** Whether these words may be asked of the outside platforms before Enter. */
export const mayAskTyped = (words: string): boolean => words.length >= TYPED_FROM && !holdsAddress(words);

/** The words the outside platforms were last asked for; `ask` asks at once (Enter). */
export function useRested(current: string, initial: string): [string, (words: string) => void] {
  const [rested, setRested] = useState(initial);
  useEffect(() => {
    if (current === rested || !mayAskTyped(current)) return;
    const timer = setTimeout(() => setRested(current), REST_MS);
    return () => clearTimeout(timer);
  }, [current, rested]);
  return [rested, setRested];
}
