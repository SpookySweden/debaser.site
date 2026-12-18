'use client';

import { explain } from '../lib/ui/explain';
import { chosenFill, setChosenFill } from '../lib/ui/site-fill';
import { setSiteHidden } from '../lib/ui/site-hidden';
import { KeyMark, WindowKey } from './WindowKey';

/**
 * FILL WINDOW: the key in the site window's top right corner that makes the window run edge to edge, and brings it back.
 *
 * A window key like every other window's (WindowKey.tsx; Luke, 2026-12-17: "a lot less jarring and placed more reasonably, make them
 * symbols too"): the big frame to fill, the two overlapping frames to go back. Its words are its name and its tip. From 2026-11-14 to
 * then it was `[ FILL WINDOW ]` at the end of the page tabs.
 *
 * Both marks are drawn and the stylesheet shows the one for the state the window is in (`.fill-key-*`, globals.css, from the same mark
 * on `<html>` that lays the window out), so after a reload the key reads right from the first frame too.
 */
export default function FullWindowKey({ on }: { on: boolean }) {
  const words = on ? 'Shrink window' : 'Fill window';
  return (
    <WindowKey
      mark={on ? 'restore' : 'fill'}
      data-full-window-key=""
      aria-label={words}
      aria-pressed={on}
      title={on ? 'Shrink window: back to its normal size' : 'Fill window: edge to edge'}
      onClick={() => setChosenFill(!chosenFill())}
      {...explain(
        on ? 'Shrinks the site window back to its normal size, with the background showing around it.' : 'Makes the site window fill the whole browser, edge to edge.',
        'More room for what you are reading, or the background back in view. Remembered in this browser.',
      )}
      drawing={
        <>
          <span className="fill-key-off inline-grid"><KeyMark mark="fill" /></span>
          <span className="fill-key-on inline-grid"><KeyMark mark="restore" /></span>
        </>
      }
    />
  );
}

/**
 * HIDE WINDOW, just left of FILL WINDOW, the fold mark (Luke, 2026-11-16: "collapses the main site window, so more of the background shows"). It
 * puts the site window away; the dock's OS button brings it back (dock/Dock.tsx). Remembered in this browser
 * (../lib/ui/site-hidden.ts). The window is gone while it is put away, so this key only ever reads one way.
 */
export function HideWindowKey() {
  return (
    <WindowKey
      mark="fold"
      data-hide-window-key=""
      aria-label="Hide window"
      title="Hide window: see the background"
      onClick={() => setSiteHidden(true)}
      {...explain(
        'Puts the site window away, so the whole moving background shows.',
        'To look at or play with the background. The globe key above the music bar (it reads WINDOW until its drawing lands) brings the window back. Remembered in this browser.',
      )}
    />
  );
}
