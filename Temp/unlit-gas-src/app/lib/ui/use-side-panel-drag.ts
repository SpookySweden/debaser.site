'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { footFloor } from './use-float-frame';
import { layoutTop, type WindowRect } from './window-layout';
import {
  DRAG_START,
  afterDrop,
  attachTarget,
  dropWhere,
  panelWidth,
  pulledIn,
  roomNow,
  type Kept,
  type Room,
  type Settled,
  type Where,
} from './side-panel-place';

/**
 * Picking the side panel up by its title line (PANEL-1). One drag, one pointer: it follows the pointer as a window of its own
 * (`position: fixed`, set straight on the element so the panel's contents do not re-render on every move), and while it travels the
 * places it could land light up: its own spot, and each edge of the window that has room for it. Let go and it lands where the
 * pointer is (`dropWhere`); Esc puts it back where it was. A press that does not travel `DRAG_START` pixels is not a drag.
 *
 * Reuses `window-layout.ts`'s pulling-in (`pulledIn` is its `clampOffset`'s sum for one box) and the floor the player bars
 * leave (`footFloor`); the windows' own drag stays theirs, because it moves boxes in the layout store, which would put this panel
 * in the account's saved layout (the brief keeps it in this browser).
 */

/** What lights up while the panel is carried: rects in screen pixels, measured once when the drag starts. */
export type Cues = { slot: WindowRect | null; left: WindowRect | null; right: WindowRect | null };
export type Lifting = { fromHome: boolean; hot: Where; cues: Cues };

type Drag = {
  pointerId: number;
  startX: number;
  startY: number;
  offX: number;
  offY: number;
  w: number;
  h: number;
  moved: boolean;
  fromHome: boolean;
  before: string;
  aside: HTMLElement;
  /** The title line holding the pointer: it stays mounted while the panel travels. */
  grip: HTMLElement;
  hot: Where | null;
  cues: Cues;
  frame: WindowRect | null;
  slot: WindowRect | null;
  room: Room | null;
  width: number;
};

const rectOf = (element: Element | null): WindowRect | null => {
  if (element === null) return null;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0 ? { x: box.left, y: box.top, w: box.width, h: box.height } : null;
};

/** The window the panel stands beside. */
export function frameBox(): WindowRect | null {
  return rectOf(document.querySelector('[data-site-window="frame"]'));
}

/** Its own spot: the right-hand strip of the row under the window's head, as wide as the panel. */
export function slotBox(): WindowRect | null {
  const row = rectOf(document.querySelector('[data-site-window="row"]'));
  if (row === null) return null;
  const w = panelWidth(window.innerWidth);
  return { x: row.x + row.w - w, y: row.y, w, h: row.h };
}

/** How far up and down the screen a floating panel may go: under the guest strip, above the player bars. */
export function floatLimits(): { top: number; floor: number } {
  return { top: layoutTop(), floor: window.innerHeight - footFloor() };
}

export function useSidePanelDrag(input: { settled: Settled; kept: Kept; apply: (result: { kept: Kept; homeOpen: boolean | null }) => void }) {
  const { settled, kept, apply } = input;
  const [lifting, setLifting] = useState<Lifting | null>(null);
  const drag = useRef<Drag | null>(null);
  const latest = useRef({ settled, kept, apply });
  useEffect(() => {
    latest.current = { settled, kept, apply };
  });

  const putDown = useCallback(() => {
    const held = drag.current;
    drag.current = null;
    if (held === null) return;
    held.aside.style.cssText = held.before;
    held.aside.removeAttribute('data-lifted');
    if (held.grip.hasPointerCapture(held.pointerId)) held.grip.releasePointerCapture(held.pointerId);
    setLifting(null);
  }, []);

  // Esc while it is carried puts it back where it was.
  const carrying = lifting !== null;
  useEffect(() => {
    if (!carrying) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      putDown();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [carrying, putDown]);

  useEffect(() => putDown, [putDown]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || drag.current !== null) return;
    const aside = event.currentTarget.closest<HTMLElement>('[data-side-panel]');
    if (aside === null) return;
    const box = aside.getBoundingClientRect();
    const room = roomNow();
    const frame = frameBox();
    const slot = slotBox();
    const width = panelWidth(window.innerWidth);
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offX: event.clientX - box.left,
      offY: event.clientY - box.top,
      w: box.width,
      h: box.height,
      moved: false,
      fromHome: latest.current.settled.where === 'home',
      before: aside.style.cssText,
      aside,
      grip: event.currentTarget,
      hot: null,
      cues: {
        slot,
        left: frame !== null && room?.left === true ? attachTarget(frame, 'left', width) : null,
        right: frame !== null && room?.right === true ? attachTarget(frame, 'right', width) : null,
      },
      frame,
      slot,
      room,
      width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const held = drag.current;
    if (held === null || held.pointerId !== event.pointerId) return;
    if (!held.moved && Math.hypot(event.clientX - held.startX, event.clientY - held.startY) < DRAG_START) return;
    const { top, floor } = floatLimits();
    const at = pulledIn({ x: event.clientX - held.offX, y: event.clientY - held.offY, w: held.w, h: held.h }, { w: window.innerWidth, h: window.innerHeight }, top, floor);
    const style = held.aside.style;
    style.position = 'fixed';
    style.left = `${at.x}px`;
    style.top = `${at.y}px`;
    style.width = `${at.w}px`;
    style.height = `${at.h}px`;
    style.right = 'auto';
    style.bottom = 'auto';
    style.zIndex = 'var(--z-index-panel-float)';
    held.aside.setAttribute('data-lifted', '');
    const hot = dropWhere({ pointer: { x: event.clientX, y: event.clientY }, slot: held.slot, frame: held.frame, room: held.room, width: held.width });
    if (!held.moved || hot !== held.hot) {
      held.hot = hot;
      held.moved = true;
      setLifting({ fromHome: held.fromHome, hot, cues: held.cues });
    }
  }, []);

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const held = drag.current;
      if (held === null || held.pointerId !== event.pointerId) return;
      if (!held.moved) {
        putDown();
        return;
      }
      const where = dropWhere({ pointer: { x: event.clientX, y: event.clientY }, slot: held.slot, frame: held.frame, room: held.room, width: held.width });
      const { top, floor } = floatLimits();
      const box = pulledIn({ x: event.clientX - held.offX, y: event.clientY - held.offY, w: held.w, h: held.h }, { w: window.innerWidth, h: window.innerHeight }, top, floor);
      putDown();
      const { kept: before, apply: land } = latest.current;
      land(afterDrop(before, where, where === 'floating' ? box : null, held.fromHome));
    },
    [putDown],
  );

  const onPointerCancel = useCallback(() => putDown(), [putDown]);

  return { lifting, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } };
}
