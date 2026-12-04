'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { STATUS_BAR, TITLE_BAR } from '../lib/ui/controls';
import { explainFrom, type Explanation } from '../lib/ui/explain';
import { useWindowDrag } from '../lib/ui/use-window-drag';
import { PHONE_BELOW, popoutMemory, rememberPopout, type ResizeEdges } from '../lib/ui/window-layout';
import { WindowKey, WindowKeys } from './WindowKey';

type PopoutWindowProps = {
  title: string;
  /** Optional right-hand title bar text, e.g. `[ COMPOSE ]`. */
  badge?: string;
  onClose: () => void;
  /**
   * Whether a click on the desktop behind the window dismisses it.
   *
   * **`true` for everything except a window holding unsaved work.** A composer or a picker is a thing you either
   * finish or abandon, and the backdrop click is the quick way out. The customiser is a *workbench*: a reader
   * mid-edit aiming at a control that happens to sit near the edge of the window would lose everything to one
   * stray click, and a mis-aimed press is not a decision to discard.
   *
   * The prop exists rather than the behaviour changing for every window, because a dialogue that *cannot* be
   * dismissed by clicking away is a worse dialogue - the reader has to find the `×`. So this is opt-out, and only
   * the window with something to lose opts out.
   */
  dismissOnBackdrop?: boolean;
  /** How to handle the window: the hover tip of its title line (it was a status line across the foot). */
  status?: string;
  /** Controls for the window's foot. The foot is drawn only when there are some. */
  actions?: ReactNode;
  /** Tailwind max-width class for the window itself. */
  maxWidth?: string;
  /** Background class for the window body (white for reading windows). */
  bodyClassName?: string;
  /** Extra classes on the window itself (a CYTUBE room's look and Black body, SPEC-cytube.md). */
  windowClassName?: string;
  /** The title line's ink instead of the accent ink (a room look's `text-room-title`). */
  titleInk?: string;
  /** What the `×` explains while EXPLAIN is on, when closing does more than put the window away (`../lib/ui/explain.ts`). */
  closeWords?: Explanation;
  /** In the middle of the screen rather than near the top. An auto margin, so a tall window still scrolls from its first line. */
  centred?: boolean;
  /**
   * The name its size and place are remembered under (`popoutMemory`), when the title changes from one opening to the next
   * (a name or a count in it) but the window is the same one. The title otherwise.
   */
  rememberAs?: string;
  children: ReactNode;
};

/** Smaller than this a pop-up's title and keys no longer fit (a resize stops here). */
export const POPOUT_MIN = { w: 280, h: 160 };
/** What a remembered or resized pop-up leaves free around it: the backdrop's padding and a margin to grab it back by. */
const POPOUT_ROOM = 32;

/** Its eight grips, as a docked window has (`DockWindow`'s GRIPS): four edges, four corners. Desktop only. */
export const POPOUT_GRIPS: { edges: ResizeEdges; name: string; className: string }[] = [
  { edges: { top: true }, name: 'top', className: '-top-1 left-2 right-2 h-2 cursor-ns-resize' },
  { edges: { bottom: true }, name: 'bottom', className: '-bottom-1 left-2 right-2 h-2 cursor-ns-resize' },
  { edges: { left: true }, name: 'left', className: '-left-1 top-2 bottom-2 w-2 cursor-ew-resize' },
  { edges: { right: true }, name: 'right', className: '-right-1 top-2 bottom-2 w-2 cursor-ew-resize' },
  { edges: { top: true, left: true }, name: 'top-left', className: '-top-1 -left-1 h-3 w-3 cursor-nwse-resize' },
  { edges: { bottom: true, right: true }, name: 'bottom-right', className: '-bottom-1 -right-1 h-3 w-3 cursor-nwse-resize' },
  { edges: { top: true, right: true }, name: 'top-right', className: '-top-1 -right-1 h-3 w-3 cursor-nesw-resize' },
  { edges: { bottom: true, left: true }, name: 'bottom-left', className: '-bottom-1 -left-1 h-3 w-3 cursor-nesw-resize' },
];

type Size = { w: number | null; h: number | null };
type Box = { left: number; top: number; w: number; h: number };

/**
 * The drag offset that puts a pop-up's box at `box`. It opens centred across (the backdrop's `justify-center`) and either
 * centred down (`centred`) or at a fixed top, so the offset is where the box is less where that box would open.
 * `anchor` is that opening point, worked out from where the window stood when the resize began.
 */
export function offsetForBox(box: Box, anchor: { x: number; y: number }, centred: boolean): { x: number; y: number } {
  return { x: Math.round(box.left + box.w / 2 - anchor.x), y: Math.round(centred ? box.top + box.h / 2 - anchor.y : box.top - anchor.y) };
}

