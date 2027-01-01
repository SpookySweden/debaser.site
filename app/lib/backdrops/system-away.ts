import { pickerAsked } from './system-list';

/**
 * THE PICKER's own key, `[ WORLDS ]` in OMEGA's corner (docs/lanes/picker/REPORT.md): whether the list and the names are put away, remembered in this browser. It is there only while WORLDS is on in OMEGA's settings
 * (or `?picker=1` asked for it, for this tab). Nothing of it is sent anywhere.
 */
const KEY = 'omega-worlds-away';
let away: boolean | null = null;
const listeners = new Set<() => void>();
export function worldsAway(): boolean {
  if (away === null) {
    try {
      away = window.localStorage.getItem(KEY) === '1';
    } catch {
      away = false;
    }
  }
  return away;
}
export function putWorldsAway(next: boolean): void {
  away = next;
  try {
    if (next) window.localStorage.setItem(KEY, '1');
    else window.localStorage.removeItem(KEY);
  } catch {
    // (A browser that keeps nothing: for this visit, then.)
  }
  for (const listener of listeners) listener();
}
export function subscribeToWorldsAway(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
/** Once asked for in the address it stays, whatever a window does to the address. */
let wantedOnce = false;
export const pickerWanted = (): boolean => (wantedOnce ||= typeof window !== 'undefined' && pickerAsked(window.location.search));
