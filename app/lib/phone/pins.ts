import { isDestinationKey, type DestinationKey } from './destinations';

/**
 * The thumb bar's pins (SPEC-android-app.md, THE PHONE SHELL): HOME always first, then up to four places the reader pinned.
 * Kept in this phone's browser (following the account would need a database change, which waits for Luke's OK).
 * The starting four are the coordinator's default D6: Luke's first three areas plus the board.
 */

export const MAX_PINS = 4;

export const DEFAULT_PINS: readonly DestinationKey[] = ['web', 'cytube', 'mymusic', 'forum'];

const STORAGE_KEY = 'debaser.phone.pins.v1';

/** Anything stored, read back through one door: unknown or repeated keys are dropped, at most four kept. */
export function parsePins(stored: unknown): DestinationKey[] | null {
  if (!Array.isArray(stored)) return null;
  const pins: DestinationKey[] = [];
  for (const value of stored) if (isDestinationKey(value) && !pins.includes(value) && pins.length < MAX_PINS) pins.push(value);
  return pins;
}

/** Pinning a fifth pushes out the oldest, so the press always does what it says. */
export function withPin(pins: readonly DestinationKey[], key: DestinationKey): DestinationKey[] {
  if (pins.includes(key)) return [...pins];
  const next = [...pins, key];
  return next.length > MAX_PINS ? next.slice(next.length - MAX_PINS) : next;
}

export function withoutPin(pins: readonly DestinationKey[], key: DestinationKey): DestinationKey[] {
  return pins.filter((pin) => pin !== key);
}

/** One place left (-1) or right (+1). */
export function withPinMoved(pins: readonly DestinationKey[], key: DestinationKey, by: -1 | 1): DestinationKey[] {
  const from = pins.indexOf(key);
  const to = from + by;
  if (from < 0 || to < 0 || to >= pins.length) return [...pins];
  const next = [...pins];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

let current: readonly DestinationKey[] | null = null;
const listeners = new Set<() => void>();

/** The pins, read from this browser the first time anybody asks on the client (for `useSyncExternalStore`). */
export function pinsState(): readonly DestinationKey[] {
  if (current === null && typeof window !== 'undefined') {
    try {
      current = parsePins(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')) ?? DEFAULT_PINS;
    } catch {
      // A browser that refuses storage keeps the starting four.
      current = DEFAULT_PINS;
    }
  }
  return current ?? DEFAULT_PINS;
}

export function subscribeToPins(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const serverPins = (): readonly DestinationKey[] => DEFAULT_PINS;

export function setPins(pins: readonly DestinationKey[]): void {
  current = pins;
  for (const listener of listeners) listener();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pins));
  } catch {
    // Kept for this visit only.
  }
}
