'use client';

import { createWindowSlot } from './window-slot';
import type { CarryFrom, CarryTo } from './bar-carry';

/**
 * The store behind media carried between the bars (SPEC-player-bars.md, step 4): what the bars say for a moment after a carry, the UNDO a swap
 * leaves for 8 seconds, and the one place that carries it out. The foot says WHAT was carried and WHERE (`requestCarry`); `BarCarry.tsx`
 * (mounted once) holds the players and the room, registers how, and shows the words. Module state like the other bar stores, so a carry
 * redraws only the strip that shows it.
 */

export type CarryNote = {
  /** What the bar says, in its own words. */
  says: string;
  /** Which bar says it: a swap's UNDO stands on the room bar. */
  bar: 'room' | 'personal';
  /** Puts both bars back as they were; null when nothing can be undone. */
  undo: (() => void) | null;
  /** The time it goes away by, as a clock reading. */
  until: number;
};

const slot = createWindowSlot<CarryNote | null>(null);
export const carryNote = slot.state;
export const subscribeToCarryNote = slot.subscribe;

let timer: ReturnType<typeof setTimeout> | null = null;

export function clearCarryNote(): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  if (slot.state() !== null) slot.set(null);
}

/** The bar says something for `ms`; with `undo` it also offers UNDO for that long. */
export function noteCarry(note: Omit<CarryNote, 'until'>, ms: number): void {
  if (timer !== null) clearTimeout(timer);
  slot.set({ ...note, until: Date.now() + ms });
  timer = setTimeout(clearCarryNote, ms);
}

/** UNDO pressed: both bars go back as they were, and the offer ends. */
export function takeUndo(): void {
  const now = slot.state();
  clearCarryNote();
  now?.undo?.();
}

/** How long a plain word from a bar stays (UNDO's own stay is the SPEC's 8 seconds, `UNDO_MS`). */
export const SAYS_MS = 4000;

type Carrier = (from: CarryFrom, to: CarryTo) => Promise<void>;
let carrier: Carrier | null = null;

/** `BarCarry` says how a carry is carried out, while it is drawn. */
export function registerCarrier(next: Carrier): () => void {
  carrier = next;
  return () => {
    if (carrier === next) carrier = null;
  };
}

/** A media carry between the bars (not a card: a card goes to step 1's prompt). */
export function requestCarry(from: CarryFrom, to: CarryTo): void {
  void carrier?.(from, to);
}
