'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef } from 'react';
import { guardedBack } from '../../lib/phone/leave-guard';
import { useEdgeSwipeBack } from './edge-swipe';

/** What ◀ and the edge swipe do: the browser's own back, or HOME when nothing is behind (opened from a link). */
function usePhoneBack() {
  const router = useRouter();
  // A live stream's host is asked who hosts next first (app/lib/phone/leave-guard.ts); anybody else just goes back.
  return useCallback(() => guardedBack(router), [router]);
}

/**
 * A screen's title line (SPEC-android-app.md, BACK): every screen but HOME has a ◀ key top-left that does what Android's
 * back gesture does, the browser's own back; opened from a link with nothing behind it, it goes HOME.
 */
export function PhoneTitleLine({ title }: { title: string }) {
  const back = usePhoneBack();

  return (
    <div className="phone-title-line">
      <button type="button" className="phone-back-key" onClick={back} aria-label="Back" data-explain="Goes back to the screen you came from, or home if there is none.">
        ◀
      </button>
      <h1 className="phone-title">{title}</h1>
    </div>
  );
}

/** One phone screen with its title line. */
/**
 * `fill`: the screen fills the room between the top line and the foot and does not scroll as a page; what is inside lays
 * out its own scrolling part (MEDIA: the search stays put and only the cards scroll, so a video in a card is cut at the
 * pane's edges and never shows over the bars).
 *
 * A thumb dragged in from the left edge goes back too (R1205-28 push 2, `edge-swipe.ts`).
 */
export default function PhoneScreen({ title, children, fill = false }: { title: string; children: React.ReactNode; fill?: boolean }) {
  const screen = useRef<HTMLElement>(null);
  useEdgeSwipeBack(screen, usePhoneBack());
  return (
    <main ref={screen} className={fill ? 'phone-screen phone-screen-fill' : 'phone-screen'}>
      <PhoneTitleLine title={title} />
      {children}
    </main>
  );
}
