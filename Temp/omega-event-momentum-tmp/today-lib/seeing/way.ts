/**
 * The ways of seeing a page, as one choice (Luke, 2026-11-28, to the coordinator: "hook all three states into one as the main lense", and
 * to "Which three do you mean?": "The three ways of seeing (Recommended)": "always automatically using the best option with it still being
 * selectable in every case"; SPEC-seeing-machine decisions 72-75, 79, 83). AUTOMATIC takes the first that can show the page (its order below),
 * and any rung can be picked by hand for a site (remembered in this browser, beside its lens), AUTOMATIC forgetting it.
 *
 *   INSIDE DEBASER  OWN EYE: the page from your own browser inside BROWSER's tab (AUTOMATIC's first, decision 83)
 *   REAL PAGE       the site itself in this tab, signed in, with BROWSER's bar (extension 0.9.0 or newer, and leave for the site): by itself
 *                   only where INSIDE DEBASER can't show the page
 *   PLAIN TAB       one big key to an ordinary tab of your browser (a sign-in/bank/payment page, a site that stops itself inside another)
 *   FROM THE HOUSE  the server's eye, Luke's account only (decision 62): by itself only where no extension can show the page
 *
 * Kept in this browser only, never on the account. `wayFor` is pure (checked in Temp/check-seeing.cjs); the store is the rest.
 */
import { siteIn } from './memory';

export type Way = 'real' | 'inside' | 'tab' | 'house';
export type WayPick = Way | 'auto';
/** Why a page is shown the way it is: said on the key's list and, for PLAIN TAB, on its panel. */
export type WayWhy = 'picked' | 'best' | 'own-page' | 'needs-update' | 'no-extension' | 'add' | 'sign-in' | 'known' | 'house-shut';

/** The first extension that can show a REAL PAGE (4b-ii). Until it is on the store list, no copy is new enough and REAL PAGE says so. */
export const REAL_FROM = '0.9.0';

export const WAYS: readonly { id: Way; label: string }[] = [
  { id: 'real', label: 'REAL PAGE' },
  { id: 'inside', label: 'INSIDE DEBASER' },
  { id: 'tab', label: 'PLAIN TAB' },
  { id: 'house', label: 'FROM THE HOUSE' },
];
export const isWay = (value: unknown): value is Way => WAYS.some((each) => each.id === value);

export type WayAsk = {
  /** What the extension in this browser is (extension-store.ts): only a `current` copy shows pages here. */
  extension: 'asking' | 'unable' | 'missing' | 'old' | 'current';
  version: string | null;
  /** Whether the extension may act on this page's site (added by name, or EVERY SITE). Null: it hasn't said. */
  has: boolean | null;
  /** A sign-in, bank or payment page (known-tab.ts `isSignIn`): never inside anything, never with BROWSER's bar. */
  signIn: boolean;
  /** A site found to stop itself inside another (known-tab.ts `KNOWN_TAB`): never INSIDE DEBASER. */
  known: boolean;
  /** The house told this account its eye is shut (THE MACHINE HAS NO EYE YET): FROM THE HOUSE can't be had. */
  houseShut: boolean;
  /** The way picked for this page's site, or for every site; null or 'auto': AUTOMATIC. */
  picked: WayPick | null;
};

/** `a` is at least `b`, as dotted numbers (an unreadable version is never new enough). */
export function versionAtLeast(a: string | null, b: string): boolean {
  if (a === null || !/^\d+(\.\d+)*$/.test(a)) return false;
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let at = 0; at < Math.max(left.length, right.length); at += 1) {
    const one = left[at] ?? 0;
    const two = right[at] ?? 0;
    if (one !== two) return one > two;
  }
  return true;
}

/** Whether a rung can show this page, and if not, why. */
export function wayCan(way: Way, ask: WayAsk): WayWhy | null {
  const current = ask.extension === 'current';
  if (way === 'real') return !current ? 'no-extension' : !versionAtLeast(ask.version, REAL_FROM) ? 'needs-update' : ask.has === false ? 'add' : null;
  if (way === 'inside') return !current ? 'no-extension' : ask.signIn ? 'sign-in' : ask.known ? 'known' : null;
  if (way === 'house') return ask.houseShut ? 'house-shut' : ask.signIn ? 'sign-in' : null;
  return null;
}

