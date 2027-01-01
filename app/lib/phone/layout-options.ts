import { useSyncExternalStore } from 'react';
import { AUTOMATIC_OPENS, layoutChoiceFromCookies, type LayoutChoice, type PhoneDoor } from './layout-choice';

/**
 * The words of the LAYOUT choice (R1201-18; Luke, 2026-12-01: "make the phone view on mobile devices default, they can
 * still acess desktop view through browser settings, make it an option in preferances too tho"). One list, drawn twice:
 * in full on the phone's SETTINGS, and as one line of keys in the desktop's PREFERENCES with these sentences as each
 * key's EXPLAIN words. The rule itself lives in `layout-choice.ts` and `forward.ts`.
 */

/**
 * `short` is the desktop PREFERENCES row's key: the full three do not fit one line in its 384px window (the drive measured
 * `[ DESKTOP VIEW ]` wrapping, +67px), so the row shows these and keeps the full label as each key's name.
 */
export type LayoutOption = { choice: LayoutChoice; label: string; short: string; words: string };

/** The words follow what AUTOMATIC opens (AUTOMATIC_OPENS), so the way back is that one line. */
export const layoutOptions = (opens: PhoneDoor): readonly LayoutOption[] => [
  {
    choice: 'auto',
    label: 'AUTOMATIC',
    short: 'AUTO',
    words: `Follows what your browser reports: ${opens === 'disc' ? 'THE DISC, the record you turn,' : 'the phone view'} on a phone, the desktop on a computer or a tablet, or once the browser's "Desktop site" is ticked.`,
  },
  {
    choice: 'phone',
    label: opens === 'disc' ? 'OLDER PHONE VIEW' : 'PHONE VIEW',
    short: 'PHONE',
    words: opens === 'disc' ? 'Always the older phone pages in this browser, with the row of keys at the foot, even on a tablet or with "Desktop site" ticked.' : 'Always the phone view in this browser, even on a tablet or with "Desktop site" ticked.',
  },
  {
    choice: 'desktop',
    label: 'DESKTOP VIEW',
    short: 'DESKTOP',
    words: 'Always the desktop site in this browser, zoomed out on a phone. PHONE VIEW in a desktop window\'s title bar, or LAYOUT in PREFERENCES, comes back.',
  },
];

export const LAYOUT_OPTIONS = layoutOptions(AUTOMATIC_OPENS);

export const LAYOUT_KEPT = 'Kept in this browser only: your other phones and computers keep their own.';

const noChange = () => () => undefined;
const fromCookies = (): LayoutChoice => layoutChoiceFromCookies(document.cookie);
const notKnownYet = (): LayoutChoice | null => null;

/**
 * The choice saved in this browser, or null while the page is being made on the server (it cannot see this browser's
 * cookie there, so nothing is marked until the page is in the browser). The cookie only changes through `/m/switch`,
 * which loads a new page, so there is nothing to listen to.
 */
export function useLayoutChoice(): LayoutChoice | null {
  return useSyncExternalStore<LayoutChoice | null>(noChange, fromCookies, notKnownYet);
}
