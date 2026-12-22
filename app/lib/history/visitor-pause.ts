/**
 * A visitor's PAUSE (SPEC-history.md: kept in this browser, nothing on an account): one small module so a check can hand it a browser storage that
 * throws. FAILS CLOSED: a storage that cannot be read says paused, because nothing is saved on a guess. And the key can still be flipped back for the
 * visit when the storage cannot be written: the choice is then held in memory (`memory`) and read first, so RESUME is never stuck.
 */
export const VISITOR_PAUSED_KEY = 'debaser.plays.browser-paused.v1';

type PauseStorage = Pick<Storage, 'getItem' | 'setItem'>;

let memory: boolean | null = null;

/** Whether the visitor's history is paused. `storage` is a getter because even reaching `localStorage` can throw. */
export function readVisitorPaused(storage: () => PauseStorage): boolean {
  if (memory !== null) return memory;
  try {
    return storage().getItem(VISITOR_PAUSED_KEY) === '1';
  } catch {
    return true;
  }
}

/** Keeps the choice in the browser's storage, or for this visit only when the storage refuses it. True: the choice holds. */
export function writeVisitorPaused(storage: () => PauseStorage, paused: boolean): boolean {
  try {
    storage().setItem(VISITOR_PAUSED_KEY, paused ? '1' : '0');
    memory = null;
  } catch {
    memory = paused;
  }
  return true;
}

/** For a check: forget what was held in memory. */
export function forgetVisitorPauseMemory(): void {
  memory = null;
}