/** One resize step: the box the grip's edges make of `start` moved by `dx`/`dy`, kept above the minimum and on screen. */
export function resizeBox(start: Box, edges: ResizeEdges, dx: number, dy: number, screen: { w: number; h: number }): Box {
  const maxW = Math.max(POPOUT_MIN.w, screen.w - POPOUT_ROOM);
  const maxH = Math.max(POPOUT_MIN.h, screen.h - POPOUT_ROOM);
  let { left, top, w, h } = start;
  if (edges.right) w = Math.min(maxW, Math.max(POPOUT_MIN.w, start.w + dx));
  if (edges.left) {
    w = Math.min(maxW, Math.max(POPOUT_MIN.w, start.w - dx));
    left = start.left + start.w - w;
  }
  if (edges.bottom) h = Math.min(maxH, Math.max(POPOUT_MIN.h, start.h + dy));
  if (edges.top) {
    h = Math.min(maxH, Math.max(POPOUT_MIN.h, start.h - dy));
    top = start.top + start.h - h;
  }
  return { left, top, w: Math.round(w), h: Math.round(h) };
}

/**
 * The shared Win95 pop-up window shell.
 *
 * It renders through a portal into `<body>`, so a pop-up is never part of the
 * page that opened it: it cannot reflow the page, cannot be clipped by a panel,
 * and cannot be scrolled by whatever container the trigger happened to sit in.
 * The page underneath stays a read-only surface.
 *
 * ESC, a click on the desktop behind it, the `×` or `[ CLOSE ]` all dismiss it,
 * and the title bar drags.
 */
