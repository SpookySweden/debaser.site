import type { UpNextKey } from './up-next-pick';

/**
 * UP NEXT's AUTOPLAY (SPEC-up-next.md; Luke, 2026-11-30: "Switch, countdown, on"): with it on, the first card counts
 * down ten seconds and is then pressed as if by hand. Pure: the rules, and one note kept in this page's memory ("the
 * countdown for this ending is over"). The switch, the clock and the presses are `use-up-next-auto.ts`.
 */

export const AUTOPLAY_SECONDS = 10;
/** An ending older than this when its cards come into sight no longer starts anything by itself. */
export const RAN_OUT_FOR_MS = 2 * 60_000;

/** The switch as this browser stores it: `0` off, anything else (or nothing) on. */
export const autoplayOnFrom = (stored: string | null): boolean => stored !== '0';

export type AutoplayState = {
  on: boolean;
  /** What the card's key does for this viewer: only a PLAY ever counts down, never an ADD, never a guest's LOG IN. */
  keyKind: UpNextKey;
  /** This device plays the room: the host's, and of the host's devices the one that leads. */
  leads: boolean;
  /** When the queue ran out while this page was there to see it; null for an ending it only found. */
  ranOutAt: number | null;
  now: number;
  cards: number;
  /** A press, the close key or the countdown itself has already ended it for this ending. */
  stopped: boolean;
};

/** Whether a countdown may start now. */
export function mayCountDown(state: AutoplayState): boolean {
  if (!state.on || state.keyKind !== 'play' || !state.leads || state.stopped || state.cards < 1) return false;
  return state.ranOutAt !== null && state.now - state.ranOutAt < RAN_OUT_FOR_MS;
}

/** Whole seconds still to wait, 0 when the time has come. */
export const secondsLeft = (until: number, now: number): number => Math.max(0, Math.ceil((until - now) / 1000));

/* --- over for this ending ------------------------------------------------------------------------- */

const over = new Set<string>();

export const autoplayStopped = (ending: string): boolean => over.has(ending);

/** Any press, the close key, or the countdown reaching its end: this ending never counts down again. */
export function stopAutoplay(ending: string): void {
  over.add(ending);
}