/**
 * AUTOMATIC (Luke, 2026-11-29: "by defauly it needs to open "inside debaser"", decision 83): INSIDE DEBASER (a site not added yet shows
 * its ADD panel there, which is a tab key and ADD: PLAIN TAB with the way to see it here); where it can't (a sign-in page, a site that stops
 * itself inside another), REAL PAGE when the extension has it. With no working extension, FROM THE HOUSE where it can be had (the owner's
 * account: the house says once when it is shut to another, and is not asked again), else PLAIN TAB. A sign-in page: REAL PAGE or PLAIN TAB.
 */
function automatic(ask: WayAsk): { way: Way; why: WayWhy } {
  const inside = wayCan('inside', ask);
  if (inside === null) return ask.has === false ? { way: 'tab', why: 'add' } : { way: 'inside', why: 'best' };
  if (wayCan('real', ask) === null) return { way: 'real', why: 'best' };
  if (inside === 'no-extension' && wayCan('house', ask) === null) return { way: 'house', why: 'no-extension' };
  return { way: 'tab', why: ask.signIn ? 'sign-in' : inside };
}

/**
 * The way a page is shown. BROWSER's own pages (no web address) are always the house's. A pick by hand wins wherever its rung can show the
 * page; where it can't, what AUTOMATIC would take, and why the pick couldn't be had.
 */
export function wayFor(address: string, ask: WayAsk): { way: Way; why: WayWhy } {
  if (!/^https?:/.test(address)) return { way: 'house', why: 'own-page' };
  const picked = ask.picked === null || ask.picked === 'auto' ? null : ask.picked;
  if (picked === null) return automatic(ask);
  const cannot = wayCan(picked, ask);
  return cannot === null ? { way: picked, why: 'picked' } : { way: automatic(ask).way, why: cannot };
}

/* --- What is remembered, in this browser ---------------------------------------------------------------------------------------- */

const KEY = 'debaser-seeing-way-v1';
/** The old eye switch (decision 54): read once into the way; SERVER EYE chosen there is FROM THE HOUSE for every site. */
const OLD_EYE = 'debaser-seeing-eye-v1';
const SITES_MOST = 500;

type Held = { every: Way | null; sites: Record<string, Way>; houseShut: boolean };
const EMPTY: Held = { every: null, sites: {}, houseShut: false };
let held: Held | null = null;
const listeners = new Set<() => void>();

export function wayMemoryFrom(stored: unknown, oldEye: string | null): Held {
  const read: Held = { every: null, sites: {}, houseShut: false };
  const value = typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? (stored as Record<string, unknown>) : null;
  if (value === null) {
    if (oldEye === 'server') read.every = 'house';
    return read;
  }
  if (isWay(value.every)) read.every = value.every;
  const sites = typeof value.sites === 'object' && value.sites !== null && !Array.isArray(value.sites) ? Object.entries(value.sites) : [];
  for (const [site, way] of sites.slice(-SITES_MOST)) if (/^[a-z0-9.-]{1,253}$/.test(site) && isWay(way)) read.sites[site] = way;
  return read;
}

function write(next: Held): void {
  held = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ every: next.every, sites: next.sites }));
  } catch {
    // It lasts as long as the page.
  }
  for (const listener of listeners) listener();
}

export function subscribeToWays(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
export function wayMemory(): Held {
  if (held === null) {
    let stored: unknown = null;
    let oldEye: string | null = null;
    try {
      stored = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as unknown;
      oldEye = window.localStorage.getItem(OLD_EYE);
    } catch {
      // No storage: AUTOMATIC everywhere.
    }
    held = wayMemoryFrom(stored, oldEye);
  }
  return held;
}
export const wayMemoryOnServer = (): Held => EMPTY;

/** The pick for a page's site, else the pick for every site, else AUTOMATIC. */
export function wayPicked(address: string | null): WayPick {
  const memory = wayMemory();
  const site = siteIn(address);
  return (site !== null ? memory.sites[site] : undefined) ?? memory.every ?? 'auto';
}

/** A way picked by hand for one site; AUTOMATIC forgets that site's pick (and an every-site pick from the old eye switch with it). */
export function pickWay(address: string | null, pick: WayPick): void {
  const site = siteIn(address);
  if (site === null) return;
  const memory = wayMemory();
  const sites = { ...memory.sites };
  delete sites[site];
  if (pick !== 'auto') sites[site] = pick;
  write({ ...memory, every: pick === 'auto' ? null : memory.every, sites });
}

/** The house said its eye is shut to this account: held for the page's life, so FROM THE HOUSE says why instead of asking again. */
export function houseIsShut(): void {
  const memory = wayMemory();
  if (!memory.houseShut) write({ ...memory, houseShut: true });
}
