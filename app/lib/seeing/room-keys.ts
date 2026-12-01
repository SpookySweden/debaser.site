/**
 * The `+ ROOM` keys inside a page (SPEC-browser-hooked-in.md, stage 3, and its Risks: "must stay out of pages that say no (a per-site
 * off switch)"): the sites where the reader took them away, remembered on this device. On everywhere else.
 */
const KEY = 'debaser.seeing.room-keys-off.v1';
const MOST = 200;
const listeners = new Set<() => void>();
let held: readonly string[] | undefined;

/** `www.` aside, so a site and its www are one switch. */
export const roomKeySite = (host: string): string => host.toLowerCase().replace(/^www\./, '');

/** The host of a page's address, or null for one that is not a web page. */
export function hostOfAddress(address: string): string | null {
  try {
    const url = new URL(address);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.hostname : null;
  } catch {
    return null;
  }
}

function read(): readonly string[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(kept) ? kept.filter((each): each is string => typeof each === 'string' && each.length > 0 && each.length <= 253).slice(0, MOST) : [];
  } catch {
    return [];
  }
}

/** The sites with the keys taken away. */
export function roomKeysOff(): readonly string[] {
  if (held === undefined) held = read();
  return held;
}

const NONE: readonly string[] = [];
export const roomKeysOffOnServer = (): readonly string[] => NONE;

export function subscribeToRoomKeys(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether the keys are drawn on pages of this site (`host` as the address names it). */
export const roomKeysOn = (off: readonly string[], host: string): boolean => !off.includes(roomKeySite(host));

export function setRoomKeys(host: string, on: boolean): void {
  const site = roomKeySite(host);
  const rest = roomKeysOff().filter((each) => each !== site);
  held = on ? rest : [site, ...rest].slice(0, MOST);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(held));
  } catch {
    // A browser that keeps nothing remembers for this visit only.
  }
  listeners.forEach((listener) => listener());
}
