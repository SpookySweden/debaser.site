'use client';

import { useLayoutEffect, type RefObject } from 'react';
import type { ClipRect } from '../../lib/ui/float-geometry';
import { boxOf, floatingState } from '../../lib/ui/floating-player';
import { footFloor, screenNow } from '../../lib/ui/use-float-frame';
import { placeKeys, placePage } from '../../lib/video-notes/places';

/** A box smaller than this is the little picture on a bar: no room is made under it. */
const SMALLEST_ROW_BOX = 280;

/** How far up the strips along the foot reach, the phone's own bar with them. */
function footNow(): number {
  let floor = footFloor();
  for (const foot of document.querySelectorAll('[data-disc-foot]:not([data-away])')) {
    const { top, height } = foot.getBoundingClientRect();
    if (height > 0) floor = Math.max(floor, window.innerHeight - top);
  }
  return Math.min(floor, window.innerHeight / 2);
}

/**
 * Keeps the keys beside the player and the page of notes in the free part of the screen. Written straight to the elements each
 * frame, as the player's own layer is (`FloatingPlayer.tsx`), because rows push a video about without anything scrolling.
 *
 * In a row of the page the row's box is given room at its foot for the keys, so they lie over nothing.
 */
export function usePlaces(keysRef: RefObject<HTMLElement | null>, pageRef: RefObject<HTMLElement | null>, id: string | null, open: boolean): void {
  useLayoutEffect(() => {
    let raf = 0;
    let roomed: HTMLElement | null = null;
    const giveRoom = (box: HTMLElement | null, height: number) => {
      if (roomed !== null && roomed !== box) roomed.style.removeProperty('margin-bottom');
      roomed = box;
      box?.style.setProperty('margin-bottom', `${height}px`);
    };
    const place = () => {
      const bar = keysRef.current;
      if (bar === null) return;
      const screen = screenNow();
      const floor = footNow();
      const size = { w: bar.offsetWidth, h: bar.offsetHeight };
      const layer = id === null ? null : document.querySelector<HTMLElement>('[data-floating-player]');
      const unseen = layer === null || id === null || layer.dataset.floatingTucked === 'true';
      const box = unseen || floatingState().floating ? undefined : boxOf(id);
      const held = box?.closest('[data-dock-window]') ?? null;
      const inPage = box !== undefined && held === null;
      giveRoom(inPage && box.offsetWidth >= SMALLEST_ROW_BOX ? box : null, size.h);
      const around: ClipRect | null = unseen ? null : (held ?? layer).getBoundingClientRect();
      // (Nothing on: the keys stand in the corner.)
      const at = placeKeys(around ?? { left: 0, right: 0, top: screen.h, bottom: screen.h }, size, screen, floor, inPage || around === null);
      bar.style.left = `${at.x}px`;
      bar.style.top = `${at.y}px`;
      // Under a player that is part of the page, the keys are too: the site's windows lie over both.
      bar.style.zIndex = inPage ? '1' : '';
      const sheet = pageRef.current;
      if (sheet === null) return;
      const taken = around === null ? null : { left: Math.min(around.left, at.x), top: Math.min(around.top, at.y), right: Math.max(around.right, at.x + size.w), bottom: Math.max(around.bottom, at.y + size.h) };
      const free = placePage(taken, screen, floor);
      sheet.style.left = `${free.x}px`;
      sheet.style.top = `${free.y}px`;
      sheet.style.width = `${free.w}px`;
      sheet.style.height = `${free.h}px`;
    };
    const tick = () => {
      place();
      raf = window.requestAnimationFrame(tick);
    };
    place();
    // Nothing on and nothing open: what stands in the corner moves only when the screen or its foot does.
    const slow = id === null && !open ? window.setInterval(place, 1000) : 0;
    if (slow === 0) raf = window.requestAnimationFrame(tick);
    return () => {
      window.clearInterval(slow);
      window.cancelAnimationFrame(raf);
      giveRoom(null, 0);
    };
  }, [keysRef, pageRef, id, open]);
}
