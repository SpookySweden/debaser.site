import { createWindowSlot } from './window-slot';

/**
 * Where the two player bars stand along the foot (SPEC-player-bars.md, step 2; Luke, 2026-12-17: "the two bars, when both are
 * in use, should both appear one on the left one on the right ... you can swap them around cleanly").
 *
 * PERSONAL (your own music) and ROOM (the stream you are in) are the two bars. This holds which of them stands on the left,
 * remembered in this browser, whether both are showing now (so the one-thing-at-a-time rule between the video and the bar can
 * step aside), and the carry in progress. Never a database field: the order is a layout, like a window's place.
 */

export type BarName = 'personal' | 'room';
export type BarOrder = 'personal-left' | 'room-left';

const ORDER_KEY = 'debaser.bar-order.v1';

type BarLayoutState = {
  order: BarOrder;
  /** Both bars are on the foot now, side by side or stacked. */
  two: boolean;
  /** Both showing but too narrow for halves: one above the other. */
  stacked: boolean;
  /** The bar being carried by its name strip, or null. */
  carrying: BarName | null;
};

function readOrder(): BarOrder {
  try {
    const stored = window.localStorage.getItem(ORDER_KEY);
    return stored === 'room-left' ? 'room-left' : 'personal-left';
  } catch {
    return 'personal-left';
  }
}

const slot = createWindowSlot<BarLayoutState>({
  order: typeof window === 'undefined' ? 'personal-left' : readOrder(),
  two: false,
  stacked: false,
  carrying: null,
});

export const barLayoutState = slot.state;
export const subscribeToBarLayout = slot.subscribe;

function remember(order: BarOrder): void {
  try {
    window.localStorage.setItem(ORDER_KEY, order);
  } catch {
    // Storage blocked: the order holds for this visit.
  }
}

/** The ⇄ key, and the carry's crossing: the two bars trade halves. */
export function swapBars(): void {
  const now = slot.state();
  const order: BarOrder = now.order === 'personal-left' ? 'room-left' : 'personal-left';
  remember(order);
  slot.set({ ...now, order });
}

/** Sets the order outright (a carry that is put back with Esc). */
export function setBarOrder(order: BarOrder): void {
  const now = slot.state();
  if (now.order === order) return;
  remember(order);
  slot.set({ ...now, order });
}

/** The foot says whether both bars are showing, and whether they are stacked (too narrow for halves). */
export function setBarsShape(two: boolean, stacked: boolean): void {
  const now = slot.state();
  if (now.two !== two || now.stacked !== stacked) slot.set({ ...now, two, stacked });
}

export function setBarCarrying(carrying: BarName | null): void {
  const now = slot.state();
  if (now.carrying !== carrying) slot.set({ ...now, carrying });
}

/** Which half a bar stands in: 0 the left, 1 the right. */
export function halfOf(name: BarName, order: BarOrder): 0 | 1 {
  return (name === 'personal') === (order === 'personal-left') ? 0 : 1;
}
