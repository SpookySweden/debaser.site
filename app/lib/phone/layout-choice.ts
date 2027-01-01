import { PHONE_ROOT } from './paths';

/**
 * The reader's own choice of layout (SPEC-android-app.md, "How the site decides phone or desktop"; R1201-18, Luke,
 * 2026-12-01: "make the phone view on mobile devices default, they can still acess desktop view through browser settings,
 * make it an option in preferances too tho"). A cookie, because the proxy reads it before any page is made. Pure: no
 * browser or server calls here.
 *
 * Three choices:
 * - AUTO (the default, no cookie): follows what the browser reports. A phone gets THE DISC (AUTOMATIC_OPENS below); a
 *   computer, a tablet, or a phone with its browser's "Desktop site" ticked gets the desktop.
 * - PHONE: always the older phone layout at /m in this browser, even with "Desktop site" ticked (cookie `phone-always`).
 * - DESKTOP: always the desktop in this browser (cookie `desktop`).
 *
 * Before R1201-18 the cookie held `phone` (PHONE VIEW pressed) and that beat the browser's own "Desktop site" box. An old
 * `phone` is read as AUTO now, so nobody who once pressed PHONE VIEW is stuck on the phone view with the box ticked.
 */

export const LAYOUT_COOKIE = 'debaser-layout';

export type LayoutChoice = 'auto' | 'phone' | 'desktop';

/** What AUTOMATIC opens on a phone: `disc`, THE DISC (docs/disc.md), or `m`, the older phone layout (docs/phone.md). */
export type PhoneDoor = 'disc' | 'm';

/**
 * THE WAY BACK: this one word. `'m'` puts every phone on AUTOMATIC on the older layout at /m again, the words of the LAYOUT
 * choice included; nothing else has to change (`layoutForward` in forward.ts, layout-options.ts). Since 2027-01-01: `'disc'`.
 */
export const AUTOMATIC_OPENS: PhoneDoor = 'disc';

/**
 * What a switch may be asked for: a choice, or `phone-view`, the desktop title bar's PHONE VIEW key, which saves AUTO on a
 * browser that reports a phone (AUTO already means the phone view there, and leaves "Desktop site" working) and PHONE
 * anywhere else (a tablet or a touch laptop, where AUTO would mean the desktop).
 */
export type LayoutSwitch = LayoutChoice | 'phone-view';

/** A year: a choice is kept until the reader makes another one. */
export const LAYOUT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const COOKIE_VALUE: Readonly<Record<Exclude<LayoutChoice, 'auto'>, string>> = { phone: 'phone-always', desktop: 'desktop' };

/** The saved choice from the cookie's value. No cookie, the old `phone`, or anything unknown: AUTO. */
export function parseLayoutChoice(value: string | null | undefined): LayoutChoice {
  if (value === COOKIE_VALUE.phone) return 'phone';
  if (value === COOKIE_VALUE.desktop) return 'desktop';
  return 'auto';
}

/** The cookie's value for a choice, or null for AUTO (the cookie is taken away). */
export function layoutCookieValue(choice: LayoutChoice): string | null {
  return choice === 'auto' ? null : COOKIE_VALUE[choice];
}

/** The saved choice in a browser's `document.cookie` string (the LAYOUT rows mark the one that is on). */
export function layoutChoiceFromCookies(cookies: string): LayoutChoice {
  for (const part of cookies.split(';')) {
    const at = part.indexOf('=');
    if (at < 0 || part.slice(0, at).trim() !== LAYOUT_COOKIE) continue;
    return parseLayoutChoice(decodeURIComponent(part.slice(at + 1).trim()));
  }
  return 'auto';
}

export function parseLayoutSwitch(value: string | null | undefined): LayoutSwitch | null {
  return value === 'auto' || value === 'phone' || value === 'desktop' || value === 'phone-view' ? value : null;
}

/** What PHONE VIEW saves (see LayoutSwitch): AUTO where the browser reports a phone, PHONE anywhere else. */
export function phoneViewChoice(browserSaysPhone: boolean): LayoutChoice {
  return browserSaysPhone ? 'auto' : 'phone';
}

/**
 * Where a switch may send the reader afterwards: an address on this site only, never `//elsewhere` or a full URL. A
 * backslash or a control character anywhere is refused too: the URL parser drops tabs and newlines and reads `\` as `/`,
 * so `/<tab>/elsewhere` would otherwise become `//elsewhere` after this check (the route checks the origin as well).
 */
export function safeNext(next: string | null | undefined, choice: LayoutChoice): string {
  // AUTO's own home is the front door, which the proxy sends on by the device.
  const fallback = choice === 'phone' ? PHONE_ROOT : choice === 'desktop' ? '/forum' : '/';
  // Refused: protocol-relative (//host), backslashes and any control character (a tab or newline lets //host through).
  if (!next || !next.startsWith('/') || next.startsWith('//') || /[\u0000-\u001f\u007f\\]/.test(next)) return fallback;
  return next;
}

/** The address of the switch itself: `/m/switch?to=desktop&next=/forum`. Works without JavaScript (a plain link). */
export function switchHref(to: LayoutSwitch, next: string): string {
  return `${PHONE_ROOT}/switch?to=${to}&next=${encodeURIComponent(next)}`;
}
