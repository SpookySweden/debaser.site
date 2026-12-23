'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useEdgeReserve } from '../lib/ui/use-edge-reserve';
import {
  barFloatState,
  chooseFirstPlace,
  firstPlace,
  fitPlace,
  FLOAT_DEFAULT_W,
  FLOAT_MIN_W,
  followPointer,
  halfAt,
  keepFloat,
  NUDGE,
  overFoot,
  placeOf,
  resizeEdge,
  restoreBar,
  setBar,
  subscribeToBarFloat,
  type BarFloat,
  type BarKey,
  type FloatPlace,
} from '../lib/ui/bar-float';
import { layoutTop } from '../lib/ui/window-layout';
import { footFloor } from '../lib/ui/use-float-frame';
import { installModulesBarStore } from '../lib/ui/bar-float-store';
import { useBarRoving } from '../lib/ui/bar-roving';
import { barAt, barDrag, barPrompt, setBarDrag, subscribeBarDrop } from '../lib/ui/bar-drop';
import { requestCarry } from '../lib/ui/bar-carry-store';
import {
  barLayoutState,
  halfOf,
  setBarCarrying,
  setBarOrder,
  setBarsShape,
  subscribeToBarLayout,
  swapBars,
  type BarName,
} from '../lib/ui/bar-layout';

/**
 * The foot of the screen that holds the player bars (SPEC-player-bars.md, step 2; Luke, 2026-12-17: "both appear one on the left
 * one on the right, it should have a neat animation ... you can swap them around cleanly").
 *
 * One bar shows full width, as it always did. When both are in use they stand in halves, PERSONAL and ROOM, in the order
 * the listener last left them. The second one slides in from its own edge while the first narrows into its half (a transition on
 * the grid's columns); a bar put away widens the other. Reduced motion: no slide, the bars change places at once. The foot only
 * stands where two bars fit (`twoBarsHere`, ../lib/ui/bar-layout.ts); narrower, MusicPlayer shows one full-width bar and the switch key.
 *
 * Carrying: a bar is picked up by its name strip (`data-bar-grip`), follows the pointer, and over the other half the other bar
 * slides across at once (what he sees is what he gets); the empty space stays outlined where it will land. Letting go docks it
 * there; Esc puts everything back. Each bar keeps its own element for good (its slot is never remounted by a swap), so a
 * swap never restarts what a bar is showing: only `order` and `transform` move.
 *
 * It also publishes how much of the screen the foot covers (`--bottom-bar`, `--music-top`) for both bars at once.
 *
 * PLUCKING (step 3; Luke, 2026-12-16: "plucked from its position and resized and moved around the screen"; 12-17: "just dragging like
 * windows"): a bar picked up by its name and carried up off the foot floats, following the pointer like a window; carried back down over
 * the foot it docks again, and the foot opens its space for it as it comes (the columns move, the space stays outlined). Let go over the
 * foot: it docks in the half it is over. Let go anywhere else: it floats there, resized by its left and right edges (the bar's height is
 * its own frame). Esc puts everything back. A floating bar's body is the SAME element, taken out of the grid by `position: fixed`, so
 * floating and docking never restart what a bar is showing. Keys for all of it: FLOAT/DOCK on the name strip, arrows on a floating
 * name strip move it, arrows on an edge resize it.
 *
 * THE KEYBOARD (Luke, 2026-12-23): each bar is one Tab stop and the arrows walk its keys (../lib/ui/bar-roving.ts).
 */

const SLIDE_MS = 220;
/** A press on a name strip (or an empty part of a bar) becomes a carry after this many pixels. */
const CARRY_AFTER = 6;
/** What on a bar is not "empty": a press here is the key's, the field's, the link's, never the bar's carrying. */
const BAR_PARTS_WITH_THEIR_OWN_JOB = 'button, a, input, select, textarea, label, summary, [role="button"], [role="slider"], [role="separator"], [tabindex]:not([data-bar-grip]), [data-no-bar-drag], [data-bar-resize], [data-bar-edge], [data-bar-more-panel], [contenteditable], video, iframe, canvas';

// The bars' places are kept as the dock's choices are (the saved module choices), from the first foot that stands.
installModulesBarStore();

/**
 * How far up from the bottom the docked bar(s) and the dock reach: a floating bar never stands in that band, because the dock (the same layer,
 * mounted later) is drawn over whatever is there. The floor the floating video keeps (`footFloor`), and the dock's own top.
 */
function reserveNow(): number {
  const dock = document.querySelector<HTMLElement>('[data-dock]');
  const dockReach = dock === null ? 0 : Math.max(0, window.innerHeight - dock.getBoundingClientRect().top);
  return Math.ceil(Math.max(footFloor(), dockReach));
}

