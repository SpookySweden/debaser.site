/**
 * What somebody is called until they have chosen a name themselves. A name on the site is one somebody gave here; an e-mail address is
 * never drawn as one, wherever it may have come from. Pure.
 */
export const NEUTRAL_NAME = 'SOMEBODY NEW';

const ADDRESS = /[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+/;

/** Whether an e-mail address stands in these words. */
export const holdsAddress = (words: string): boolean => ADDRESS.test(words);

/** A stored name as it may be drawn: itself, unless it is an address. */
export function shownName<T extends string | null | undefined>(stored: T): T | string {
  return typeof stored === 'string' && holdsAddress(stored) ? NEUTRAL_NAME : stored;
}

/** The name somebody chose for their account, or the neutral one. What a sign-in service calls them is not asked. */
export function accountName(metadata: Record<string, unknown> | null | undefined): string {
  const chosen = metadata?.display_name;
  return typeof chosen === 'string' && chosen.trim().length > 0 ? shownName(chosen) : NEUTRAL_NAME;
}
