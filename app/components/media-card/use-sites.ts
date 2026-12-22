'use client';

import { useCallback, useEffect, useState } from 'react';
import { readSites, type SitesAnswer } from './site-results';

/** Longer than this and the row says it is still asking. */
const SLOW_MS = 3_000;

/** The last answer, in this page's memory only: coming back to MEDIA shows it again with nothing asked (as media-keep.ts does for the rest). */
let last: { words: string; answer: SitesAnswer } | null = null;

async function askSites(words: string, signal: AbortSignal): Promise<SitesAnswer> {
  try {
    const response = await fetch('/api/web/sites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: words }), credentials: 'omit', cache: 'no-store', signal });
    return readSites(await response.json());
  } catch {
    return { problem: 'failed' };
  }
}

/**
 * The web pages for `words`, asked on their own: MEDIA's search neither waits for this nor hears of its failures. Null asks nothing.
 * A new search, or WEB switched off, cancels the one on its way. `turn` goes up with every press of SEARCH or WEB: a search that failed is
 * asked again then, one that was answered is not.
 */
export function useSites(words: string | null, turn: number): { answer: SitesAnswer | null; slow: boolean; retry: () => void } {
  const [held, setHeld] = useState<{ words: string; asked: string; answer: SitesAnswer } | null>(null);
  const [slowFor, setSlowFor] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  /** This asking of these words. */
  const asked = `${turn}.${again}.${words}`;
  const answer = words === null ? null : held !== null && held.words === words && ('sites' in held.answer || held.asked === asked) ? held.answer : last?.words === words ? last.answer : null;
  const waiting = words !== null && answer === null;
  useEffect(() => {
    if (!waiting || words === null) return;
    const control = new AbortController();
    // A moment later, so an effect React runs twice (development) or a quick second search sends one request, not two.
    const start = setTimeout(() => {
      void askSites(words, control.signal).then((found) => {
        if (control.signal.aborted) return;
        if ('sites' in found) last = { words, answer: found };
        setHeld({ words, asked, answer: found });
      });
    }, 0);
    const slow = setTimeout(() => setSlowFor(asked), SLOW_MS);
    return () => {
      control.abort();
      clearTimeout(start);
      clearTimeout(slow);
    };
  }, [waiting, words, asked]);
  const retry = useCallback(() => setAgain((now) => now + 1), []);
  return { answer, slow: waiting && slowFor === asked, retry };
}
