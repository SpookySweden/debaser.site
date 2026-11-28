/**
 * Which lens a page opens in when no lens was chosen for its site before (Luke, 2026-11-28, typed: "make it so that the sites theme is
 * default dye when searching the web in the browser"; in the box: "Every new page (Recommended)" and "Everybody, with a switch
 * (Recommended)"): your theme's DYE (OWN EYE wears it as the extension's YOUR THEME), or STANDARD for anyone who switches it off with
 * [ NEW PAGES: ... ]. Kept in this browser, never on the account. A lens pressed for a site is remembered for that site (memory.ts) and
 * wins over this. A site that plays inside the frame (a game) opens in STANDARD: its picture is never recoloured anyway, only the page
 * around it, and the game should look as its makers made it.
 */
import type { LensId } from './lenses/names';
import { lensRemembered, siteIn } from './memory';

export type NewPages = 'theme' | 'standard';

const KEY = 'debaser-seeing-new-pages-v1';
const listeners = new Set<() => void>();
let held: NewPages | null = null;

export function subscribeToNewPages(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function newPagesChoice(): NewPages {
  if (held === null) {
    held = 'theme';
    try {
      if (window.localStorage.getItem(KEY) === 'standard') held = 'standard';
    } catch {
      // No storage: your theme.
    }
  }
  return held;
}
export const newPagesOnServer = (): NewPages => 'theme';

export function chooseNewPages(next: NewPages): void {
  held = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // It lasts as long as the page.
  }
  for (const listener of listeners) listener();
}

/** Sites that play inside the frame, by their own name and every name under it. One list, for more later. */
export const PLAYS_HERE = ['openfront.io'] as const;
export function playsHere(address: string | null): boolean {
  const site = siteIn(address);
  return site !== null && PLAYS_HERE.some((each) => site === each || site.endsWith(`.${each}`));
}

/**
 * The lens a page opens in: the one chosen for its site before, else STANDARD for a game, for BROWSER's own pages (no web address: they
 * are in your theme already) or when switched off, else your theme.
 */
export function lensForPage(address: string, choice: NewPages): LensId {
  return lensRemembered(address) ?? (choice === 'standard' || !/^https?:/.test(address) || playsHere(address) ? 'standard' : 'dye');
}