/** Bars lifted off the foot by the keyboard (or the FLOAT key) since the focus came to them: ESC on their name puts them back. */
const lifted = new Set<BarKey>();

/** The foot's own hands for the keys on the bars (FLOAT/DOCK, arrows), set while a foot is drawn. */
let footApi: { toggle: (name: BarKey) => void; nudge: (name: BarKey, dx: number, dy: number) => void; widen: (name: BarKey, dx: number) => void } | null = null;

/** The FLOAT / DOCK key on a bar's name strip: a docked bar floats where it stood, a floating bar docks. */
export function toggleBarFloat(name: BarKey): void {
  footApi?.toggle(name);
}

/** An arrow key on a floating bar's name strip: it moves by one step. */
export function nudgeBar(name: BarKey, dx: number, dy: number): void {
  footApi?.nudge(name, dx, dy);
}

/**
 * The keys on a bar's name strip, which every bar has (SPEC rule: everything the mouse does has a key). ENTER or SPACE: a docked bar is
 * lifted off the foot and floats; a floating bar docks again. A floating bar: the ARROWS move it, SHIFT with LEFT or RIGHT makes it
 * narrower or wider (its left edge stays, the bar's height is its own frame), ESC puts a bar just lifted back on the foot. Side by side on the foot: SHIFT with LEFT or
 * RIGHT swaps the two (the arrows alone walk the bar's keys). The words for these are on screen while the strip has the focus.
 */
export function barGripKey(event: React.KeyboardEvent, name: BarKey, state: { floating: boolean; swap: boolean }): void {
  const key = event.key;
  // ESC puts a bar that was just lifted back in its dock spot (the SPEC: "Esc while carrying puts it back"), as it does for a bar carried by the mouse.
  if (key === 'Escape' && state.floating && lifted.has(name)) {
    event.preventDefault();
    toggleBarFloat(name);
    return;
  }
  if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    toggleBarFloat(name);
    return;
  }
  if (state.floating) {
    const step = key === 'ArrowLeft' ? -NUDGE : key === 'ArrowRight' ? NUDGE : 0;
    if (event.shiftKey && step !== 0) {
      event.preventDefault();
      footApi?.widen(name, step);
      return;
    }
    const dy = key === 'ArrowUp' ? -NUDGE : key === 'ArrowDown' ? NUDGE : 0;
    if (step !== 0 || dy !== 0) {
      event.preventDefault();
      nudgeBar(name, step, dy);
    }
    return;
  }
  if (state.swap && event.shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    event.preventDefault();
    swapBars();
  }
}

/** The words for the keys, on screen while the keyboard is in a bar. */
export const KEY_HINT = {
  docked: 'ENTER LIFTS THE BAR OFF THE FOOT. ARROWS GO FROM KEY TO KEY. WITH TWO SIDE BY SIDE, SHIFT + LEFT OR RIGHT SWAPS THEM.',
  floating: 'ARROWS MOVE. SHIFT + LEFT OR RIGHT NARROWS OR WIDENS. ENTER DOCKS IT AGAIN. TAB GOES ON TO ITS KEYS.',
  edge: 'LEFT OR RIGHT ARROW MAKES THE BAR NARROWER OR WIDER.',
  slider: 'LEFT OR RIGHT CHANGES IT. UP OR DOWN GOES TO THE NEXT KEY.',
  walk: 'ARROWS GO FROM KEY TO KEY. TAB LEAVES THE BAR.',
} as const;

/** Which words go with what has the keyboard in a bar. */
function hintFor(target: HTMLElement): 'grip' | 'edge' | 'slider' | 'walk' {
  if (target.closest('[data-bar-resize]') !== null) return 'edge';
  if (target.closest('[data-bar-grip]') !== null) return 'grip';
  return target.matches('input[type="range"]') ? 'slider' : 'walk';
}

/** Whether the foot has stood once already: a bar that mounts after that slides in; the ones there at the start just stand. */
let footSettled = false;

type Props = {
  personal: ReactNode | null;
  room: ReactNode | null;
};

