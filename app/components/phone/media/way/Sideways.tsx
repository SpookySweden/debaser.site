'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { edgeSwipeBlocked } from '../../edge-swipe';

/** What lies to one side: its name, and how to go there. `go` null: there is nothing more that way. */
export type Aside = { name: string; go: (() => void) | null };
/** 1: what comes after (the finger goes to the left), -1: what was before. */
export type Way = 1 | -1;

/** The phone's own back begins at the very edge: what starts there is never ours. */
const EDGE_PX = 32;
const DECIDE_PX = 10;
/** Let go past this much of the width, or flicked, and it turns. */
const SHARE = 0.25;
const FLICK_SPEED = 0.5;
const MIN_FLICK_PX = 40;
const SETTLE_MS = 180;

/**
 * A finger going sideways over `slides` takes it along, and the name of what lies there comes in from the side; let go far enough, and
 * it is there. Never where something scrolls sideways itself, in a text field, on a slider, or from the edge of the screen. `within`:
 * the part of the page that listens; `but` is left alone.
 */
export default function Sideways({ slides, within, but, aim }: { slides: RefObject<HTMLElement | null>; within: string; but?: string; aim: (way: Way) => Aside | null }) {
  const card = useRef<HTMLParagraphElement>(null);
  const aimed = useRef(aim);
  useEffect(() => {
    aimed.current = aim;
  });
  useEffect(() => {
    const ground = slides.current?.closest<HTMLElement>(within);
    if (ground === null || ground === undefined) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let start: { x: number; y: number; t: number } | null = null;
    let way: Way | null = null;
    let aside: Aside | null = null;
    let across = 0;
    let timer: number | undefined;

    const put = (x: number, settles: boolean) => {
      const each = slides.current;
      if (each === null) return;
      each.style.transition = settles ? `transform ${SETTLE_MS}ms ease-out` : 'none';
      // (At rest without any: it must not hold what is fixed inside it.)
      each.style.transform = x === 0 && !settles ? '' : `translateX(${x}px)`;
      window.clearTimeout(timer);
      if (settles)
        timer = window.setTimeout(() => {
          each.style.transition = '';
          each.style.transform = '';
        }, SETTLE_MS + 40);
    };
    const hide = () => {
      if (card.current !== null) card.current.hidden = true;
      way = null;
      aside = null;
    };
    const width = () => ground.clientWidth;
    const far = () => Math.abs(across) >= width() * SHARE;

    // What was touched may be gone before the finger is (a list that arrives): what the finger does is told to it alone, so it is asked.
    let held: EventTarget | null = null;
    const listen = (to: EventTarget | null) => {
      for (const [type, heard] of [['touchmove', onMove], ['touchend', onEnd], ['touchcancel', onCancel]] as const) {
        held?.removeEventListener(type, heard as EventListener);
        to?.addEventListener(type, heard as EventListener, { passive: true });
      }
      held = to;
    };

    const onStart = (event: TouchEvent) => {
      if (way !== null) {
        put(0, !still.matches);
        hide();
      }
      start = null;
      across = 0;
      if (event.touches.length !== 1) return;
      const { clientX: x, clientY: y } = event.touches[0];
      if (x < EDGE_PX || x > window.innerWidth - EDGE_PX) return;
      const on = event.target instanceof Element ? event.target : null;
      // (A list to choose from opens at a touch only: a finger may pass over it.)
      if ((but !== undefined && on?.closest(but)) || edgeSwipeBlocked(on instanceof HTMLSelectElement ? on.parentElement : on)) return;
      start = { x, y, t: event.timeStamp };
      listen(event.target);
    };
    const onMove = (event: TouchEvent) => {
      if (start === null || event.touches.length !== 1) return;
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;
      if (way === null) {
        if (Math.abs(dy) > DECIDE_PX && Math.abs(dy) >= Math.abs(dx)) {
          start = null;
          return;
        }
        if (Math.abs(dx) < DECIDE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      }
      const to: Way = dx < 0 ? 1 : -1;
      if (to !== way) {
        aside = aimed.current(to);
        if (aside === null) {
          start = null;
          return;
        }
        way = to;
        if (card.current !== null) {
          card.current.textContent = aside.name;
          card.current.dataset.way = to === 1 ? 'after' : 'before';
          card.current.hidden = false;
        }
      }
      // (Where there is nothing more it gives a little, and no further.)
      across = aside?.go === null ? dx * 0.3 : dx;
      if (!still.matches) put(across, false);
      if (card.current !== null) {
        const room = card.current.offsetWidth;
        const shown = Math.min(room, Math.abs(dx));
        card.current.style.transform = still.matches ? 'none' : `translateX(${way === 1 ? room - shown : shown - room}px)`;
        card.current.toggleAttribute('data-sure', aside?.go !== null && far());
      }
    };
    const onEnd = (event: TouchEvent) => {
      if (start === null || way === null) {
        start = null;
        return;
      }
      const speed = Math.abs(across) / Math.max(1, event.timeStamp - start.t);
      const going = aside?.go ?? null;
      const turns = going !== null && (far() || (speed >= FLICK_SPEED && Math.abs(across) >= MIN_FLICK_PX));
      const from = way * width() + across;
      start = null;
      hide();
      if (!turns) return put(0, !still.matches);
      going();
      if (still.matches) return;
      // The new one comes in from where it lay, at once (drawn first where it lay, then on its way).
      put(from, false);
      requestAnimationFrame(() => requestAnimationFrame(() => put(0, true)));
    };
    const onCancel = () => {
      start = null;
      if (way === null) return;
      hide();
      put(0, !still.matches);
    };
    // (`touch-action: pan-y` leaves what goes sideways to us, so nothing here holds up a scroll.)
    ground.addEventListener('touchstart', onStart, { passive: true });
    return () => {
      ground.removeEventListener('touchstart', onStart);
      listen(null);
      window.clearTimeout(timer);
    };
  }, [slides, within, but]);
  return <p ref={card} className="way-aside" hidden aria-hidden="true" />;
}

/** Nothing more that way. */
export const noMore = (way: Way): Aside => ({ name: way === 1 ? 'That was the last' : 'This is the first', go: null });
