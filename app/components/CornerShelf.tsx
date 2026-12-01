'use client';

import { useCallback, useRef, useSyncExternalStore } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { GLOBE_SRC, SHELF_KEY, SHELF_MARK, setCornerSlot } from '../lib/ui/corner-shelf';
import ArtMark from './ArtMark';
import { setSiteHidden, siteHidden, siteHiddenOnServer, subscribeToSiteHidden } from '../lib/ui/site-hidden';
import { useEdgeReserve } from '../lib/ui/use-edge-reserve';
import { usePlayerFolded } from './MusicPlayer';

/**
 * The keys above the player, in one place (Luke, 2026-11-16): the room's TV key (your own room, or a folded stream with its
 * LIVE word; ./WatchWindow.tsx), and the globe key, which brings back the site window `[ HIDE WINDOW ]` put away
 * (../lib/ui/site-hidden.ts). Each appears only when it has something to bring back.
 *
 * Since R1201-33 (Luke, 2026-12-01: "room and window here should be made into two buttons more centered, room being a tv icon,
 * window being a globe icon. matching the theme.") they are two icon keys side by side, centred over the player bar just
 * above it; with the player folded to its tile there is no bar, and they stand centred on the bottom edge. Each is its own
 * framed tile in the house plate, as a key on the desktop is, so every theme and look wears them. The page window's foot
 * keeps clear of the whole shelf (`--stream-box`, ./SiteWindow.tsx), and the companion steps round it. Empty, it is no size
 * and covers nothing.
 */
export default function CornerShelf() {
  const folded = usePlayerFolded();
  const hidden = useSyncExternalStore(subscribeToSiteHidden, siteHidden, siteHiddenOnServer);
  const shelf = useRef<HTMLDivElement>(null);
  useEdgeReserve(shelf, '--stream-box', true);
  const slot = useCallback((element: HTMLSpanElement | null) => setCornerSlot(element), []);

  return (
    <div
      ref={shelf}
      className="fixed z-50 flex -translate-x-1/2 items-end gap-1"
      style={{ bottom: folded ? '0.5rem' : 'calc(var(--music-top, 0px) + 0.5rem)', left: '50%' }}
      data-corner-shelf={folded ? 'edge' : 'bar'}
      data-companion-avoid
    >
      <span ref={slot} className="contents" />
      {hidden ? (
        <span className="frame bg-sun-pale p-0.5" data-restore-window>
          <button type="button" onClick={() => setSiteHidden(false)} className={`${PLATE} ${SHELF_KEY}`} aria-label="Bring back the site window" title="BRING BACK THE WINDOW" {...explain('Brings the site window back, the way it was before HIDE WINDOW put it away.', 'While it is away the whole moving background shows; this is the only way back besides reloading.')}>
            <ArtMark src={GLOBE_SRC} size={SHELF_MARK} fallback="WINDOW" />
          </button>
        </span>
      ) : null}
    </div>
  );
}
