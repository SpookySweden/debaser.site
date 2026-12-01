import { PHONE_ROOT } from './paths';

/**
 * The reader's own choice of layout (SPEC-android-app.md, "How the site decides phone or desktop"): DESKTOP VIEW on the
 * phone's SETTINGS and PHONE VIEW on the desktop write it, and it wins over the phone/desktop guess from then on. A cookie,
 * because the proxy reads it before any page is made. Pure: no browser or server calls here.
 */

export const LAYOUT_COOKIE = 'debaser-layout';

export type LayoutChoice = 'phone' | 'desktop';

/** A year: a choice is kept until the reader makes the other one. */
export const LAYOUT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLayoutChoice(value: string | null | undefined): LayoutChoice | null {
  return value === 'phone' || value === 'desktop' ? value : null;
}

/**
 * Where a switch may send the reader afterwards: an address on this site only, never `//elsewhere` or a full URL. A
 * backslash or a control character anywhere is refused too: the URL parser drops tabs and newlines and reads `\` as `/`,
 * so `/<tab>/elsewhere` would otherwise become `//elsewhere` after this check (the route checks the origin as well).
 */
export function safeNext(next: string | null | undefined, choice: LayoutChoice): string {
  const fallback = choice === 'phone' ? PHONE_ROOT : '/forum';
  // Refused: protocol-relative (//host), backslashes and any control character (a tab or newline lets //host through).
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\u0000-\u001f\u007f\\]/.test(next)) return fallback;
  return next;
}

/** The address of the switch itself: `/m/switch?to=desktop&next=/forum`. Works without JavaScript (a plain link). */
export function switchHref(choice: LayoutChoice, next: string): string {
  return `${PHONE_ROOT}/switch?to=${choice}&next=${encodeURIComponent(next)}`;
}
