'use client';

import { useEffect } from 'react';
import { toggleFull } from '../../lib/animate/full-screen';
import { useStudio } from '../../lib/animate/store';
import { explain } from '../../lib/ui/explain';
import { armInstalledFullscreen } from '../../lib/ui/installed-fullscreen';
import { WindowKey } from '../WindowKey';

/**
 * FULL SCREEN, the last of the site window's three keys on ANIMATE, in the place and with the mark of every other page's (Luke, 2026-12-25:
 * "a subtle and sensible fullscreen button that is like the usual one just a bit more engaged"): the same tile on the accent plate. It fills
 * the browser with the sheet and the timeline, as the backtick key does; `[ LEAVE FULL ]` there, or backtick, comes back.
 */
export default function AnimateFullKey() {
  const full = useStudio((state) => state.settings.full);
  const key = useStudio((state) => state.settings.shortcuts['view.full'] ?? '`');
  // As the key it stands in for does (SiteFullscreenKey.tsx): the installed desktop app opens fullscreen.
  useEffect(() => armInstalledFullscreen(), []);
  const inBrackets = key === '' ? '' : ` (${key.toUpperCase()})`;
  return (
    <WindowKey
      mark={full ? 'unscreen' : 'screen'}
      className="window-key-lit"
      data-animate-full-key={full ? 'leave' : 'enter'}
      aria-label={full ? 'Leave full screen' : 'Full screen'}
      aria-pressed={full}
      title={full ? `Leave full screen${inBrackets}` : `Full screen: the sheet and the timeline${inBrackets}`}
      onClick={toggleFull}
      {...explain('Makes the sheet and the timeline fill the whole page.', `For the most room to draw${key === '' ? '' : `; ${key.toUpperCase()} does the same`}. LEAVE FULL in the corner comes back. F11 hides the browser's own bars too.`)}
    />
  );
}
