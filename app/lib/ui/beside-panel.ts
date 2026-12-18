'use client';

import { useEffect } from 'react';
import { clearMainKeys } from './clear-main-keys';
import { subscribeToPlace } from './side-panel-place';
import {
  defaultRect,
  handMoving,
  layoutReady,
  liveWindow,
  setWindowRect,
  subscribeToWindowLayout,
  windowLayoutState,
  type WindowRect,
  type WindowSize,
} from './window-layout';

/**
 * The side panel's windows (MUSIC, QUEUE, HISTORY, DOWNLOADS) open beside the panel, never over it, so the key that opened
 * one stays in sight and can be pressed again to shut it (R1204-04; DOWNLOADS' drive run 7 found QUEUE, HISTORY and
 * DOWNLOADS covering their own key). The DESK has done this since 2026-11-21 (`DeskWindow.tsx`, `deskFitRect`).
 *
 * Only a window nobody has put anywhere moves: one still in the corner the layout store gives it (`defaultRect`), or still
 * where this last set it down. Once the reader drags or resizes it, it stays where they put it.
 */

const GAP = 8;
const FIT_KEY = 'debaser.beside-panel.v1';

export type BesideSpec = { min: WindowSize; size: WindowSize; dock?: 'top' | 'bottom' };

function sameRect(a: WindowRect, b: WindowRect): boolean {
  return Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2 && Math.abs(a.w - b.w) < 2 && Math.abs(a.h - b.h) < 2;
}

/**
 * Where a window at `current` goes so it ends just left of the panel: as wide as it was, or narrower (never below `minW`) when
 * that is all the room left of the panel. With no room even at `minW` it goes to the left edge. Pure, so a check can ask it.
 */
export function besidePanelRect(current: WindowRect, panelLeft: number, minW: number): WindowRect {
  const room = panelLeft - 2 * GAP;
  const w = room >= minW ? Math.min(current.w, room) : current.w;
  return { x: Math.max(0, Math.round(panelLeft - GAP - w)), y: current.y, w, h: current.h };
}

/**
 * The same, with the panel anywhere (PANEL-1: it can be stuck to either edge of the window or float): a panel in the left half of the
 * screen has its windows on its right, any other on its left, as they always were. `viewportW` bounds the right-hand side.
 */
export function besidePanelBox(current: WindowRect, panel: { left: number; right: number }, viewportW: number, minW: number): WindowRect {
  if ((panel.left + panel.right) / 2 >= viewportW / 2) return besidePanelRect(current, panel.left, minW);
  const room = viewportW - panel.right - 2 * GAP;
  const w = room >= minW ? Math.min(current.w, room) : current.w;
  const x = Math.max(0, Math.min(Math.round(panel.right + GAP), viewportW - w));
  return { x, y: current.y, w, h: current.h };
}

function isRect(value: unknown): value is WindowRect {
  if (typeof value !== 'object' || value === null) return false;
  const rect = value as Record<string, unknown>;
  return [rect.x, rect.y, rect.w, rect.h].every((n) => typeof n === 'number');
}

/** Where this last set each window down; a kept entry that is not a box is left out. */
function readFits(): Record<string, WindowRect> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(FIT_KEY) ?? '{}');
    if (typeof parsed !== 'object' || parsed === null) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, rect]) => isRect(rect))) as Record<string, WindowRect>;
  } catch {
    return {};
  }
}

function keepFit(id: string, rect: WindowRect): void {
  try {
    window.localStorage.setItem(FIT_KEY, JSON.stringify({ ...readFits(), [id]: rect }));
  } catch {
    // Without storage it fits this visit only.
  }
}

/** Keeps the open window `id` beside the side panel until the reader moves it (see above). `spec` is the one it opens with. */
export function useBesidePanel(id: string, spec: BesideSpec, open: boolean): void {
  const { min: { w: minW, h: minH }, size: { w: sizeW, h: sizeH }, dock = 'top' } = spec;
  useEffect(() => {
    const min = { w: minW, h: minH };
    const size = { w: sizeW, h: sizeH };
    if (!open) return;
    let frame = 0;
    const fit = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!layoutReady() || handMoving()) return;
        const live = liveWindow(id);
        if (live === undefined || !live.open || live.restore !== null) return;
        const { viewport, top } = windowLayoutState();
        const corner = defaultRect({ min, size, dock }, viewport, top);
        const last = readFits()[id];
        if (!sameRect(live.rect, corner) && (last === undefined || !sameRect(live.rect, last))) return;
        const panel = document.querySelector<HTMLElement>('[data-side-panel]')?.getBoundingClientRect();
        if (panel === undefined || panel.width === 0) return;
        // A panel being carried has not landed: its windows wait for it.
        if (document.querySelector('[data-side-panel][data-lifted]') !== null) return;
        const rect = besidePanelBox(live.rect, panel, window.innerWidth, min.w);
        if (!sameRect(live.rect, rect)) setWindowRect(id, rect);
        // Never over the page's own main keys (+ NEW POST): it hops clear of them, as the DESK does, never higher than it
        // opened (R1204-05).
        clearMainKeys(id, rect.y);
        const placed = liveWindow(id)?.rect;
        if (placed !== undefined) keepFit(id, placed);
      });
    };
    fit();
    const stop = subscribeToWindowLayout(fit);
    // Again when the panel lands somewhere else (it was moved, or folded, or the screen changed under it).
    const stopPlace = subscribeToPlace(fit);
    window.addEventListener('resize', fit);
    return () => {
      window.cancelAnimationFrame(frame);
      stop();
      stopPlace();
      window.removeEventListener('resize', fit);
    };
  }, [id, open, minW, minH, sizeW, sizeH, dock]);
}
