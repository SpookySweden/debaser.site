import type { HandAsk, HandSays } from './fly-the-land';

/**
 * FLY THE LAND, THE HAND: the road between its line of words (`../../components/backdrops/LandHand.tsx`) and the sky's thread, which `CanvasBackdrop.tsx` alone talks to. Without the land's key nobody lays it.
 */
const NOTHING: HandSays = { shown: false, waits: false, high: false, out: false, doing: null, busy: '', stands: 0, note: '' };
let says = NOTHING;
let road: ((ask: HandAsk) => void) | null = null;
const listeners = new Set<() => void>();

export function tellHandLine(next: HandSays): void {
  says = next;
  for (const listener of listeners) listener();
}
export const handLine = (): HandSays => says;
export const noHandLine = (): HandSays => NOTHING;
export function subscribeToHandLine(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The thread's side, for as long as it is there. Returns the way to end it. */
export function handRoad(tell: (ask: HandAsk) => void): () => void {
  road = tell;
  return () => {
    if (road !== tell) return;
    road = null;
    tellHandLine(NOTHING);
  };
}
/** What was pressed. */
export function askHand(ask: HandAsk): void {
  road?.(ask);
}