export default function BarsFoot({ personal, room }: Props) {
  const foot = useRef<HTMLDivElement>(null);
  const layout = useSyncExternalStore(subscribeToBarLayout, barLayoutState, barLayoutState);
  const floats = useSyncExternalStore(subscribeToBarFloat, barFloatState, barFloatState);
  const bodies: Record<BarKey, ReactNode | null> = { personal, room };
  // A media card is being carried (or its prompt is up) with only one bar up: the missing bar's space opens, named, to take the drop.
  const cardCarried = useSyncExternalStore(subscribeBarDrop, () => barDrag() !== null || barPrompt() !== null, () => false);
  const spaceFor = (name: BarKey): boolean => cardCarried && bodies[name] === null && (personal !== null || room !== null);
  const both = personal !== null && room !== null;
  const any = personal !== null || room !== null;
  /** A bar is docked when it is there and not floating; only docked bars take a column of the foot. */
  const isDocked = (name: BarKey) => bodies[name] !== null && floats[name].mode === 'docked';
  const isFloating = (name: BarKey) => bodies[name] !== null && floats[name].mode === 'floating';
  const dockedBoth = isDocked('personal') && isDocked('room');
  /** The floating bar last touched stands on top, its whole key row in view; and the bar that has the keyboard, for the words on screen. */
  const [touched, setTouched] = useState<BarName | null>(null);
  const [hint, setHint] = useState<{ name: BarName; of: ReturnType<typeof hintFor> } | null>(null);
  // What is in use, as the carry's handlers (made once) need to read it.
  const inUse = useRef({ personal: false, room: false });
  useLayoutEffect(() => {
    inUse.current = { personal: personal !== null, room: room !== null };
  });
  const dockedNow = (name: BarName) => inUse.current[name] && barFloatState()[name].mode === 'docked';

  useEffect(() => {
    footSettled = true;
    // Gone (the window got narrower, then wider again): the bars that come back just stand, they do not slide in.
    return () => {
      footSettled = false;
    };
  }, []);

  useEdgeReserve(foot, '--bottom-bar', any);
  useEdgeReserve(foot, '--music-top', any);

  // Both in use (docked or floating): the sound rules between the two bars follow what is in use, not where the bars stand.
  useEffect(() => {
    setBarsShape(both);
    return () => setBarsShape(false);
  }, [both]);

  // The columns: the first-in-order bar's column is 1fr while it is there, 0fr while it is not.
  const first: BarName = layout.order === 'personal-left' ? 'personal' : 'room';
  const present = (name: BarName) => isDocked(name) || spaceFor(name);
  const second: BarName = first === 'personal' ? 'room' : 'personal';
  const columns = `${present(first) ? '1fr' : '0fr'} ${present(second) ? '1fr' : '0fr'}`;

  // Places before a change, so what moved can slide from there (FLIP). Never for the carried bar: its own transform follows the pointer.
  const rects = useRef<Partial<Record<BarName, DOMRect>>>({});
  useLayoutEffect(() => {
    const element = foot.current;
    if (element === null) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const name of ['personal', 'room'] as const) {
      const slot = element.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
      if (slot === null) continue;
      const box = slot.getBoundingClientRect();
      const before = rects.current[name];
      if (before !== undefined && !reduce && barLayoutState().carrying !== name && present(name)) {
        const dx = before.left - box.left;
        const dy = before.top - box.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          slot.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: SLIDE_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
        }
      }
      rects.current[name] = box;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the places are read after every order or shape change, nothing else
  }, [layout.order, both]);

  /* --- carrying a bar by its name strip ------------------------------------------------------------------------ */

  type Carry = {
    name: BarName;
    start: { x: number; y: number };
    /** Where in the bar the pointer took hold, from its top-left corner. */
    grab: { x: number; y: number };
    was: 'personal-left' | 'room-left';
    wasFloat: BarFloat;
    live: boolean;
    x: number;
    y: number;
    /** The bar's own height, and its width when it floats. */
    h: number;
    w: number;
  };
  const carry = useRef<Carry | null>(null);
  /** The tallest a docked bar stood: the foot's height even when nothing is docked (the zone a carried bar docks in). */
  const footHeight = useRef(0);

  const viewport = () => ({ w: window.innerWidth, h: window.innerHeight });
  const topLimit = () => layoutTop();

  /** A bar's own height (its body's), or the tallest the foot has had. */
  const bodyHeight = (name: BarName): number => foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"] [data-bar-body]`)?.offsetHeight || footHeight.current;

  const measure = useCallback(() => {
    const element = foot.current;
    if (element === null) return;
    for (const name of ['personal', 'room'] as const) {
      const slot = element.querySelector<HTMLElement>(`[data-bar-slot="${name}"] [data-bar-body]`);
      if (slot !== null && slot.offsetHeight > 0) footHeight.current = Math.max(footHeight.current, slot.offsetHeight);
    }
  }, []);
  // The bars' own height is read when a bar comes or goes (and on a press and a float), not on every redraw.
  const standing = `${personal !== null}${room !== null}`;
  useLayoutEffect(() => {
    measure();
  }, [measure, standing]);

  /** The half order that puts `name` in `half`. */
  const orderFor = (name: BarName, half: 0 | 1): 'personal-left' | 'room-left' => ((name === 'personal') === (half === 0) ? 'personal-left' : 'room-left');

  /** The width a bar floats at: the one remembered for this screen shape, else its half of the foot (but not under the minimum). */
  const widthFor = (name: BarName): number => placeOf(barFloatState(), name)?.w ?? FLOAT_DEFAULT_W;

  const place = useCallback(() => {
    const state = carry.current;
    const element = foot.current;
    if (state === null || !state.live || element === null) return;
    const slot = element.querySelector<HTMLElement>(`[data-bar-slot="${state.name}"]`);
    if (slot === null) return;
    const body = slot.querySelector<HTMLElement>('[data-bar-body]');
    if (body === null) return;
    const vp = viewport();
    const footTop = vp.h - Math.max(footHeight.current, state.h);
    const docked = barFloatState()[state.name].mode === 'docked';
    if (overFoot(state.y, footTop)) {
      // Over the foot: the bar docks (its space opens as it comes), in the half the pointer is over.
      if (!docked) {
        body.style.transform = '';
        setBar(state.name, null, false);
        setBarOrder(orderFor(state.name, halfAt(state.x, vp.w)));
        return; // the layout change calls place again
      }
      const box = element.getBoundingClientRect();
      const half = halfOf(state.name, barLayoutState().order);
      const middle = box.left + box.width / 2;
      const other = state.name === 'personal' ? 'room' : 'personal';
      if (dockedNow(other) && ((half === 0 && state.x > middle) || (half === 1 && state.x < middle))) {
        swapBars();
        return;
      }
      // The body lifts and follows sideways; its slot stays where it is, outlined, as the space it will land in.
      const clampX = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
      const dx = state.x - state.grab.x - (box.left + slot.offsetLeft);
      body.style.transform = `translateX(${clampX(dx, -slot.offsetLeft, box.width - slot.offsetLeft - body.offsetWidth)}px)`;
      return;
    }
    // Anywhere else: the bar is a floating window and follows the pointer.
    body.style.transform = '';
    setBar(state.name, followPointer({ x: state.x, y: state.y }, state.grab, state.w, vp, topLimit(), state.h, reserveNow()), false);
  }, []);

  useLayoutEffect(() => {
    place();
  }, [layout.order, floats.personal.mode, floats.room.mode, place]);

  const endCarry = useCallback((put: boolean) => {
    const state = carry.current;
    carry.current = null;
    if (state === null) return;
    const element = foot.current;
    const slot = element?.querySelector<HTMLElement>(`[data-bar-slot="${state.name}"]`) ?? null;
    if (put) {
      setBarOrder(state.was);
      restoreBar(state.name, state.wasFloat);
    } else if (state.live) {
      // Let go: docked stays docked (kept) in the half it was let go over when it is alone on the foot; floating keeps its place and leaves the order as it was.
      if (barFloatState()[state.name].mode === 'docked') {
        setBar(state.name, null, true);
        const other = state.name === 'personal' ? 'room' : 'personal';
        if (!dockedNow(other)) setBarOrder(orderFor(state.name, halfAt(state.x, window.innerWidth)));
      } else {
        setBarOrder(state.was);
        keepFloat();
      }
    }
    if (state.live) {
      setBarCarrying(null);
      const body = slot?.querySelector<HTMLElement>('[data-bar-body]') ?? null;
      if (body !== null) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const from = body.style.transform;
        body.style.transform = '';
        if (!reduce && from !== '') body.animate([{ transform: from }, { transform: 'translate(0, 0)' }], { duration: 160, easing: 'ease-out' });
      }
    }
  }, []);

  // Ends a carry that is under way from outside it: the other bar went away (the room ended), or the foot itself is leaving.
  const stopCarry = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!any) stopCarry.current?.();
  }, [any]);
  useEffect(() => () => stopCarry.current?.(), []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const touchedName = target.closest('[data-bar-slot]')?.getAttribute('data-bar-slot');
    if (touchedName === 'personal' || touchedName === 'room') setTouched(touchedName);

    // An edge of a floating bar: resize it.
    const edgeHandle = target.closest<HTMLElement>('[data-bar-resize]');
    if (edgeHandle !== null) {
      const name = edgeHandle.getAttribute('data-bar-resize-for') as BarName;
      const edge = edgeHandle.getAttribute('data-bar-resize') as 'left' | 'right';
      const start = placeOf(barFloatState(), name);
      const slotEl = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
      if (start === undefined || slotEl === null || slotEl === undefined) return;
      event.preventDefault();
      const from = event.clientX;
      const height = bodyHeight(name);
      const move = (e: PointerEvent) => {
        // A button let go outside the window (ALT+TAB mid-drag) must not leave the edge following the pointer.
        if ((e.buttons & 1) === 0) return up();
        setBar(name, resizeEdge(start, edge, e.clientX - from, viewport(), topLimit(), height, reserveNow()), false);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        keepFloat();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      return;
    }

    // An edge of a DOCKED bar (Luke, 2026-12-22: resizing "without floating it first"): pulled in, the bar lifts off the foot at the width it stood
    // and goes on by that edge in the same move. Width only, as a floating bar's edge is; Esc leaves it docked. (The keyboard has the FLOAT key, then SHIFT with LEFT or RIGHT.)
    const dockedEdge = target.closest<HTMLElement>('[data-bar-edge]');
    if (dockedEdge !== null) {
      const name = dockedEdge.getAttribute('data-bar-edge-for') as BarName;
      const edge = dockedEdge.getAttribute('data-bar-edge') as 'left' | 'right';
      const body = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"] [data-bar-body]`);
      if (body === null || body === undefined || barFloatState()[name].mode !== 'docked') return;
      event.preventDefault();
      const box = body.getBoundingClientRect();
      const height = body.offsetHeight || footHeight.current;
      const was = barFloatState()[name];
      const from = event.clientX;
      let start: FloatPlace | null = null;
      const move = (e: PointerEvent) => {
        if ((e.buttons & 1) === 0) return up();
        const dx = e.clientX - from;
        if (start === null) {
          if (Math.abs(dx) < CARRY_AFTER) return;
          const reserve = reserveNow();
          start = fitPlace({ ...firstPlace(box.left, viewport(), topLimit(), height, reserve), x: box.left, w: box.width }, viewport(), topLimit(), height, reserve);
        }
        setBar(name, resizeEdge(start, edge, dx, viewport(), topLimit(), height, reserveNow()), false);
      };
      const stop = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        window.removeEventListener('keydown', esc, true);
      };
      const up = () => {
        stop();
        if (start !== null) keepFloat();
      };
      const esc = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        stop();
        if (start !== null) restoreBar(name, was);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
      window.addEventListener('keydown', esc, true);
      return;
    }

    // The bar's picture or title carried to the other bar (step 4): both are in use, the pointer took hold of the display, not a key.
    const display = target.closest<HTMLElement>('[data-bar-led], [data-stream-bar-screen]');
    if (display !== null && both && target.closest('button, a, input, select, [data-no-bar-drag]') === null) {
      const from = (display.closest('[data-bar-slot]')?.getAttribute('data-bar-slot') ?? null) as BarName | null;
      if (from !== null) {
        const startX = event.clientX;
        const startY = event.clientY;
        let dragging = false;
        const title = (display.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
        const move = (e: PointerEvent) => {
          if (!dragging && Math.hypot(e.clientX - startX, e.clientY - startY) < CARRY_AFTER + 2) return;
          dragging = true;
          window.getSelection()?.removeAllRanges();
          setBarDrag({ title, x: e.clientX, y: e.clientY, over: barAt(e.clientX, e.clientY) });
        };
        const end = (e: PointerEvent | null) => {
          window.removeEventListener('pointermove', move, true);
          window.removeEventListener('pointerup', up, true);
          window.removeEventListener('pointercancel', cancel, true);
          if (!dragging) return;
          setBarDrag(null);
          const over = e === null ? null : barAt(e.clientX, e.clientY);
          if (e !== null) {
            const swallow = (click: Event) => click.stopPropagation();
            window.addEventListener('click', swallow, { capture: true, once: true });
            window.setTimeout(() => window.removeEventListener('click', swallow, true), 0);
          }
          const to: BarName | null = over === 'music' ? 'personal' : over === 'stream' ? 'room' : null;
          if (to !== null && to !== from) requestCarry(from, to);
        };
        const up = (e: PointerEvent) => end(e);
        const cancel = () => end(null);
        window.addEventListener('pointermove', move, true);
        window.addEventListener('pointerup', up, true);
        window.addEventListener('pointercancel', cancel, true);
        return;
      }
    }

    // Taken hold of by its name, or by any empty part of the bar (Luke, 2026-12-22: "drag the bar by any empty part"): keys, the time line, the
    // volume, links and fields keep their own job, and so does the display when both bars are up (it carries its media to the other one).
    const grip = target.closest<HTMLElement>('[data-bar-grip]');
    let name: BarName;
    if (grip !== null) {
      if (target.closest('button, a, input, select') !== null) return;
      name = grip.getAttribute('data-bar-grip') as BarName;
    } else {
      const bodyEl = target.closest<HTMLElement>('[data-bar-body]');
      const inBody = bodyEl?.closest('[data-bar-slot]')?.getAttribute('data-bar-slot');
      // Only what stands INSIDE the bar counts as its own job: something around the whole foot (a focusable page) must not stop the bar being taken hold of.
      const own = target.closest(BAR_PARTS_WITH_THEIR_OWN_JOB);
      if ((inBody !== 'personal' && inBody !== 'room') || event.pointerType === 'touch' || (own !== null && bodyEl !== null && bodyEl.contains(own))) return;
      name = inBody;
    }
    const element = foot.current;
    const slot = element?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
    if (element === undefined || element === null || slot === null || slot === undefined) return;
    measure();
    // The bar's body, wherever it is: in its half, or floating (its slot then holds only the empty column).
    const slotBox = (slot.querySelector<HTMLElement>('[data-bar-body]') ?? slot).getBoundingClientRect();
    const was = barFloatState()[name];
    carry.current = {
      name,
      start: { x: event.clientX, y: event.clientY },
      grab: { x: event.clientX - slotBox.left, y: event.clientY - slotBox.top },
      was: barLayoutState().order,
      wasFloat: { mode: was.mode, places: { ...was.places } },
      live: false,
      x: event.clientX,
      y: event.clientY,
      h: slot.querySelector<HTMLElement>('[data-bar-body]')?.offsetHeight || footHeight.current,
      w: was.mode === 'floating' ? slotBox.width : widthFor(name),
    };
    const move = (e: PointerEvent) => {
      const state = carry.current;
      if (state === null) return;
      // The button was let go where this window could not hear it: the carry ends here, as a let-go.
      if (state.live && e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
        finish(false);
        return;
      }
      state.x = e.clientX;
      state.y = e.clientY;
      if (!state.live) {
        if (Math.hypot(e.clientX - state.start.x, e.clientY - state.start.y) < CARRY_AFTER) return;
        state.live = true;
        setBarCarrying(state.name);
        window.getSelection()?.removeAllRanges();
      }
      place();
    };
    const finish = (put: boolean) => {
      stopCarry.current = null;
      if (carry.current?.live === true && !put) {
        // Let go over whatever the bar was taken hold of by: the click that follows is not a press of it (an empty part may sit in a part that listens).
        const swallow = (click: Event) => click.stopPropagation();
        window.addEventListener('click', swallow, { capture: true, once: true });
        window.setTimeout(() => window.removeEventListener('click', swallow, true), 0);
      }
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('blur', cancel);
      endCarry(put);
    };
    const up = () => finish(false);
    const cancel = () => finish(true);
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || carry.current === null) return;
      e.preventDefault();
      e.stopPropagation();
      finish(true);
    };
    stopCarry.current = () => finish(true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
    window.addEventListener('blur', cancel);
  };

  // The keys on the bars: FLOAT / DOCK, arrows on a floating name strip, arrows on an edge.
  useEffect(() => {
    footApi = {
      toggle(name) {
        const element = foot.current;
        const slot = element?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
        // What has the keyboard now, so it can be found again in whatever the bar is redrawn as (a lone bar is drawn in another frame when it floats).
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const hadKey = active?.closest('[data-bar-float-key]') !== null && active?.closest('[data-bar-float-key]') !== undefined;
        const hadGrip = active?.closest('[data-bar-grip]') !== null && active?.closest('[data-bar-grip]') !== undefined;
        const bring = () => {
          if (!hadKey && !hadGrip) return;
          const again = () => foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"] ${hadKey ? '[data-bar-float-key]' : '[data-bar-grip]'}`)?.focus();
          requestAnimationFrame(() => requestAnimationFrame(again));
        };
        setTouched(name);
        if (barFloatState()[name].mode === 'floating') {
          lifted.delete(name);
          setBar(name, null, true);
          bring();
          return;
        }
        if (slot === null || slot === undefined) return;
        measure();
        const box = slot.getBoundingClientRect();
        const body = slot.querySelector<HTMLElement>('[data-bar-body]');
        const height = body?.offsetHeight || footHeight.current;
        const reserve = reserveNow();
        const otherName: BarKey = name === 'personal' ? 'room' : 'personal';
        const otherPlace = barFloatState()[otherName].mode === 'floating' ? placeOf(barFloatState(), otherName) : undefined;
        const otherBody = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${otherName}"] [data-bar-body]`);
        const others = otherPlace !== undefined && otherBody !== null && otherBody !== undefined ? [{ ...otherPlace, h: otherBody.offsetHeight }] : [];
        const remembered = placeOf(barFloatState(), name);
        const want = remembered ?? firstPlace(box.left, viewport(), topLimit(), height, reserve);
        setBar(name, chooseFirstPlace(want, others, viewport(), topLimit(), height, reserve), true);
        lifted.add(name);
        bring();
      },
      widen(name, dx) {
        const place = placeOf(barFloatState(), name);
        if (barFloatState()[name].mode !== 'floating' || place === undefined) return;
        setTouched(name);
        setBar(name, resizeEdge(place, 'right', dx, viewport(), topLimit(), bodyHeight(name), reserveNow()), true);
      },
      nudge(name, dx, dy) {
        const place = placeOf(barFloatState(), name);
        const slot = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
        if (barFloatState()[name].mode !== 'floating' || place === undefined || slot === null || slot === undefined) return;
        setTouched(name);
        setBar(name, fitPlace({ ...place, x: place.x + dx, y: place.y + dy }, viewport(), topLimit(), bodyHeight(name), reserveNow()), true);
      },
    };
    return () => {
      footApi = null;
    };
  }, [measure]);

  // The window changes size: a floating bar is kept on screen, and under the top.
  useEffect(() => {
    const keep = () => {
      for (const name of ['personal', 'room'] as const) {
        const state = barFloatState()[name];
        const place = placeOf(barFloatState(), name);
        const slot = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
        if (state.mode !== 'floating' || place === undefined || slot === null || slot === undefined) continue;
        const fitted = fitPlace(place, viewport(), topLimit(), bodyHeight(name), reserveNow());
        if (fitted.x !== place.x || fitted.y !== place.y || fitted.w !== place.w) setBar(name, fitted, true);
      }
    };
    keep();
    window.addEventListener('resize', keep);
    // The strips along the foot publish how far up they reach on <html>: a bar standing low is lifted when they grow (the other bar docks, the dock rises).
    // <html>'s style is written by many things (themes, backdrops); only a change of the four reserves matters, and reading them costs nothing, so the layout reads of keep() run only then.
    const reserves = () => ['--music-top', '--bottom-bar', '--start-bar', '--stream-box'].map((name) => document.documentElement.style.getPropertyValue(name)).join('|');
    let seen = reserves();
    const watch = new MutationObserver(() => {
      const now = reserves();
      if (now === seen) return;
      seen = now;
      keep();
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    return () => {
      window.removeEventListener('resize', keep);
      watch.disconnect();
    };
  }, [any]);

  // Which bar has the keyboard, for the words for its keys and for which floating bar is in front. The foot's own DOM listeners, not
  // React's onFocus: the room draws its keys into its bar from outside (a portal), and React would not say when one of them has it.
  useEffect(() => {
    const element = foot.current;
    if (element === null) return;
    const came = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const slotName = target.closest('[data-bar-slot]')?.getAttribute('data-bar-slot');
      if (slotName !== 'personal' && slotName !== 'room') return;
      setTouched(slotName);
      // The words for the keys are for the keyboard: a press with the mouse leaves the focus on the name, and the words would stand over the corner
      // (CYCLICAL OMEGA's readout, the docked windows) for nothing. `:focus-visible` is the browser's own word for "the keyboard is here".
      const words = () => {
        if (document.activeElement === target && target.matches(':focus-visible')) setHint({ name: slotName, of: hintFor(target) });
      };
      // An arrow pressed after a click walks on before the browser has said that the keyboard is here: asked again a frame later.
      if (target.matches(':focus-visible')) words();
      else requestAnimationFrame(words);
    };
    const went = () => setHint(null);
    element.addEventListener('focusin', came);
    element.addEventListener('focusout', went);
    return () => {
      element.removeEventListener('focusin', came);
      element.removeEventListener('focusout', went);
    };
  }, [any]);

  // A resize handle's arrow keys: one step per press.
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const keyed = event.target as HTMLElement;
    const keyedSlot = keyed.closest('[data-bar-slot]')?.getAttribute('data-bar-slot');
    // A key pressed on a name or an edge whose focus the mouse gave: the keyboard is using it now, so the words for the keys come.
    if ((keyedSlot === 'personal' || keyedSlot === 'room') && !event.altKey && !event.ctrlKey && !event.metaKey && event.key !== 'Tab' && event.key !== 'Shift') {
      const edgeKeyed = keyed.closest('[data-bar-resize]') !== null;
      const of = hintFor(keyed);
      if (edgeKeyed || of === 'grip') setHint((was) => (was !== null && was.name === keyedSlot && was.of === of ? was : { name: keyedSlot, of }));
    }
    const handle = keyed.closest<HTMLElement>('[data-bar-resize]');
    if (handle === null) return;
    const name = handle.getAttribute('data-bar-resize-for') as BarName;
    const edge = handle.getAttribute('data-bar-resize') as 'left' | 'right';
    const step = event.key === 'ArrowLeft' ? -NUDGE : event.key === 'ArrowRight' ? NUDGE : 0;
    const place = placeOf(barFloatState(), name);
    const slot = foot.current?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
    if (step === 0 || place === undefined || slot === null || slot === undefined) return;
    event.preventDefault();
    setTouched(name);
    setBar(name, resizeEdge(place, edge, step, viewport(), topLimit(), bodyHeight(name), reserveNow()), true);
  };

  if (!any) return null;

  const slotStyle = (name: BarName): React.CSSProperties => {
    return { order: halfOf(name, layout.order) };
  };
  /** Floating: the bar's body (the same element, never a copy) leaves the grid by position: fixed, at its own place and width; its slot keeps an empty column. */
  const bodyStyle = (name: BarName): React.CSSProperties | undefined => {
    if (!isFloating(name)) return undefined;
    const place = placeOf(floats, name);
    // The one touched last is on top (the other a layer lower), so its whole key row is always in view.
    // There is always a front bar, never a tie: the one touched last, and before anything is touched the room's.
    const zIndex = (touched ?? 'room') === name ? 'var(--z-index-float)' : 'calc(var(--z-index-float) - 1)';
    return place === undefined ? { position: 'fixed', left: 24, top: 120, width: FLOAT_DEFAULT_W, zIndex } : { position: 'fixed', left: place.x, top: place.y, width: place.w, zIndex };
  };

  return (
    <div
      ref={foot}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onTransitionEnd={(event) => {
        // The columns finished moving: a bar carried over the foot is placed again against where they ended up.
        if (event.propertyName === 'grid-template-columns') place();
      }}
      // React's own, which says nothing about a key taken off the page while the bar is redrawn (a lone bar, lifted, stays one ESC puts back).
      onBlur={() => lifted.clear()}
      className="bars-foot fixed bottom-0 left-0 right-0 z-50 grid items-stretch"
      // A fixed foot is a stacking layer of its own, so a floating bar inside it is only as high as the foot: with one floating the foot
      // stands over the docked windows (which reach 98), as the floating video does; docked, the foot stays where it always was.
      style={{ gridTemplateColumns: columns, zIndex: hint !== null ? 'var(--z-index-popout)' : isFloating('personal') || isFloating('room') ? 'var(--z-index-float)' : undefined }}
      data-bars-foot
      data-bars={dockedBoth ? 'both' : isDocked('personal') ? 'personal' : isDocked('room') ? 'room' : 'none'}
      data-bars-in-use={both ? 'both' : personal !== null ? 'personal' : 'room'}
      data-bars-order={layout.order}
      data-bars-carrying={layout.carrying ?? undefined}
    >
      {(['personal', 'room'] as const).map((name) => {
        const body = name === 'personal' ? personal : room;
        const half = halfOf(name, layout.order);
        return (
          <div
            key={name}
            style={slotStyle(name)}
            className="bars-slot min-w-0"
            data-bar-slot={name}
            data-bar-half={half}
            data-bar-carried={layout.carrying === name ? 'true' : undefined}
            data-bar-floating={isFloating(name) ? 'true' : undefined}
          >
            {body === null && spaceFor(name) ? (
              <div className="bars-space" data-bar-drop={name === 'personal' ? 'music' : 'stream'} data-bars-space={name}>
                <span>{name === 'personal' ? '♪ PERSONAL' : 'ROOM'}</span>
                <span>DROP IT HERE</span>
              </div>
            ) : null}
            {body === null ? null : (
              <SlotBody name={name} half={half} floating={isFloating(name)} style={bodyStyle(name)} lift={hint?.name === name && !isFloating(name)}>
                {body}
                {hint?.name === name ? (
                  <span role="note" data-bar-key-hint className="bars-key-hint">
                    {hint.of === 'grip' ? (isFloating(name) ? KEY_HINT.floating : KEY_HINT.docked) : KEY_HINT[hint.of]}
                  </span>
                ) : null}
                {isFloating(name)
                  ? (['left', 'right'] as const).map((edge) => (
                      <span
                        key={edge}
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize the ${name === 'personal' ? 'personal' : 'room'} bar by its ${edge} edge`}
                        tabIndex={0}
                        aria-valuenow={placeOf(floats, name)?.w}
                        aria-valuemin={FLOAT_MIN_W}
                        aria-valuemax={typeof window === 'undefined' ? undefined : window.innerWidth}
                        data-bar-resize={edge}
                        data-bar-resize-for={name}
                        className={`bars-resize bars-resize-${edge}`}
                      />
                    ))
                  : isDocked(name)
                    ? (['left', 'right'] as const).map((edge) => (
                        // Pulled in, a docked bar's edge floats the bar at the new width (the pointer only: the keyboard has the FLOAT key).
                        <span key={edge} aria-hidden="true" data-bar-edge={edge} data-bar-edge-for={name} className={`bars-resize bars-resize-docked bars-resize-${edge}`} />
                      ))
                    : null}
              </SlotBody>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** A bar that arrives after the foot is settled slides in from its own edge. */
function SlotBody({ name, half, floating, style, lift, children }: { name: BarName; half: 0 | 1; floating: boolean; style?: React.CSSProperties; /** A docked bar showing its key words stands as the place they are drawn from. */ lift: boolean; children: ReactNode }) {
  const [slides, setSlides] = useState(() => footSettled);
  const body = useRef<HTMLDivElement>(null);
  useBarRoving(body, name, floating);
  return (
    <div ref={body} onAnimationEnd={() => setSlides(false)} className={slides ? (half === 0 ? 'bars-in-left' : 'bars-in-right') : undefined} style={lift && style === undefined ? { position: 'relative' } : style} data-bar-body>
      {children}
    </div>
  );
}
