'use client';

import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  /** Where the last move put it, for `onDragEnd` (the state is a render behind the pointer). */
  at: { x: number; y: number };
};

export type WindowDragHandlers = {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
};

/**
 * Title-bar drag behaviour shared by the Win95-style pop-up windows
 * (comment windows and the tag creator).
 */
export function useWindowDrag(onDragEnd?: (offset: { x: number; y: number }) => void): {
  offset: { x: number; y: number };
  setOffset: (offset: { x: number; y: number }) => void;
  dragHandlers: WindowDragHandlers;
} {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<DragState | null>(null);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      at: offset,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag === null || drag.pointerId !== event.pointerId) return;

    const next = { x: drag.originX + (event.clientX - drag.startX), y: drag.originY + (event.clientY - drag.startY) };
    drag.at = next;
    setOffset(next);
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag === null) return;

    dragRef.current = null;
    // A press that never moved is not a move to remember (a click on the title line).
    if (drag.at.x !== drag.originX || drag.at.y !== drag.originY) onDragEnd?.(drag.at);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return {
    offset,
    setOffset,
    dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
