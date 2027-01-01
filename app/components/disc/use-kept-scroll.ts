'use client';

import { useLayoutEffect, type RefObject } from 'react';

/** How far down each page was left, by its address; for this visit. */
const kept = new Map<string, number>();
/** Forgets where a place was left: what lies there now is not what was left. `part` is a piece of its address. */
export function forgetKeptScroll(part: string) {
  for (const name of [...kept.keys()]) if (name.includes(part)) kept.delete(name);
}

/** What a page shows may come a little later than the page: so long it is waited for. */
const WAIT_MS = 5000;

/** Puts `page` where `name` was left, and remembers from then on where it is. Returns how to stop. */
function keepScroll(page: HTMLElement, name: string): () => void {
  const until = performance.now() + WAIT_MS;
  let timer = 0;
  // Whoever moves it himself has it from then on.
  const there = () => {
    window.clearInterval(timer);
    timer = 0;
  };
  const give = () => {
    const want = window.location.hash === '' ? (kept.get(name) ?? 0) : 0;
    page.scrollTo({ top: want, behavior: 'instant' });
    if (page.scrollTop >= want - 1 || performance.now() > until) there();
  };
  const keep = () => {
    if (timer === 0) kept.set(name, page.scrollTop);
  };
  timer = window.setInterval(give, 80);
  give();
  page.addEventListener('scroll', keep, { passive: true });
  for (const each of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(each, there, { capture: true, passive: true });
  return () => {
    there();
    page.removeEventListener('scroll', keep);
    for (const each of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(each, there, { capture: true });
  };
}

/** Going in again: the page where it was left (docs/disc.md, "Inside a place"). `name` is the address of what lies on `page`. */
export function useKeptScroll(page: RefObject<HTMLElement | null>, name: string | undefined) {
  useLayoutEffect(() => {
    if (page.current !== null && name !== undefined) return keepScroll(page.current, name);
  }, [page, name]);
}
