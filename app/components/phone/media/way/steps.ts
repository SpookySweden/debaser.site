'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

type Stepped = { wayDepth?: number } | null;
/** How many levels deep the browser's own memory says one is. */
export const behind = () => (window.history.state as Stepped)?.wayDepth ?? 0;

/** The level the browser is on its way back to: it goes there a moment after it is asked, and must not be asked twice. */
let heading: number | null = null;
function goBackTo(depth: number, from: number) {
  heading = depth;
  window.addEventListener('popstate', () => (heading = null), { once: true });
  window.history.go(depth - from);
}

/** Out of every level by a key: the browser's memory follows, so that the next back is not an empty one. */
export function stepAllOut() {
  const at = heading ?? behind();
  if (at > 0) goBackTo(0, at);
}

/**
 * The phone's own back steps out one level at a time (a film, FIND, a kind just chosen) before it leaves MEDIA. `depth` is how many
 * levels in one is, `out` leaves the innermost.
 */
export function useSteps(depth: number, out: () => void) {
  const now = useRef({ depth, out });
  const was = useRef<number | null>(null);
  useLayoutEffect(() => {
    now.current = { depth, out };
  });
  useEffect(() => {
    const before = was.current;
    was.current = depth;
    const at = heading ?? behind();
    // (A view that comes in at a depth came by a door, and that is a touch too: back leads to the doors.)
    // (Deeper only by a touch: a step nobody made would be skipped by the browser. Less deep by our own keys: the address follows.)
    if (depth > (before ?? 0)) for (let n = at + 1; n <= depth; n += 1) window.history.pushState({ wayDepth: n }, '');
    else if (at > depth) goBackTo(depth, at);
  }, [depth]);
  useEffect(() => {
    const popped = () => {
      if (window.location.pathname.endsWith('/media') && behind() < now.current.depth) now.current.out();
    };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, []);
}
