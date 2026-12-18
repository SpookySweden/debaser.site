'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { armInstalledFullscreen } from '../lib/ui/installed-fullscreen';
import { explain } from '../lib/ui/explain';
import { siteCanFullscreen, siteIsFullscreen, subscribeToSiteFullscreen, toggleSiteFullscreen } from '../lib/ui/whole-site-fullscreen';
import { WindowKey } from './WindowKey';

const never = () => () => undefined;

/**
 * FULLSCREEN, the last of the site window's keys (Luke, 2026-11-23: "The site itself should have a full screen button in the top right, which
 * you can exit with f11 or escape or by pressing the button again"). A symbol since 2026-12-17, as FILL WINDOW beside it: four corners
 * pushed out, or pulled in to leave. Not drawn where the browser has no fullscreen.
 */
export default function SiteFullscreenKey() {
  const on = useSyncExternalStore(subscribeToSiteFullscreen, siteIsFullscreen, () => false);
  const can = useSyncExternalStore(never, siteCanFullscreen, () => true);
  // The installed desktop app opens fullscreen (R1202-10): mounted here because this key is on every desktop page.
  useEffect(() => armInstalledFullscreen(), []);
  if (!can) return null;
  return (
    <WindowKey
      mark={on ? 'unscreen' : 'screen'}
      data-site-fullscreen-key={on ? 'leave' : 'enter'}
      aria-label={on ? 'Leave fullscreen' : 'Fullscreen'}
      aria-pressed={on}
      title={on ? 'Leave fullscreen (Esc or F11)' : 'Fullscreen: the whole site'}
      onClick={toggleSiteFullscreen}
      {...explain(
        on ? 'Leaves fullscreen, back to the normal browser window with its tabs and address bar.' : 'Makes the whole site fill your screen, hiding the browser\x27s tabs and address bar.',
        on ? 'Esc or F11 does the same.' : 'For the most room to read and watch. Esc, F11 or this key again brings the browser back.',
      )}
    />
  );
}
