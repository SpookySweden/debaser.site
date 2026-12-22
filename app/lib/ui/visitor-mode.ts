/**
 * VISITOR / OPERATOR modes (SPEC-visitor-operator.md; Luke, 2026-12-05): a newcomer gets the same desktop pared down to
 * four places, everyone else keeps today's site, which is OPERATOR. This file is the rule alone: who sees which, the four
 * places, and when the one-time offer of the full desktop is owed. Kept free of React, the database and the browser, so
 * `Temp/check-visitor-mode.cjs` compiles it on its own and asks it the same questions the site does.
 *
 * In order:
 *   1. a mode somebody chose (a key or the MODE row) always wins; it follows the account (`settings-bus.ts`, `mode`);
 *   2. a browser that refuses storage gets what a regular sees;
 *   3. signed in, an account made since the pared-down desktop shipped is a newcomer, and any older one is not;
 *   4. signed out, what this browser was on its first arrival: empty of anything of the site's, a newcomer.
 */

import type { ModuleKey } from './modules';

export type SiteMode = 'visitor' | 'operator';

/**
 * Accounts made from this instant are newcomers: the moment the pared-down desktop went live (2026-12-22), set a little after
 * the push so an account made while the site was still rebuilding, which saw the full desktop, keeps it. Never move it
 * earlier; nobody made before it is ever treated as new.
 */
export const VISITOR_SINCE: string | null = '2026-12-22T12:00:00Z';

/** Anything else stored (an old value, junk) means nobody chose. */
export function parseMode(raw: unknown): SiteMode | null {
  return raw === 'visitor' || raw === 'operator' ? raw : null;
}

/**
 * The signed-out answer on a first arrival, from the keys the browser's storage holds before the site has written any. A
 * newcomer is an empty one: anything at all means somebody has been here (the site's names begin `debaser.`, `debaser-`,
 * `sb-` and more, and a doubt goes to OPERATOR). A key ending `.drive` is a test's switch, never a person's.
 */
export function startFor(keys: readonly string[]): SiteMode {
  return keys.some((key) => !key.endsWith('.drive')) ? 'operator' : 'visitor';
}

/** A date that can't be read is an old account: nobody is moved on a guess. */
export function accountIsNew(createdAt: string, since: string | null = VISITOR_SINCE): boolean {
  if (since === null) return false;
  const made = Date.parse(createdAt);
  const from = Date.parse(since);
  return Number.isFinite(made) && Number.isFinite(from) && made >= from;
}

/**
 * The signed-out answer after an account has signed in here: an older account makes this a regular's browser, so signing
 * out does not shrink it. A newcomer's account changes nothing, and nothing ever turns a regular's browser into a newcomer's.
 */
export function startAfterSignIn(start: SiteMode, createdAt: string, since: string | null = VISITOR_SINCE): SiteMode {
  return accountIsNew(createdAt, since) ? start : 'operator';
}

export type ModeFacts = {
  /** False when this browser refuses storage. */
  storage: boolean;
  /** The mode somebody pressed, here or on their account. */
  chosen: SiteMode | null;
  /** The signed-in account; null when signed out. */
  account: { createdAt: string } | null;
  /** This browser's first-arrival answer (`startFor`). */
  start: SiteMode;
};

export function siteMode(facts: ModeFacts, since: string | null = VISITOR_SINCE): SiteMode {
  if (facts.chosen !== null) return facts.chosen;
  if (!facts.storage) return 'operator';
  if (facts.account !== null) return accountIsNew(facts.account.createdAt, since) ? 'visitor' : 'operator';
  return facts.start;
}

export type VisitorPlaceId = 'comic' | 'board' | 'rooms' | 'you';

export type VisitorPlace = {
  id: VisitorPlaceId;
  /** The plain word on the dock. */
  label: string;
  /** Its key on the top bar; null for YOU, which is the reader's own and has no module. */
  module: ModuleKey | null;
  /** Null for YOU: the profile when signed in, the sign-in when not. */
  href: string | null;
};

/** The only places VISITOR shows (Luke: "COMIC, BOARD, ROOMS, YOU"), in order. Anything not here is hidden, never removed. */
export const VISITOR_PLACES: readonly VisitorPlace[] = [
  { id: 'comic', label: 'COMIC', module: 'comic', href: '/comic' },
  { id: 'board', label: 'BOARD', module: 'forum', href: '/forum' },
  { id: 'rooms', label: 'ROOMS', module: 'cytube', href: '/stream' },
  { id: 'you', label: 'YOU', module: null, href: null },
];

/** Whether VISITOR keeps this module's key. A new module is hidden unless it is added to the places above. */
export function visitorShowsModule(key: ModuleKey): boolean {
  return VISITOR_PLACES.some((place) => place.module === key);
}

/** The one-time offer comes on a newcomer's fifth day here, or after their first post. */
export const OFFER_VISIT_DAYS = 5;
/** How long the offer stands before it ends by itself. */
export const OFFER_STANDS_MS = 20_000;

/** The days this browser has visited, a day counted once. Only as many as the offer needs are kept. */
export function withVisitDay(days: readonly string[], today: string): string[] {
  if (days.includes(today) || days.length >= OFFER_VISIT_DAYS) return [...days];
  return [...days, today];
}

export type OfferFacts = {
  mode: SiteMode;
  /** Somebody who pressed a mode knows about the other one: no offer. */
  chosen: SiteMode | null;
  /** It was pressed or it timed out: gone for good. */
  ended: boolean;
  signedIn: boolean;
  /** This account has posted. */
  posted: boolean;
  visitDays: number;
};

export function offerOwed(facts: OfferFacts): boolean {
  if (facts.mode !== 'visitor' || facts.chosen !== null || facts.ended) return false;
  return (facts.signedIn && facts.posted) || facts.visitDays >= OFFER_VISIT_DAYS;
}
