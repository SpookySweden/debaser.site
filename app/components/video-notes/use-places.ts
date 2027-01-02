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

type Place = {
  /** What the player stands in: its keys are there too. */
  around: HTMLElement | null;
  /** The row's box it lies in when it is part of the page. */
  row: HTMLElement | null;
  /** The picture of a room's window: the chat beside it may be covered while one writes. */
  picture: HTMLElement | null;
};

/** Nulls while it is out of sight. */
function whereItIs(id: string | null, inRoom: boolean): Place {
  const nowhere: Place = { around: null, row: null, picture: null };
  if (id === null) return nowhere;
  if (inRoom) {
    const picture = document.querySelector<HTMLElement>('[data-room-picture]');
    if (picture?.dataset.roomPicture === 'floating') return { ...nowhere, around: picture };
    const held = picture?.closest<HTMLElement>('[data-dock-window]') ?? null;
    return held === null || held.dataset.minimized === 'true' ? nowhere : { around: held, row: null, picture };
  }
  const layer = document.querySelector<HTMLElement>('[data-floating-player]');
  if (layer === null || layer.dataset.floatingTucked === 'true') return nowhere;
  const box = floatingState().floating ? undefined : boxOf(id);
  if (box === undefined) return { ...nowhere, around: layer };
  const held = box.closest<HTMLElement>('[data-dock-window]');
  return held !== null ? { ...nowhere, around: held } : { around: layer, row: box, picture: null };
}

/** Where the picture is, for the sheet over it: what clips it, and the frame it lies in. Null while it is out of sight. */
export function pictureIn(id: string, inRoom: boolean): { outer: HTMLElement; frame: HTMLElement; inPage: boolean } | null {
  const { around, row } = whereItIs(id, inRoom);
  if (around === null) return null;
  if (inRoom) {
    const frame = document.querySelector<HTMLElement>('[data-room-picture] :is([data-watch-video], [data-watch-embed])');
    return frame === null ? null : { outer: frame, frame, inPage: false };
  }
  const outer = document.querySelector<HTMLElement>('[data-floating-player]');
  const frame = outer?.querySelector<HTMLElement>('iframe, video') ?? null;
  return outer === null || frame === null ? null : { outer, frame, inPage: row !== null };
}

/**
 * Keeps the keys beside the player and the page of notes in the free part of the screen. Written straight to the elements each
 * frame, as the player's own layer is (`FloatingPlayer.tsx`), because rows push a video about without anything scrolling.
 *
 * In a row of the page the row's box is given room at its foot for the keys, so they lie over nothing: from the start, so that
 * nothing moves when they come. Until the video has begun (`begun`) they stand in the corner.
 */
export function usePlaces(keysRef: RefObject<HTMLElement | null>, moreRef: RefObject<HTMLElement | null>, pageRef: RefObject<HTMLElement | null>, id: string | null, inRoom: boolean, begun: boolean, open: boolean): void {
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
      const { around: stands, row, picture } = whereItIs(id, inRoom);
      const inPage = row !== null;
      giveRoom(inPage && row.offsetWidth >= SMALLEST_ROW_BOX ? row : null, size.h);
      const around: ClipRect | null = stands?.getBoundingClientRect() ?? null;
      // (Nothing on, or out of sight: the keys stand in the corner.)
      const beside = begun ? around : null;
      const at = placeKeys(beside ?? { left: 0, right: 0, top: screen.h, bottom: screen.h }, size, screen, floor, inPage || beside === null);
      bar.style.left = `${at.x}px`;
      bar.style.top = `${at.y}px`;
      // Under a player that is part of the page, the keys are too: the site's windows lie over both.
      bar.style.zIndex = inPage && begun ? '1' : '';
      // The second row of keys, which comes and goes: under the first or over it, never where the player is, and it moves nothing.
      const more = moreRef.current;
      if (more !== null) {
        const under = at.y + size.h;
        const free = under + more.offsetHeight <= screen.h - floor && (beside === null || under >= beside.bottom || at.x >= beside.right || at.x + more.offsetWidth <= beside.left);
        more.style.left = `${Math.max(0, Math.min(at.x, screen.w - more.offsetWidth))}px`;
        more.style.top = `${free ? under : at.y - more.offsetHeight}px`;
        more.style.zIndex = bar.style.zIndex;
      }
      const sheet = pageRef.current;
      if (sheet === null) return;
      const clear = picture?.getBoundingClientRect() ?? around;
      const taken = clear === null || beside === null ? clear : { left: Math.min(clear.left, at.x), top: Math.min(clear.top, at.y), right: Math.max(clear.right, at.x + size.w), bottom: Math.max(clear.bottom, at.y + size.h) };
      const free = placePage(taken, screen, floor, picture === null ? undefined : taken?.top);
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
  }, [keysRef, moreRef, pageRef, id, inRoom, begun, open]);
}
