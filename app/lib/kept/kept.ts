/**
 * KEPT: what this browser keeps of a screen so it can open at once next time (R1130-65; SPEC-up-next.md for R1130-64).
 *
 * One small store for the whole site, per account: FORUM keeps the board it last read here, and MEDIA's history and
 * first screen (R1130-64; `media.first`, its pictures' addresses, app/lib/web/first-pictures.ts) go under the same
 * module, so they all follow the same three rules:
 *   - per account: a value is kept under `<account>:<name>`, where the account is the user id or `guest`; another
 *     account's copy, or a copy of another version, reads as nothing;
 *   - only the account signed in at that moment may write: `writeKept` asks the session itself (not a tab's idea of
 *     it), so a tab left open after a sign-out elsewhere cannot write a member's copy back;
 *   - a sign-out forgets that account's copies (`forgetKept`, called by AuthProvider on its own sign-out and on the
 *     auth source's signed-out event, which reaches other tabs too).
 * Luke, 2026-11-30: "Yes, per account (Recommended)" (kept only in that browser, cleared on sign-out; a removed post may
 * flash briefly). Sign-out clears these copies only, not the older keys (read marks, the week-kept YouTube lists):
 * the coordinator's default, 2026-12-01, Luke can reverse (docs/decisions.md).
 *
 * IndexedDB through idb-keyval (Apache-2.0, 6.3.0 pinned; REUSE CARD docs/catalogue/cards/R1130-65.md): a big list is
 * stored as structured data, not parsed from a string on the main thread. Where IndexedDB is refused (a private window,
 * a full disk) every call answers as if nothing were kept and nothing throws: the screen loads as it always did.
 */
import { createStore, del, get, keys, set, type UseStore } from 'idb-keyval';
import { USING_MOCK_AUTH, getAuthRepository } from '../auth/auth-repository';
import { peekMockSessionUserId } from '../auth/mock-auth';

/** A copy as it is stored. `at` is when it was written (ISO). */
export type KeptValue<T> = { version: number; at: string; data: T };

/** The account a copy belongs to: the user id, or `guest` for somebody signed out. */
export function keptAccountOf(userId: string | null | undefined): string {
  return typeof userId === 'string' && userId !== '' ? userId : 'guest';
}

/**
 * Who the stored session names right now, as a kept account, or null for "can't tell".
 * Read from the session this browser stores (every tab shares it), not from any tab's idea of it, and synchronously,
 * so a screen can open its kept copy before the sign-in state has loaded. With a "can't tell" nothing is written: a
 * missed copy only costs a slower first paint.
 */
export function keptSessionAccount(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    if (USING_MOCK_AUTH) {
      const id = peekMockSessionUserId();
      return id === undefined ? null : keptAccountOf(id);
    }
    const peeked = getAuthRepository().peekCurrentUser?.();
    return peeked === undefined ? null : keptAccountOf(peeked?.id ?? null);
  } catch {
    return null;
  }
}

let store: UseStore | null | undefined;

/** The one database, opened on first use; null where there is no IndexedDB (the server render, a refusing browser). */
function keptStore(): UseStore | null {
  if (store !== undefined) return store;
  try {
    store = typeof indexedDB === 'undefined' ? null : createStore('debaser-kept', 'kept');
  } catch {
    store = null;
  }
  return store;
}

const keyOf = (account: string, name: string) => `${account}:${name}`;

/**
 * What a page's list showed last, in memory only while the tab is open, so coming back to it draws it at once and it is read
 * again behind (Luke, 2026-12-23: "look into decreasing the loading delay switching between top bar tabs"). Per account and
 * forgotten on sign-out, as the stored copies are; nothing is written to the browser's storage.
 */
const shownLast = new Map<string, unknown>();

export function recall<T>(account: string, name: string): T | null {
  return (shownLast.get(keyOf(account, name)) as T | undefined) ?? null;
}

export function remember<T>(account: string, name: string, data: T): void {
  shownLast.set(keyOf(account, name), data);
}

/** The copy kept under that account and name, or null (none, another version, or a refusing browser). */
export async function readKept<T>(account: string, name: string, version: number): Promise<KeptValue<T> | null> {
  const db = keptStore();
  if (db === null) return null;
  try {
    const value = (await get(keyOf(account, name), db)) as KeptValue<T> | undefined;
    if (value === undefined || value === null || typeof value !== 'object' || value.version !== version) return null;
    return value;
  } catch {
    return null;
  }
}

/**
 * Keeps `data` under that account and name. Answers false, writing nothing, when the session is not that account at
 * this moment (signed out in another tab, or can't tell) or the browser refuses.
 */
export async function writeKept<T>(account: string, name: string, version: number, data: T): Promise<boolean> {
  if (keptSessionAccount() !== account) return false;
  const db = keptStore();
  if (db === null) return false;
  try {
    const value: KeptValue<T> = { version, at: new Date().toISOString(), data };
    await set(keyOf(account, name), value, db);
    // Checked again after the write: a sign-out that landed while it was being written takes the copy with it.
    if (keptSessionAccount() !== account) {
      await del(keyOf(account, name), db);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Forgets the one copy kept under that account and name (MEDIA's history after an ERASE, R1130-64). Never throws. */
export async function dropKept(account: string, name: string): Promise<void> {
  const db = keptStore();
  if (db === null) return;
  try {
    await del(keyOf(account, name), db);
  } catch {
    // Nothing kept that can be reached, so nothing to drop.
  }
}

/** Forgets every copy kept under that account. Never throws. */
export async function forgetKept(account: string): Promise<void> {
  for (const key of shownLast.keys()) if (key.startsWith(`${account}:`)) shownLast.delete(key);
  const db = keptStore();
  if (db === null) return;
  try {
    const prefix = `${account}:`;
    const all = await keys(db);
    await Promise.all(all.filter((key) => typeof key === 'string' && key.startsWith(prefix)).map((key) => del(key, db)));
  } catch {
    // Nothing kept that can be reached, so nothing to forget.
  }
}
