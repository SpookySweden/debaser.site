'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { armInstalledFullscreen } from '../lib/ui/installed-fullscreen';
import { KEY_FOCUS } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { siteCanFullscreen, siteIsFullscreen, subscribeToSiteFullscreen, toggleSiteFullscreen } from '../lib/ui/whole-site-fullscreen';

const never = () => () => undefined;

/**
 * FULLSCREEN, the last key on the top bar (Luke, 2026-11-23: "The site itself should have a full screen button in the top right, which
 * you can exit with f11 or escape or by pressing the button again"). A bracket key saying what a press will do, as FILL WINDOW beside
 * it. Not drawn where the browser has no fullscreen.
 */
export default function SiteFullscreenKey() {
  const on = useSyncExternalStore(subscribeToSiteFullscreen, siteIsFullscreen, () => false);
  const can = useSyncExternalStore(never, siteCanFullscreen, () => true);
  // The installed desktop app opens fullscreen (R1202-10): mounted here because this key is on every desktop page.
  useEffect(() => armInstalledFullscreen(), []);
  if (!can) return null;
  return (
    <button
      type="button"
      data-site-fullscreen-key={on ? 'leave' : 'enter'}
      aria-label={on ? 'Leave fullscreen' : 'Fullscreen'}
      aria-pressed={on}
      title={on ? 'Back to the browser window (Esc or F11)' : 'The whole site, fullscreen'}
      onClick={toggleSiteFullscreen}
      {...explain(
        on ? 'Leaves fullscreen, back to the normal browser window with its tabs and address bar.' : 'Makes the whole site fill your screen, hiding the browser\x27s tabs and address bar.',
        on ? 'Esc or F11 does the same.' : 'For the most room to read and watch. Esc, F11 or this key again brings the browser back.',
      )}
      className={`key ${KEY_FOCUS} -my-2 hidden min-h-tap shrink-0 cursor-pointer items-center px-2 text-label font-bold leading-none whitespace-nowrap active:translate-y-press active:bg-bubble active:text-ink-plate md:inline-flex`}
    >
      <span aria-hidden="true">{on ? '[ LEAVE FULLSCREEN ]' : '[ FULLSCREEN ]'}</span>
    </button>
  );
}
