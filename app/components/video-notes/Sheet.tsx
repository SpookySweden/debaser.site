'use client';

import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { INKS, paint, withPoint, type Drawing, type Stroke } from '../../lib/video-notes/drawing';
import { fitShape, WIDE } from '../../lib/watch/video-shape';
import { pictureIn } from './use-places';

export const inkColours = () => INKS.map(({ dye }) => getComputedStyle(document.documentElement).getPropertyValue(dye).trim());

/** How wide the picture is for how tall: a file says it itself, an outside player is 16:9. */
const shapeOf = (frame: HTMLElement) => (frame instanceof HTMLVideoElement && frame.videoWidth > 0 ? frame.videoWidth / frame.videoHeight : WIDE);

/** The line under the hand now, and the shape of the picture it is drawn on. */
export type Line = { pointer: number; stroke: Stroke; shape: number };

/**
 * A clear sheet exactly over the picture, wherever the player goes and whatever its size. It takes touches only while one draws
 * (`strokes` is not null); else it only shows (`shown`). Nothing can be drawn into an outside player's frame, so it lies over it.
 *
 * It lies there as long as a video is on, empty and let through, and DRAW only makes it take touches: a sheet that had to come first
 * was too late for a quick hand. The touch went to the outside player's frame, and the browser took the swipe for its own way back.
 */
export default function Sheet({ canvasRef, lineRef, id, inRoom, shown, strokes, ink, onStroke, onUndo, onCancel }: { canvasRef: RefObject<HTMLCanvasElement | null>; lineRef: RefObject<Line | null>; id: string; inRoom: boolean; shown: readonly Drawing[]; strokes: readonly Stroke[] | null; ink: number; onStroke: (stroke: Stroke, shape: number) => void; onUndo: () => void; onCancel: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  const shape = useRef(WIDE);
  const drawing = strokes !== null;

  useLayoutEffect(() => {
    let raf = 0;
    let done = '';
    const colours = inkColours();
    const place = () => {
      raf = window.requestAnimationFrame(place);
      const outer = sheet.current;
      const inner = canvasRef.current;
      const at = pictureIn(id, inRoom);
      if (outer === null || inner === null) return;
      outer.style.visibility = at === null ? 'hidden' : '';
      if (at === null) return;
      const around = at.outer.getBoundingClientRect();
      const frame = at.frame.getBoundingClientRect();
      Object.assign(outer.style, { left: `${around.left}px`, top: `${around.top}px`, width: `${around.width}px`, height: `${around.height}px`, clipPath: at.outer.style.clipPath || 'none', zIndex: at.inPage ? '1' : '' });
      const { clientWidth: w, clientHeight: h } = at.frame;
      Object.assign(inner.style, { left: `${frame.left + at.frame.clientLeft - around.left}px`, top: `${frame.top + at.frame.clientTop - around.top}px`, width: `${w}px`, height: `${h}px` });
      shape.current = shapeOf(at.frame);
      // Painted again only when there is something new, or another size to paint it in.
      const state = `${w} ${h} ${window.devicePixelRatio} ${shape.current} ${lineRef.current?.stroke.points.length ?? 0}`;
      if (state === done) return;
      done = state;
      inner.width = Math.round(w * window.devicePixelRatio);
      inner.height = Math.round(h * window.devicePixelRatio);
      const context = inner.getContext('2d');
      if (context === null) return;
      context.scale(window.devicePixelRatio, window.devicePixelRatio);
      for (const each of shown) paint(context, w, h, each, colours);
      if (strokes !== null) paint(context, w, h, { shape: shape.current, strokes: lineRef.current === null ? [...strokes] : [...strokes, lineRef.current.stroke] }, colours);
    };
    place();
    return () => window.cancelAnimationFrame(raf);
  }, [canvasRef, lineRef, id, inRoom, shown, strokes]);

  useLayoutEffect(() => {
    if (drawing) canvasRef.current?.focus({ preventScroll: true });
  }, [canvasRef, drawing]);

  // A touch that lands on it is the sheet's alone: no scrolling, no swiping back, nothing of it for what lies beneath.
  useLayoutEffect(() => {
    const element = canvasRef.current;
    if (element === null) return;
    const ours = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    };
    for (const type of ['touchstart', 'touchmove'] as const) element.addEventListener(type, ours, { passive: false });
    return () => {
      for (const type of ['touchstart', 'touchmove'] as const) element.removeEventListener(type, ours);
    };
  }, [canvasRef]);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const held = lineRef.current;
    if (held === null || held.pointer !== event.pointerId) return;
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const picture = fitShape(width, height, shape.current);
    const words = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of words.length > 0 ? words : [event.nativeEvent]) held.stroke = withPoint(held.stroke, (each.clientX - left - picture.left) / picture.w, (each.clientY - top - picture.top) / picture.h);
  };
  const lift = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const held = lineRef.current;
    if (held === null || held.pointer !== event.pointerId) return;
    lineRef.current = null;
    onStroke(held.stroke, held.shape);
  };

  return (
    <div ref={sheet} className="pointer-events-none fixed z-float overflow-hidden" data-video-notes-sheet={drawing ? 'drawing' : shown.length > 0 ? 'shown' : 'empty'} data-no-edge-swipe>
      <canvas
        ref={canvasRef}
        tabIndex={-1}
        aria-hidden={!drawing && shown.length === 0}
        aria-label={drawing ? 'The picture, to draw on with a finger, a pen or the mouse' : 'Your drawing on this picture'}
        className={`absolute touch-none overscroll-none outline-none ${drawing ? 'pointer-events-auto cursor-crosshair' : ''}`}
        onPointerDown={(event) => {
          if (!drawing || lineRef.current !== null || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          lineRef.current = { pointer: event.pointerId, stroke: { ink, points: [] }, shape: shape.current };
          point(event);
        }}
        onPointerMove={point}
        onPointerUp={lift}
        onPointerCancel={lift}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel();
          else if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) onUndo();
          else return;
          event.preventDefault();
          event.stopPropagation();
        }}
      />
    </div>
  );
}
