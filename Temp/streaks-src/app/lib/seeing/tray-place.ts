/**
 * Where a press in BROWSER's MEDIA tray sends a find, remembered on this device (SPEC-browser-hooked-in.md, stage 1; the ADHD rules 5
 * and 6: what you chose is shown, and you are never asked twice). `null` until the first press: the tray then shows both keys alike.
 */
export type TrayPlace = 'play' | 'queue';

const KEY = 'debaser.seeing.tray-place.v1';
const listeners = new Set<() => void>();
let held: TrayPlace | null | undefined;

function read(): TrayPlace | null {
  try {
    const kept = window.localStorage.getItem(KEY);
    return kept === 'play' || kept === 'queue' ? kept : null;
  } catch {
    return null;
  }
}

export function trayPlace(): TrayPlace | null {
  if (held === undefined) held = read();
  return held;
}

export const trayPlaceOnServer = (): TrayPlace | null => null;

export function subscribeToTrayPlace(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Remembers the place, or forgets it (`null`: CHANGE, both keys alike again). */
export function setTrayPlace(place: TrayPlace | null): void {
  held = place;
  try {
    if (place === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, place);
  } catch {
    // A browser that keeps nothing remembers for this visit only.
  }
  listeners.forEach((listener) => listener());
}
