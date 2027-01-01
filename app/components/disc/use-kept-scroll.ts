'use client';

import { useLayoutEffect, type RefObject } from 'react';

/** How far down each page was left, by its address; for this visit. */
const kept = new Map<string, number>();
/** What a page shows may come a little later than the page: so long it is waited for. */
const WAIT_MS = 5000;

/** Going in again: the page where it was left (docs/disc.md, "Inside a place"). `name` is the address of what lies on `page`. */
export function useKeptScroll(page: RefObject<HTMLElement | null>, name: string | undefined) {
  useLayoutEffect(() => {
    const here = page.current;
    if (here === null || name === undefined) return;
    const want = window.location.hash === '' ? (kept.get(name) ?? 0) : 0;
    let waiting = want > 0;
    const until = performance.now() + WAIT_MS;
    const give = () => {
      if (!waiting) return;
      here.scrollTop = want;
      if (here.scrollTop >= want - 1 || performance.now() > until) waiting = false;
      if (!waiting) window.clearInterval(timer);
    };
    const timer = window.setInterval(give, 80);
    if (waiting) give();
    else {
      here.scrollTop = 0;
      window.clearInterval(timer);
    }
    // Whoever moves it himself has it from then on.
    const taken = () => {
      waiting = false;
      window.clearInterval(timer);
    };
    const keep = () => {
      if (!waiting) kept.set(name, here.scrollTop);
    };
    here.addEventListener('scroll', keep, { passive: true });
    here.addEventListener('pointerdown', taken);
    here.addEventListener('wheel', taken, { passive: true });
    return () => {
      window.clearInterval(timer);
      here.removeEventListener('scroll', keep);
      here.removeEventListener('pointerdown', taken);
      here.removeEventListener('wheel', taken);
    };
  }, [page, name]);
}
