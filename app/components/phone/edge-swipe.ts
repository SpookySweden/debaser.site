'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Back by a thumb from the left edge (R1205-28 push 2; Luke, 2026-12-05: "Phone swipe + desktop links"): a touch that
 * starts within EDGE_PX of the screen's left edge and moves right slides the screen with it; let go past a third of the
 * width (or flicked) and it does what the ◀ key does. The ◀ stays.
 *
 * Never started: on a sideways scroller (the MEDIA chips, the music tabs: anything that scrolls across), in a text field,
 * inside `[data-no-edge-swipe]`, or while a sheet or pop-up is open (`[aria-modal="true"]`: back closes that first, by
 * Android's own gesture or its CLOSE). A move that goes more up or down than across is a scroll and is left alone.
 * Under reduced motion nothing slides: past the line it simply goes back.
 */
export const EDGE_PX = 24;
/** How far across before it counts as a swipe rather than a tap or a scroll. */
const DECIDE_PX = 10;
/** Let go past this share of the width and it goes back. */
const COMMIT_SHARE = 1 / 3;
/** Or flicked: this fast (px per ms) and at least MIN_FLICK_PX across. */
const FLICK_SPEED = 0.6;
const MIN_FLICK_PX = 40;
const SETTLE_MS = 160;

/** A sheet or pop-up on the screen now. Hidden ones do not count: the loading gate stays in the page, unseen, under /m. */
function popUpShowing(): boolean {
  return [...document.querySelectorAll('[aria-modal="true"]')].some((each) => each.getClientRects().length > 0 && window.getComputedStyle(each).visibility !== 'hidden');
}

/** Whether `target` sits in something that scrolls across, a text field, a no-swipe area, or under an open sheet. */
export function edgeSwipeBlocked(target: Element | null): boolean {
  if (popUpShowing()) return true;
  if (target === null) return false;
  if (target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], [data-no-edge-swipe]') !== null) return true;
  for (let at: Element | null = target; at !== null; at = at.parentElement) {
    const { overflowX } = window.getComputedStyle(at);
    if ((overflowX === 'auto' || overflowX === 'scroll') && at.scrollWidth > at.clientWidth + 1) return true;
  }
  return false;
}

export function useEdgeSwipeBack(screen: RefObject<HTMLElement | null>, back: () => void) {
  // The latest `back`, so a render mid-swipe never takes the listeners away.
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  });
  useEffect(() => {
    const element = screen.current;
    if (element === null) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let start: { x: number; y: number; t: number } | null = null;
    let engaged = false;
    let dx = 0;
    let settleTimer: number | undefined;

    const reset = (animate: boolean) => {
      element.classList.remove('phone-swiping');
      if (animate && !reduced.matches) {
        element.classList.add('phone-swipe-settle');
        element.style.transform = '';
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => element.classList.remove('phone-swipe-settle'), SETTLE_MS + 40);
      } else {
        element.classList.remove('phone-swipe-settle');
        element.style.transform = '';
      }
      element.removeAttribute('data-edge-swipe');
    };

    const onStart = (event: TouchEvent) => {
      // A second finger mid-swipe ends it: settle back first, or nothing later would (the screen stayed shifted).
      if (engaged) reset(true);
      start = null;
      engaged = false;
      dx = 0;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (touch.clientX > EDGE_PX) return;
      if (edgeSwipeBlocked(event.target instanceof Element ? event.target : null)) return;
      start = { x: touch.clientX, y: touch.clientY, t: event.timeStamp };
    };

    const onMove = (event: TouchEvent) => {
      if (start === null || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const across = touch.clientX - start.x;
      const down = touch.clientY - start.y;
      if (!engaged) {
        if (Math.abs(down) > DECIDE_PX && Math.abs(down) >= Math.abs(across)) {
          start = null; // a scroll
          return;
        }
        if (across < DECIDE_PX || across < Math.abs(down) * 1.5) return;
        engaged = true;
        element.setAttribute('data-edge-swipe', 'moving');
        if (!reduced.matches) element.classList.add('phone-swiping');
      }
      // Ours now: the page neither scrolls nor hands the move to anything under the thumb.
      if (event.cancelable) event.preventDefault();
      dx = Math.max(0, across);
      if (!reduced.matches) element.style.transform = `translateX(${dx}px)`;
    };

    const onEnd = (event: TouchEvent) => {
      if (start === null || !engaged) {
        start = null;
        return;
      }
      const speed = dx / Math.max(1, event.timeStamp - start.t);
      const width = element.getBoundingClientRect().width || window.innerWidth;
      start = null;
      engaged = false;
      if (dx >= width * COMMIT_SHARE || (speed >= FLICK_SPEED && dx >= MIN_FLICK_PX)) {
        element.setAttribute('data-edge-swipe', 'back');
        if (reduced.matches) {
          reset(false);
          backRef.current();
          return;
        }
        element.classList.remove('phone-swiping');
        element.classList.add('phone-swipe-settle');
        element.style.transform = `translateX(${width}px)`;
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          backRef.current();
          // The same screen can stay mounted (back to the same address with other words): bring it in again.
          settleTimer = window.setTimeout(() => reset(false), 250);
        }, SETTLE_MS);
        return;
      }
      reset(true);
    };

    const onCancel = () => {
      start = null;
      if (engaged) reset(true);
      engaged = false;
    };

    // The whole page listens (a short screen leaves a strip below it that is not the screen); the screen is what slides.
    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd, { passive: true });
    document.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onCancel);
      window.clearTimeout(settleTimer);
      reset(false);
    };
  }, [screen]);
}
