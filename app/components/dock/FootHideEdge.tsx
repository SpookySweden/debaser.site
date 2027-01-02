'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { fullscreenBox } from '../../lib/ui/whole-site-fullscreen';
import { siteLifted } from '../../lib/games/background-game';
import { FOOT_DROP_MS, FOOT_PARTS, FOOT_RISE_MS, footHidesNow, footHidesOnServer, footUp, footUpOnServer, setFootUp, subscribeToFootHide } from '../../lib/ui/foot-hide';

/**
 * THE FOOT HIDES, the bottom edge (`../../lib/ui/foot-hide.ts`). Drawn only while the reader has HIDES on: a thin unseen strip
 * along the very bottom of the screen. The pointer resting on it for `FOOT_RISE_MS` brings the dock and the player bar up; a
 * touch on it, a card dragged onto it, or the keyboard reaching a key of theirs brings them up at once. They go again
 * `FOOT_DROP_MS` after the pointer has left them, unless one of their keys has the keyboard or a list of theirs is open.
 *
 * The strip is an element, not a listener on the page, because another site's player in a frame (Jellyfin, Vimeo) keeps the
 * pointer's moves to itself: the strip lies over the frame's last few pixels and still feels them.
 *
 * Nothing rises while a picture is fullscreen (Luke: "make sure it doesnt clash while fullscreening a video"): a fullscreen
 * picture has its own bar along its foot, and the edge belongs to it. The WHOLE SITE fullscreen is not that (`pictureFull`):
 * the installed app puts the site fullscreen on the first press (`installed-fullscreen.ts`), and there the foot must still
 * rise (Luke, 2026-12-22, in the installed app: "the module bar doesnt seem to come back when hovering at the bottom").
 */
/** Whether something other than the whole site is fullscreen: a room's picture, a player, the remote screen. The one question all three places ask. */
const pictureFull = (): boolean => fullscreenBox() !== null;

export default function FootHideEdge() {
  const hides = useSyncExternalStore(subscribeToFootHide, footHidesNow, footHidesOnServer);
  const up = useSyncExternalStore(subscribeToFootHide, footUp, footUpOnServer);
  /** How far down the screen the pointer last was (-1: not seen yet): a pointer resting still sends nothing more. */
  const pointerY = useRef(-1);
  /** The foot was last reached by the keyboard (Tab onto one of its keys), with no pointer move off it since. */
  const byKeyboard = useRef(false);

  // Risen: watch for the pointer leaving the foot.
  useEffect(() => {
    if (!hides || !up) return;
    let timer = 0;
    const parts = () => [...document.querySelectorAll<HTMLElement>(FOOT_PARTS)];
    /**
     * A list opened from the foot is open (a drop-down: `aria-haspopup`; a key that opens a WINDOW, like QUEUE, stays
     * `aria-expanded` for as long as its window is open and must not hold the foot up), or the keyboard is on one of its keys.
     * The keyboard counts only until the pointer next moves off the foot: a key pressed by mouse keeps the focus, and the
     * next key pressed anywhere makes the browser call it keyboard focus (what kept a room's picture keys up for good).
     */
    const inUse = () => parts().some((part) => part.querySelector('[aria-haspopup][aria-expanded="true"]') !== null || (byKeyboard.current && part.querySelector(':focus-visible') !== null));
    /** How far down the screen the foot starts, with a little room above it so the pointer can cross the gap to the dock. */
    const top = () => {
      const tops = parts()
        .map((part) => part.getBoundingClientRect())
        .filter((box) => box.height > 0)
        .map((box) => box.top);
      return tops.length === 0 ? window.innerHeight : Math.min(...tops) - 8;
    };
    const drop = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (inUse()) drop();
        else setFootUp(false);
      }, FOOT_DROP_MS);
    };
    // Over the foot the clock stops; off it, it starts once and runs until the pointer is back.
    const move = (event: PointerEvent) => {
      const over = event.target instanceof Element && event.target.closest(FOOT_PARTS) !== null;
      pointerY.current = event.clientY;
      if (over || event.clientY >= top()) {
        window.clearTimeout(timer);
        timer = 0;
      } else {
        byKeyboard.current = false;
        if (timer === 0) drop();
      }
    };
    const gone = () => drop();
    const fullscreen = () => {
      if (pictureFull()) setFootUp(false);
    };
    // Risen by the keyboard or a touch, with no pointer over it: the clock starts now. A pointer resting where it rose
    // (on the edge, on the dock's arrow) sends no more moves, and keeps it.
    if (pointerY.current < top()) drop();
    document.addEventListener('pointermove', move, { passive: true });
    // Onto a frame (another site's player), whose inside sends no moves.
    document.addEventListener('pointerover', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', gone);
    document.addEventListener('fullscreenchange', fullscreen);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerover', move);
      document.documentElement.removeEventListener('pointerleave', gone);
      document.removeEventListener('fullscreenchange', fullscreen);
    };
  }, [hides, up]);

  // Hidden or risen: the keyboard reaching a key of the foot brings it up.
  useEffect(() => {
    if (!hides) return;
    const focused = (event: FocusEvent) => {
      if (pictureFull()) return;
      if (event.target instanceof Element && event.target.closest(FOOT_PARTS) !== null && event.target.matches(':focus-visible')) {
        byKeyboard.current = true;
        setFootUp(true);
      }
    };
    document.addEventListener('focusin', focused);
    return () => {
      document.removeEventListener('focusin', focused);
      setFootUp(false);
    };
  }, [hides]);

  // Where the pointer is, always: the dock's arrow turns HIDES on with the pointer already resting on it.
  useEffect(() => {
    const track = (event: PointerEvent) => {
      pointerY.current = event.clientY;
    };
    document.addEventListener('pointermove', track, { passive: true, capture: true });
    return () => document.removeEventListener('pointermove', track, { capture: true });
  }, []);

  if (!hides) return null;
  return <FootEdge />;
}

function FootEdge() {
  useEffect(() => {
    const edge = document.querySelector<HTMLElement>('[data-foot-edge]');
    if (edge === null) return;
    let timer = 0;
    const rise = () => {
      if (!pictureFull()) setFootUp(true);
    };
    const rest = (event: PointerEvent) => {
      window.clearTimeout(timer);
      // (In a game one aims along the edge: with a button down nothing rises, and it has to come to rest there.)
      if (event.pointerType === 'touch' || (siteLifted() && event.buttons !== 0)) return;
      timer = window.setTimeout(rise, FOOT_RISE_MS);
    };
    const along = (event: PointerEvent) => {
      if (siteLifted() && Math.abs(event.movementX) + Math.abs(event.movementY) > 2) rest(event);
    };
    const down = (event: PointerEvent) => {
      if (!siteLifted() || event.pointerType === 'touch') rise();
    };
    const left = () => window.clearTimeout(timer);
    edge.addEventListener('pointerenter', rest);
    edge.addEventListener('pointerleave', left);
    edge.addEventListener('pointermove', along);
    edge.addEventListener('pointerdown', down);
    edge.addEventListener('dragenter', rise);
    return () => {
      window.clearTimeout(timer);
      edge.removeEventListener('pointerenter', rest);
      edge.removeEventListener('pointerleave', left);
      edge.removeEventListener('pointermove', along);
      edge.removeEventListener('pointerdown', down);
      edge.removeEventListener('dragenter', rise);
    };
  }, []);
  return <div aria-hidden="true" className="foot-edge fixed inset-x-0 bottom-0 z-popout h-1.5" data-foot-edge />;
}
