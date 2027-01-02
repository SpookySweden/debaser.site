'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from './AuthProvider';
import MarqueeText from './MarqueeText';
import { PLATE_ON_BLACK } from '../lib/ui/controls';
import { keepGuestRoom } from '../lib/ui/guest-room';
import { useEdgeReserve } from '../lib/ui/use-edge-reserve';
import { explain } from '../lib/ui/explain';

/**
 * The guest fault: a fixed strip pinned across the top of the viewport while nobody is signed in.
 *
 * It used to be an offer - a pale panel under the title bar, easy to walk past, in the site's own
 * voice ("NOBODY IS SIGNED IN"). It is a fault now: `fixed`, so it does not scroll away; across the
 * full width, so it cannot be mistaken for part of the page; and wrapped in the one animation on this
 * site that is not decoration. `animate-alarm` steps the background between Emerald and Rose in whole
 * frames, and the label says ERROR rather than explaining politely, because that is what the brief
 * asked for and because a reader who is asked to sign in four times by an offer learns to ignore it.
 *
 * It sits at the **top** rather than the foot of the viewport, and that is a layout decision rather
 * than a stylistic one: the music player's bar and the taskbar are both `fixed` at the bottom
 * (`z-50`), and `pb-16` on the window in `./SiteWindow.tsx` reserves that strip. A banner at the foot
 * would have covered the player for every guest. At the top the fault is the first thing read.
 *
 * It used to cover the window's title bar on any screen shorter than about 850px. Now it publishes its
 * own height as `--top-bar` on `<html>` (`useEdgeReserve`), and `./SiteWindow.tsx` keeps a spacer that
 * tall above the window, so the title sits under the strip.
 *
 * One thing keeps it from being hostile: it is `fixed` and opaque but *not* a scrim, so the board is
 * still readable and still scrollable behind it. A guest can read every thread without an account,
 * which is this site's actual position on accounts - the fault is about *interacting*, not reading.
 *
 * The ink on the words is Pure White, on a Black panel; the Emerald/Rose flash is the frame *around*
 * them rather than the field they sit on. That is forced by the arithmetic and worth writing down: the
 * two dyes have no common ink. Black is 9.35:1 on Emerald but 4.47:1 on Rose; Pure White is 4.70:1 on
 * Rose but 2.25:1 on Emerald. A strip whose field alternated would be unreadable for half of every
 * second whichever ink it used, so the thing that flashes is the part that carries no text.
 *
 * What a stranger reads, in order (Luke, 2026-11-30, from the visitor test: "Small fixes now"): the plain sentence, one
 * line saying what Debaser is, then the ERROR joke. The 6 November line left the board for the LOG IN box the same day.
 *
 * It is drawn only once the session has been read and came back empty. The guard is written the long
 * way round - `status !== 'anonymous'` rather than `user === null` - because `user` is null while the
 * session is still in flight, so the shorter test would flash a fault at somebody who is signed in.
 * `./SidebarProfile.tsx` makes the same distinction, and `Temp/check-shell.cjs` holds both to it.
 */
export default function GuestPrompt() {
  const { status } = useAuth();
  const strip = useRef<HTMLDivElement>(null);
  useEdgeReserve(strip, '--top-bar', status === 'anonymous');
  // The next page loaded keeps this much room free before the strip is drawn, so nothing moves when it comes (guest-room.ts).
  useEffect(() => {
    if (strip.current !== null) keepGuestRoom(strip.current.getBoundingClientRect().bottom);
  }, [status]);

  if (status !== 'anonymous') return null;

  return (
    <div
      ref={strip}
      role="status"
      // The docked windows read this strip's height so no title bar can be dragged under it.
      data-top-bar
      className="fixed inset-x-0 top-0 z-banner flex flex-wrap items-center gap-2 border-b-line border-ink-plate bg-acid px-1 py-1 animate-alarm"
    >
      {/* The words sit on Black, and the Emerald/Rose flash is the frame around them.
          This is not decoration: the two dyes you named have no common ink. Black is 9.35:1 on Emerald
          but 4.47:1 on Rose; Pure White is 4.70:1 on Rose but 2.25:1 on Emerald. So a strip whose
          *field* alternated could not be read for half of every second, whichever ink it used. The
          alarm is therefore the border, which carries no text, and the text is on the one surface that
          does not change. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 bg-hardware px-2 py-1 text-label font-bold text-ink-bar">
        {/* A glyph rather than a lamp: this is a sentence, and a blinking colon would imply it is
            waiting for something. */}
        <span aria-hidden="true" className="shrink-0 text-label leading-none">
          ☻
        </span>

        {/* The plain sentence leads (Luke's 7A wording, 2026-11-17; first since 2026-11-30), so a new visitor doesn't read
            the site as broken. */}
        <p className="min-w-0 flex-1">YOU&apos;RE NOT SIGNED IN. LOG IN, OR BROWSE AS A VISITOR.</p>

        <Link
          href="/account"
          className={`shrink-0 ${PLATE_ON_BLACK}`}
          data-tour="login"
          {...explain('Goes to the account page to sign in.', 'To post, comment and keep your settings.')}
        >
          [ LOG IN ]
        </Link>

        {/* What this place is, then the flavour (2026-11-30). One row on a desktop; they stack when narrow. */}
        <div className="flex basis-full flex-wrap items-baseline gap-x-3">
          <p className="font-normal">THIS IS THE COMPANION SITE TO THE COMIC DEBASER.</p>
          <MarqueeText text="ERROR: UNREGISTERED ENTITY." className="min-w-0 flex-1 basis-60" durationSeconds={18} />
        </div>
      </div>
    </div>
  );
}
