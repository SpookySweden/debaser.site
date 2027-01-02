'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore } from 'react';
import { setShowing, showingNow, showingOnServer, subscribeToShow } from '../lib/backdrops/show-view';
import { PLATE_LARGE, PLATE_MAIN } from '../lib/ui/controls';
import { wearBackdrop } from '../lib/ui/backdrop-slot';
import { explain } from '../lib/ui/explain';

/**
 * What stands at `/universe`: OMEGA is lent to the page (worn, never saved, so a visitor's own background is back when they leave) and set out at
 * once in SHOW VIEW, which puts this window out of sight. It is what one reads while the sky comes, and after ESC.
 */
export default function UniverseDoor() {
  useEffect(() => {
    wearBackdrop('cyclical');
    setShowing(true);
    return () => {
      setShowing(false);
      wearBackdrop(null);
    };
  }, []);
  const shown = useSyncExternalStore(subscribeToShow, showingNow, showingOnServer);
  return (
    <section className="space-y-4 p-4 text-prose text-ink" data-universe-door={shown ? 'shown' : 'here'}>
      <h2 className="title-line text-accent-ink">THE UNIVERSE</h2>
      <p>One universe on the real clock. It begins, grows its web and its galaxies, burns, is swallowed and begins again, and everybody who looks sees the same moment of it.</p>
      <p>Roll the wheel to go in and out. Drag to turn. ESC brings this window back.</p>
      <p>What in it is real physics and what is only painted stands behind WHAT IS REAL, in the corner of the sky.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={PLATE_MAIN} onClick={() => setShowing(true)} data-universe-show="" {...explain('Puts this window and the bars away, so that only the universe is there.', 'ESC, or the S key, brings them back.')}>
          [ SHOW THE UNIVERSE ]
        </button>
        <Link href="/" className={PLATE_LARGE} {...explain('Goes to the front page of DEBASER_OS.', 'The background you had before is yours again there.')}>
          [ FRONT PAGE ]
        </Link>
      </div>
    </section>
  );
}