export default function PopoutWindow({
  title,
  badge,
  onClose,
  status,
  actions,
  maxWidth = 'max-w-2xl',
  bodyClassName = 'bg-sun-pale',
  windowClassName = '',
  titleInk,
  dismissOnBackdrop = true,
  centred = false,
  closeWords,
  rememberAs,
  children,
}: PopoutWindowProps) {
  const titleId = useId();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const name = rememberAs ?? title;
  // The size it was resized to (`null`: as it comes). The ref is the same size for the drag's end, which saves both; it is
  // written only where the size is set (`applySize`), never while drawing.
  const [size, setSize] = useState<Size>({ w: null, h: null });
  const sizeRef = useRef<Size>({ w: null, h: null });
  const applySize = (next: Size) => {
    sizeRef.current = next;
    setSize(next);
  };
  const { offset, setOffset, dragHandlers } = useWindowDrag((moved) => rememberPopout(name, { ...moved, ...sizeRef.current }));
  // `last`: what the grip last drew; null until the pointer has moved, so a press that never moved changes and saves nothing.
  const resizing = useRef<{
    pointerId: number;
    edges: ResizeEdges;
    x: number;
    y: number;
    start: Box;
    anchor: { x: number; y: number };
    last: { size: Size; offset: { x: number; y: number } } | null;
  } | null>(null);

  /** The box a grip at the pointer makes, and the offset that draws it there. */
  function resizedAt(event: ReactPointerEvent<HTMLDivElement>) {
    const r = resizing.current;
    if (r === null || r.pointerId !== event.pointerId) return null;
    const box = resizeBox(r.start, r.edges, event.clientX - r.x, event.clientY - r.y, { w: window.innerWidth, h: window.innerHeight });
    const was = sizeRef.current;
    const next: Size = {
      w: r.edges.left === true || r.edges.right === true ? box.w : was.w,
      h: r.edges.top === true || r.edges.bottom === true ? box.h : was.h,
    };
    return { size: next, offset: offsetForBox(box, r.anchor, centred) };
  }

  function onGripDown(event: ReactPointerEvent<HTMLDivElement>, edges: ResizeEdges) {
    const node = windowRef.current;
    if (event.button !== 0 || node === null) return;
    event.stopPropagation();
    const rect = node.getBoundingClientRect();
    const start = { left: rect.left, top: rect.top, w: rect.width, h: rect.height };
    const anchor = { x: start.left + start.w / 2 - offset.x, y: centred ? start.top + start.h / 2 - offset.y : start.top - offset.y };
    resizing.current = { pointerId: event.pointerId, edges, x: event.clientX, y: event.clientY, start, anchor, last: null };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onGripMove(event: ReactPointerEvent<HTMLDivElement>) {
    const r = resizing.current;
    if (r === null || r.pointerId !== event.pointerId || (event.clientX === r.x && event.clientY === r.y && r.last === null)) return;
    const step = resizedAt(event);
    if (step === null) return;
    r.last = step;
    applySize(step.size);
    setOffset(step.offset);
  }

  /**
   * The grip let go: the box where the pointer ended is drawn and remembered. A cancelled press (a system gesture) keeps what
   * the last move drew and never reads the cancel's own position, which some browsers report as 0, 0. A press that never
   * moved changes nothing, so a click on an edge does not pin the pop-up's size.
   */
  function endGrip(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const r = resizing.current;
    if (r === null || r.pointerId !== event.pointerId) return;
    const moved = event.clientX !== r.x || event.clientY !== r.y;
    const step = cancelled || !moved ? r.last : resizedAt(event);
    resizing.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (step === null) return;
    applySize(step.size);
    setOffset(step.offset);
    rememberPopout(name, { ...step.offset, ...step.size });
  }

  // The portal target is only available in the browser. The window also takes focus as it opens: a
  // dialogue nobody is standing in lets a keyboard user tab straight into the page behind it, which
  // is the page the dialogue is covering.
  // It opens where and as big as it was left last time on this screen shape (R1202-12 step 3), read once as it opens; a
  // phone-width pop-up fills the width and remembers nothing.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const memory = window.innerWidth < PHONE_BELOW ? undefined : popoutMemory(name);
      if (memory !== undefined) {
        // Between the smallest a grip makes and what this screen has room for: a damaged row can't open it 1 pixel wide.
        const fit = (n: number | null, min: number, room: number) => (n === null ? null : Math.max(min, Math.min(n, Math.max(min, room - POPOUT_ROOM))));
        applySize({ w: fit(memory.w, POPOUT_MIN.w, window.innerWidth), h: fit(memory.h, POPOUT_MIN.h, window.innerHeight) });
        setOffset({ x: memory.x, y: memory.y });
      }
      setHost(document.body);
    });

    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening, under the name it opened with
  }, []);

  // A place remembered on a bigger screen could leave the title line out of reach: once it is drawn, pull it back on screen.
  useEffect(() => {
    if (host === null) return;
    const frame = window.requestAnimationFrame(() => {
      const node = windowRef.current;
      if (node === null) return;
      const box = node.getBoundingClientRect();
      const reach = 48;
      const dx = box.left > window.innerWidth - reach ? window.innerWidth - reach - box.left : box.right < reach ? reach - box.right : 0;
      const dy = box.top < 0 ? -box.top : box.top > window.innerHeight - reach ? window.innerHeight - reach - box.top : 0;
      if (dx !== 0 || dy !== 0) setOffset({ x: offset.x + dx, y: offset.y + dy });
    });
    return () => window.cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it is first drawn
  }, [host]);

  // After the window exists, which is not yet when the host is set. A field inside that asked for focus keeps it.
  useEffect(() => {
    const node = windowRef.current;
    if (host !== null && node !== null && !node.contains(document.activeElement)) node.focus();
  }, [host]);

  // ESC closes the window.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (host === null) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-popout flex items-start justify-center overflow-y-auto bg-hardware/60 p-4 sm:p-8"
      onMouseDown={dismissOnBackdrop ? onClose : undefined}
    >
      <div
        ref={windowRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        // A CONSTITUTION's whole-window material reaches it (`app/theme/constitution.css`).
        data-surface="window"
        onMouseDown={(event) => event.stopPropagation()}
        data-popout-window={name}
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px)`,
          // Resized: its own size over the caller's width class (`maxWidth`) and the body's 70vh cap.
          ...(size.w === null ? {} : { width: size.w, maxWidth: 'none' }),
          ...(size.h === null ? {} : { height: size.h }),
        }}
        className={`${centred ? 'my-auto' : 'mt-6'} relative flex w-full ${maxWidth} flex-col frame bg-sun-pale outline-none ${windowClassName}`}
      >
        {/* The grips: drag an edge or a corner to resize. Remembered with its place (`rememberPopout`). Not on a phone. */}
        {POPOUT_GRIPS.map((grip) => (
          <div
            key={grip.name}
            aria-hidden="true"
            data-popout-grip={grip.name}
            className={`absolute touch-none max-sm:hidden ${grip.className}`}
            onPointerDown={(event) => onGripDown(event, grip.edges)}
            onPointerMove={onGripMove}
            onPointerUp={(event) => endGrip(event, false)}
            onPointerCancel={(event) => endGrip(event, true)}
          />
        ))}
        {/* Draggable title bar */}
        <div
          {...dragHandlers}
          className={`${titleInk === undefined ? TITLE_BAR : `title-line ${titleInk}`} touch-none cursor-move select-none`}
          title={status}
        >
          <span id={titleId} className="truncate">
            {title}
          </span>
          <span className="flex items-center gap-2">
            {badge === undefined ? null : <span>{badge}</span>}
            <WindowKeys>
              <WindowKey
                mark="close"
                onClick={onClose}
                aria-label="Close window"
                {...explainFrom(closeWords ?? { what: `Closes the ${title} window.`, why: dismissOnBackdrop ? 'Back to the page behind it. Esc, or a click outside the window, does the same.' : 'Back to the page behind it. Esc does the same.' })}
              />
            </WindowKeys>
          </span>
        </div>

        {/* Window body */}
        <div
          className={`${size.h === null ? 'max-h-[70vh]' : 'min-h-0 flex-1'} overflow-y-auto p-3 ${bodyClassName}`}
        >
          {children}
        </div>

        {/* The foot: the caller's own controls, when it has any. The how-to line it used to carry is the
            title line's tip, and the close key is the `×` in the title. */}
        {actions === undefined || actions === null ? null : (
          <div className={STATUS_BAR}>
            <span className="ml-auto flex items-center gap-2">{actions}</span>
          </div>
        )}
      </div>
    </div>,
    host,
  );
}
