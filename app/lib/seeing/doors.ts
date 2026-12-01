/**
 * BROWSER's doors (SPEC-browser-hooked-in.md, stage 2; Luke, 2026-11-30: "the capability of the browser to be hooked into the rest of
 * the site modularly"): two small ways for the rest of the site to reach BROWSER, so a room, UP NEXT or MEDIA never reaches into its
 * page.
 *
 *   mediaOnPage()            the finds of the page BROWSER is showing, in the tray's order, with their pictures (or none)
 *   openInside(address, go)  opens BROWSER at that page, from anywhere on the site, as a press (no GO needed)
 *
 * Plain module state, as `ask.ts` is: BROWSER's page tells the door what its tray holds, and anybody may read or listen. Nothing is
 * stored: the tray lives only while BROWSER's page is open, and the door says so (`page: null`) once it closes.
 */
import { browserHref, readAddress } from './address';
import { askToSee } from './ask';
import type { TrayItem } from './media';

/** What BROWSER is showing: the page's address and its tray, in the tray's order. `page: null` while BROWSER isn't open. */
export type MediaOnPage = { readonly page: string | null; readonly items: readonly TrayItem[] };

const NOTHING: MediaOnPage = { page: null, items: [] };
let now: MediaOnPage = NOTHING;
const listeners = new Set<() => void>();

/** The finds of the page BROWSER is showing (the same object until it changes, for `useSyncExternalStore`). */
export function mediaOnPage(): MediaOnPage {
  return now;
}

/** Called with no arguments whenever `mediaOnPage()` changes; returns the way to stop. */
export function subscribeToMediaOnPage(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** For the server's drawing: BROWSER is never open there. */
export const mediaOnPageOnServer = (): MediaOnPage => NOTHING;

/** BROWSER's page only: what its tray holds now (`page: null` when it closes). Listeners hear only a real change. */
export function tellMediaOnPage(page: string | null, items: readonly TrayItem[]): void {
  const next: MediaOnPage = page === null ? NOTHING : { page, items };
  if (next.page === now.page && sameItems(next.items, now.items)) return;
  now = next;
  for (const listener of listeners) listener();
}

function sameItems(a: readonly TrayItem[], b: readonly TrayItem[]): boolean {
  return a.length === b.length && a.every((item, at) => item.key === b[at].key && item.picture === b[at].picture && item.title === b[at].title);
}

/**
 * Opens BROWSER at `address`, as a press here (so it opens at once, where a bare link waits for GO). `go` is the caller's way to move
 * to a page in the site (Next's `router.push`), so the site isn't loaded again. Only an http(s) address opens; returns whether it did.
 */
export function openInside(address: string, go: (href: string) => void): boolean {
  const read = readAddress(address);
  if (!read.ok || !/^https?:/.test(read.address)) return false;
  askToSee(read.address);
  go(browserHref(read.address));
  return true;
}
