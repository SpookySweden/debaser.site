'use client';

import { useSyncExternalStore } from 'react';
import { GUEST_ACCOUNT } from './read-state';

/**
 * Half-written words on the phone's FORUM: kept in this browser at every letter, by account, until they are sent. What somebody
 * wrote before they had a name is taken over by the account they then have.
 */
const KEY = 'debaser.forum.drafts.v1';
/** The place of a new post's words; any other is a post's id. */
export const NEW_POST = 'new';
const MOST = 40;

type Drafts = Record<string, Record<string, string>>;
const NONE: Drafts = {};
let kept: Drafts | null = null;
const hearers = new Set<() => void>();

function read(): Drafts {
  if (kept !== null) return kept;
  try {
    const found: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}');
    kept = typeof found === 'object' && found !== null && !Array.isArray(found) ? (found as Drafts) : {};
  } catch {
    kept = {};
  }
  return kept;
}

const of = (drafts: Drafts, account: string, place: string): string => {
  const own = drafts[account]?.[place];
  const words = own ?? drafts[GUEST_ACCOUNT]?.[place];
  return typeof words === 'string' ? words : '';
};

export function setDraft(account: string, place: string, words: string): void {
  const old = read();
  const own = { ...(old[account] ?? {}) };
  delete own[place];
  // Written last stands last; the oldest go first.
  const next = Object.fromEntries([...Object.entries(own), ...(words === '' ? [] : [[place, words]])].slice(-MOST));
  const guest = { ...(old[GUEST_ACCOUNT] ?? {}) };
  if (account !== GUEST_ACCOUNT) delete guest[place];
  kept = { ...old, [GUEST_ACCOUNT]: guest, [account]: next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // No room: they stay for this visit.
  }
  for (const hear of hearers) hear();
}

const subscribe = (hear: () => void) => {
  hearers.add(hear);
  return () => void hearers.delete(hear);
};

/** The words kept for `place`, and how to keep others. */
export function useDraft(account: string, place: string): [string, (words: string) => void] {
  const words = of(useSyncExternalStore(subscribe, read, () => NONE), account, place);
  return [words, (next) => setDraft(account, place, next)];
}
