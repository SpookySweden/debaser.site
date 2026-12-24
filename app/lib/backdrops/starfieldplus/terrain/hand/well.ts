/** THE HAND's well: three minutes of pouring at the first width, full again in fifteen. Twice as wide empties it four times as fast. One for each browser, on every world. */
import { WIDTH } from './hands';
import { STEPS_A_SECOND } from './stroke';

/** What it holds, in steps of a hand of the first width; and how much comes back a step. */
export const FULL = 3 * 60 * STEPS_A_SECOND;
const BACK = FULL / (15 * 60 * STEPS_A_SECOND);
/** What was in it, and when (steps of the shared clock). */
export type Well = { left: number; at: number };

export const fullWell = (at: number): Well => ({ left: FULL, at });
export const wellNow = (w: Well, at: number): number => Math.min(FULL, w.left + Math.max(0, at - w.at) * BACK);
/** What a step of so wide a hand takes out of it. */
export const drawOf = (wide: number): number => (wide * wide) / (WIDTH * WIDTH);
export function readWell(raw: unknown): Well | null {
  if (raw === null || typeof raw !== 'object') return null;
  const { left, at } = raw as Record<string, unknown>;
  return typeof left === 'number' && typeof at === 'number' && left >= 0 && left <= FULL && at >= 0 ? { left, at } : null;
}
