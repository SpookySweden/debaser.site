import { PHONE_ROOT } from '../phone/paths';

/**
 * THE DISC's addresses (docs/disc.md): `/m/disc` is the whole record, `/m/disc/<anything>` is the phone screen
 * `/m/<anything>` on it. One rule both ways, so every phone address has a place on the record and the two never drift.
 */
export const DISC_ROOT = `${PHONE_ROOT}/disc`;

export function isDiscPath(pathname: string | null | undefined): boolean {
  return pathname === DISC_ROOT || (pathname ?? '').startsWith(`${DISC_ROOT}/`);
}

/** Phone addresses that answer a request instead of drawing a screen: never taken onto the record. */
const NOT_SCREENS = new Set(['switch', 'queue', 'disc']);

/** The record's address for a phone address (`/m/thread/x?y#z`), or null when it is not one or is no screen. */
export function discAddress(phone: string): string | null {
  if (phone !== PHONE_ROOT && !phone.startsWith(`${PHONE_ROOT}/`) && !phone.startsWith(`${PHONE_ROOT}?`)) return null;
  const rest = phone.slice(PHONE_ROOT.length);
  const first = /^\/?([^/?#]*)/.exec(rest)?.[1] ?? '';
  if (NOT_SCREENS.has(first)) return null;
  return first === '' ? DISC_ROOT : `${DISC_ROOT}${rest}`;
}

/** What is under `/m/disc`: `/media`, or `/` for the whole record. */
export function underDisc(pathname: string): string {
  const rest = pathname.startsWith(DISC_ROOT) ? pathname.slice(DISC_ROOT.length) : '';
  return rest === '' ? '/' : rest;
}
