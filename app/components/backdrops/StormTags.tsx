'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { backgroundCovered, fireBackdropAction } from '../../lib/backdrops/runtime';
import { LEAVE_WORDS, STORM_ACTION } from '../../lib/backdrops/starfieldplus/storms';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';

/** What is over everything, or folds on ESC wherever the keyboard is, and so has ESC before a ride has (as `../DockWindow.tsx`'s windows give way to it). */
const OVER_ALL = '[role="dialog"][aria-modal="true"], [data-tour-card], [data-escape-first], [data-seeing-lens-list], [data-seeing-keyrow][data-open]';
/** What the keyboard is in that has a use of its own for ESC: an open list, menu or picker, or a box that says so. */
const OWN_ESCAPE = '[role="listbox"], [role="menu"], [role="dialog"], [aria-haspopup="menu"][aria-expanded="true"], [aria-haspopup="listbox"][aria-expanded="true"], [aria-haspopup="true"][aria-expanded="true"], [role="combobox"][aria-expanded="true"], [data-keeps-escape], textarea, select, [contenteditable="true"]';

/** Whether an ESC is somebody else's before it is a ride's: a dialogue showing, a list open, a field with words in it, or no sky to be seen. */
function othersEscape(event: KeyboardEvent): boolean {
  if (event.isComposing || event.defaultPrevented || backgroundCovered()) return true;
  const { target } = event;
  if (target instanceof HTMLInputElement && target.value !== '' && /^(text|search|email|url|tel|password|number)$/.test(target.type)) return true;
  if (target instanceof Element && target.closest(OWN_ESCAPE) !== null) return true;
  return [...document.querySelectorAll(OVER_ALL)].some((each) => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden');
}

/**
 * STORMS YOU CAN FOLLOW (R1205-20): the names of the storms on the planet followed, by their dotted rings, inside CYCLICAL
 * OMEGA's systems (STARFIELDPLUS is frozen and sends none). Where each is and how much of it shows is the sky's to say
 * (`../../lib/backdrops/starfieldplus/storms.ts`); a click rides it. Type only: the site's own ink. In its own `Contained`
 * (`Backdrops.tsx`): a bad name breaks only the names.
 *
 * ESC while one is ridden is the ride's, heard on its way down before the docked windows hear it: it lets go, and does nothing
 * else. (The docked window in front, YOUR DESK in its corner say, took the first ESC and shut; and with the keyboard on a key of
 * the page none reached the sky.) Held down, it is still that one press.
 */
export default function StormTags() {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const sky = useSyncExternalStore(subscribeToBackdrop, backdropState, backdropState).id;
  const down = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    /** The ESC that let go is still down: its repeats are no second press. */
    let spent = false;
    const pressed = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (!event.repeat) spent = false;
      if (!spent) {
        const riding = marksNow()?.storms?.some((storm) => storm.held) === true;
        if (event.repeat || !riding || othersEscape(event)) return;
        spent = true;
        fireBackdropAction(backdropState().id, STORM_ACTION);
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', pressed, true);
    return () => window.removeEventListener('keydown', pressed, true);
  }, []);
  // (One sent at no light has no place to be written: `stormMarks`.)
  const storms = marks?.storms?.filter((storm) => storm.light > 0) ?? [];
  if (marks === null || storms.length === 0) return null;
  return (
    <div className="crash-marks z-sky-label max-sm:hidden" data-sandbox-keep="" data-storm-tags="">
      {storms.map((storm) => (
        <span
          key={storm.name}
          className="storm-tag text-display"
          // (Whole pixels: a name that moves by parts of one shimmers.)
          style={{ left: Math.round(storm.x * marks.cell), top: Math.round(storm.y * marks.cell), opacity: storm.light }}
          data-storm-tag={storm.name}
          data-storm-riding={storm.riding && !storm.over ? '' : undefined}
          data-storm-middle={storm.riding ? '' : undefined}
          data-explain="A STORM ON THIS PLANET: CLICK TO RIDE IT, DOWN INTO THE AIR UNDER IT AND ALONG WITH IT AS IT MOVES. DRAG, OR PRESS ESC, TO LET GO"
          onPointerDown={(event) => {
            down.current = { x: event.clientX, y: event.clientY };
          }}
          onClick={(event) => {
            // (A drag that ends on it was for the sky.)
            const from = down.current;
            if (from !== null && Math.hypot(event.clientX - from.x, event.clientY - from.y) <= 4) fireBackdropAction(sky, STORM_ACTION + storm.name);
          }}
          onWheel={(event) => {
            if (Math.abs(event.deltaY) >= 1) fireBackdropAction(sky, event.deltaY < 0 ? 'wheel-in' : 'wheel-out');
          }}
        >
          {`STORM ${storm.name}${storm.over ? ' IS OVER' : ''}`}
          {storm.riding && !storm.over ? <span className="block text-title" data-storm-leave="">{LEAVE_WORDS}</span> : null}
        </span>
      ))}
    </div>
  );
}
