import { useSyncExternalStore } from 'react';

/**
 * The door's two sketches, `?try=a` and `?try=b` (`?try=off` ends it). Nobody sees them without that word in the address.
 * What is typed stays in this tab and is gone when it is closed: no account is made, nothing is sent anywhere.
 */
export type Which = 'a' | 'b';
export type Me = { name: string; dye: string; picture: string | null; words: string; song: number | null; /** Has a way back from another device. */ kept: boolean };
export type Sketch = { which: Which | null; me: Me | null };

const KEY = 'debaser.door.try.v1';
const NONE: Sketch = { which: null, me: null };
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
    // (A large picture may not fit: it is then kept until the page is loaded again.)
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
    else if ((asked === 'a' || asked === 'b') && asked !== found.which) found = { which: asked, me: found.me };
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

export const comeIn = (me: Me) => keep({ ...read(), me });
export const startAgain = () => keep({ ...read(), me: null });
export function change(patch: Partial<Me>) {
  const { which, me } = read();
  if (me !== null) keep({ which, me: { ...me, ...patch } });
}
