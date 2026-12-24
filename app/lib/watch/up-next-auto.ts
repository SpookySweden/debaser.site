import type { WatchQueueEntry } from './types';
import { playedKeys, type Candidate, type UpNextKey } from './up-next-pick';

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

/* --- a pick that will not play --------------------------------------------------------------------- */

/**
 * The countdown presses the first pick; if the press fails, or what it put on cannot play, the second, then the third
 * (Luke, 2026-12-24). Kept in this page's memory: what was pressed, and the picks behind it.
 */
let pressed: { card: Candidate; rest: readonly Candidate[] } | null = null;

/** Presses the picks in turn until one takes; throws the first one's failure when none does. */
export async function pressInTurn<T>(cards: readonly T[], press: (card: T) => Promise<string | null>): Promise<{ card: T; rest: T[]; words: string | null }> {
  let first: unknown;
  for (let at = 0; at < cards.length; at += 1) {
    try {
      return { card: cards[at], rest: cards.slice(at + 1), words: await press(cards[at]) };
    } catch (failure) {
      first ??= failure;
    }
  }
  throw first;
}

export function noteAutoStarted(card: Candidate, rest: readonly Candidate[]): void {
  pressed = { card, rest };
}

/** Whether a row in the queue is the thing this pick put there. */
export function isThatPick(entry: Pick<WatchQueueEntry, 'link' | 'webRef' | 'mediaItemId'>, card: Pick<Candidate, 'ref' | 'alsoAt'>): boolean {
  const keys = (ref: string) => {
    const { own, wider } = playedKeys(ref);
    return [own, ...wider];
  };
  const row = [entry.webRef, entry.link?.url, entry.mediaItemId === null ? undefined : `file:${entry.mediaItemId}`].flatMap((ref) => (ref ? keys(ref) : []));
  const pick = [card.ref, card.alsoAt].flatMap((ref) => (ref ? keys(ref) : []));
  return row.some((key) => pick.includes(key));
}

/** The row could not be played: the next pick, if the row was AUTOPLAY's and there is one. Asked once per failure. */
export function autoFallback(entry: Pick<WatchQueueEntry, 'link' | 'webRef' | 'mediaItemId'>): Candidate | null {
  if (pressed === null || !isThatPick(entry, pressed.card)) return null;
  const [next, ...rest] = pressed.rest;
  pressed = next === undefined ? null : { card: next, rest };
  return next ?? null;
}

/** It played: whatever happens to it later is not AUTOPLAY's to answer. */
export function autoPlayed(entry: Pick<WatchQueueEntry, 'link' | 'webRef' | 'mediaItemId'>): void {
  if (pressed !== null && isThatPick(entry, pressed.card)) pressed = null;
}

/* --- over for this ending ------------------------------------------------------------------------- */

const over = new Set<string>();

export const autoplayStopped = (ending: string): boolean => over.has(ending);

/** Any press, the close key, or the countdown reaching its end: this ending never counts down again. */
export function stopAutoplay(ending: string): void {
  over.add(ending);
}
