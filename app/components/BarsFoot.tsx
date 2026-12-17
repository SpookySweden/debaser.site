'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useEdgeReserve } from '../lib/ui/use-edge-reserve';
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
 * the grid's columns); a bar put away widens the other. Too narrow for halves they stack. Reduced motion: no slide, the bars
 * change places at once.
 *
 * Carrying: a bar is picked up by its name strip (`data-bar-grip`), follows the pointer, and over the other half the other bar
 * slides across at once (what he sees is what he gets); the empty space stays outlined where it will land. Letting go docks it
 * there; Esc puts everything back. Each bar keeps its own element for good (its slot is never remounted by a swap), so a
 * swap never restarts what a bar is showing: only `order` and `transform` move.
 *
 * It also publishes how much of the screen the foot covers (`--bottom-bar`, `--music-top`) for both bars at once.
 */

/** Below this width two halves are too narrow: the bars stack. */
const STACK_BELOW = 1000;
const SLIDE_MS = 220;
/** A press on a name strip becomes a carry after this many pixels. */
const CARRY_AFTER = 6;

/** Whether the foot has stood once already: a bar that mounts after that slides in; the ones there at the start just stand. */
let footSettled = false;

type Props = {
  personal: ReactNode | null;
  room: ReactNode | null;
};

export default function BarsFoot({ personal, room }: Props) {
  const foot = useRef<HTMLDivElement>(null);
  const layout = useSyncExternalStore(subscribeToBarLayout, barLayoutState, barLayoutState);
  const both = personal !== null && room !== null;
  const any = personal !== null || room !== null;
  const [narrow, setNarrow] = useState(false);
  const stacked = both && narrow;
  useEffect(() => {
    const query = window.matchMedia(`(max-width: ${STACK_BELOW - 1}px)`);
    const apply = () => setNarrow(query.matches);
    apply();
    query.addEventListener('change', apply);
    return () => query.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    footSettled = true;
  }, []);

  useEdgeReserve(foot, '--bottom-bar', any);
  useEdgeReserve(foot, '--music-top', any);

  useEffect(() => {
    setBarsShape(both, stacked);
    return () => setBarsShape(false, false);
  }, [both, stacked]);

  // The columns: the first-in-order bar's column is 1fr while it is there, 0fr while it is not.
  const first: BarName = layout.order === 'personal-left' ? 'personal' : 'room';
  const present = (name: BarName) => (name === 'personal' ? personal !== null : room !== null);
  const second: BarName = first === 'personal' ? 'room' : 'personal';
  const columns = stacked ? '1fr' : `${present(first) ? '1fr' : '0fr'} ${present(second) ? '1fr' : '0fr'}`;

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
  }, [layout.order, stacked, both]);

  /* --- carrying a bar by its name strip ------------------------------------------------------------------------ */

  const carry = useRef<{ name: BarName; start: { x: number; y: number }; grab: number; was: 'personal-left' | 'room-left'; live: boolean; x: number; y: number } | null>(null);

  const place = useCallback(() => {
    const state = carry.current;
    const element = foot.current;
    if (state === null || !state.live || element === null) return;
    const slot = element.querySelector<HTMLElement>(`[data-bar-slot="${state.name}"]`);
    if (slot === null) return;
    const box = element.getBoundingClientRect();
    const vertical = barLayoutState().stacked;
    const half = halfOf(state.name, barLayoutState().order);
    const middle = vertical ? box.top + box.height / 2 : box.left + box.width / 2;
    const at = vertical ? state.y : state.x;
    if ((half === 0 && at > middle) || (half === 1 && at < middle)) {
      swapBars();
      return; // the layout change calls place again
    }
    // The body lifts and follows; its slot stays where it is, outlined, as the space it will land in.
    const body = slot.querySelector<HTMLElement>('[data-bar-body]');
    if (body === null) return;
    // Never off the foot: the carry stays between its edges.
    const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));
    if (vertical) {
      const dy = state.y - state.grab - (box.top + slot.offsetTop);
      body.style.transform = `translateY(${clamp(dy, -slot.offsetTop, box.height - slot.offsetTop - body.offsetHeight)}px)`;
    } else {
      const dx = state.x - state.grab - (box.left + slot.offsetLeft);
      body.style.transform = `translateX(${clamp(dx, -slot.offsetLeft, box.width - slot.offsetLeft - body.offsetWidth)}px)`;
    }
  }, []);

  useLayoutEffect(() => {
    place();
  }, [layout.order, place]);

  const endCarry = useCallback((put: boolean) => {
    const state = carry.current;
    carry.current = null;
    if (state === null) return;
    const element = foot.current;
    const slot = element?.querySelector<HTMLElement>(`[data-bar-slot="${state.name}"]`) ?? null;
    if (put) setBarOrder(state.was);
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
    if (!both) stopCarry.current?.();
  }, [both]);
  useEffect(() => () => stopCarry.current?.(), []);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !both) return;
    const target = event.target as HTMLElement;
    const grip = target.closest<HTMLElement>('[data-bar-grip]');
    if (grip === null || target.closest('button, a, input, select') !== null) return;
    const name = grip.getAttribute('data-bar-grip') as BarName;
    const element = foot.current;
    const slot = element?.querySelector<HTMLElement>(`[data-bar-slot="${name}"]`);
    if (element === undefined || element === null || slot === null || slot === undefined) return;
    const box = element.getBoundingClientRect();
    const vertical = barLayoutState().stacked;
    carry.current = {
      name,
      start: { x: event.clientX, y: event.clientY },
      grab: vertical ? event.clientY - (box.top + slot.offsetTop) : event.clientX - (box.left + slot.offsetLeft),
      was: barLayoutState().order,
      live: false,
      x: event.clientX,
      y: event.clientY,
    };
    const move = (e: PointerEvent) => {
      const state = carry.current;
      if (state === null) return;
      state.x = e.clientX;
      state.y = e.clientY;
      if (!state.live) {
        if (Math.hypot(e.clientX - state.start.x, e.clientY - state.start.y) < CARRY_AFTER) return;
        state.live = true;
        setBarCarrying(state.name);
      }
      place();
    };
    const finish = (put: boolean) => {
      stopCarry.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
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
  };

  if (!any) return null;

  const slotStyle = (name: BarName): React.CSSProperties => ({ order: halfOf(name, layout.order) });

  return (
    <div
      ref={foot}
      onPointerDown={onPointerDown}
      className={`bars-foot fixed bottom-0 left-0 right-0 z-50 ${stacked ? 'flex flex-col' : 'grid items-stretch'}`}
      style={stacked ? undefined : { gridTemplateColumns: columns }}
      data-bars-foot
      data-bars={both ? 'both' : personal !== null ? 'personal' : 'room'}
      data-bars-order={layout.order}
      data-bars-stacked={stacked ? 'true' : 'false'}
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
          >
            {body === null ? null : <SlotBody half={half}>{body}</SlotBody>}
          </div>
        );
      })}
    </div>
  );
}

/** A bar that arrives after the foot is settled slides in from its own edge. */
function SlotBody({ half, children }: { half: 0 | 1; children: ReactNode }) {
  const [slides] = useState(() => footSettled);
  return (
    <div className={slides ? (half === 0 ? 'bars-in-left' : 'bars-in-right') : undefined} data-bar-body>
      {children}
    </div>
  );
}
