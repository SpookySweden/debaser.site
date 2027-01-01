/**
 * THE DISC's second version, while it is being made (docs/disc.md, "Alive"): on for a tab opened at `/m/disc?alive=1`, until it is
 * closed or opened at `?alive=0`; off for everybody else. Kept for the tab because moving about on the record writes new addresses.
 */
const KEY = 'debaser.disc.alive';

let alive: boolean | null = null;

export function discAlive(): boolean {
  if (alive !== null) return alive;
  if (typeof window === 'undefined') return false;
  const asked = new URLSearchParams(window.location.search).get('alive');
  try {
    if (asked === '1') window.sessionStorage.setItem(KEY, '1');
    else if (asked !== null) window.sessionStorage.removeItem(KEY);
    alive = window.sessionStorage.getItem(KEY) === '1';
  } catch {
    alive = asked === '1';
  }
  return alive;
}

/** It never changes while a page is up. */
export const aliveNever = () => () => undefined;
