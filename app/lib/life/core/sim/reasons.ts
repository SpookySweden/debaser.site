import type { Values } from './Values';

// THE REASON THEY GIVE. A mind knows what weighs most against somebody; what it says, to others and to itself, can be the
// smallest thing it holds against them. Whether it does comes from who it is and how it is now, never from a roll.

/** From here on it gives its smallest grievance for its reason. */
export const PETTY_FROM = 0.5;

/**
 * How far from the truth of it somebody keeps, 0-1: the proud won't say where they were hurt (STRENGTH), the loyal say what
 * was done to them (LOYALTY); one sure of itself says it straight (`firm`, 0-1), one in low spirits clutches at anything
 * (`mood`, 0-1).
 */
export function pettiness(values: Values, firm: number, mood: number): number {
  const n = 0.6 + (0.35 * values.STRENGTH) / 100 - (0.35 * values.LOYALTY) / 100 + 0.4 * (0.6 - firm) + 0.4 * (0.5 - mood);
  return Math.min(1, Math.max(0, n));
}

/** Which of its grievances (any order; `weight` below 0) somebody that petty gives, beside the one that weighs most. */
export function given<T>(grievances: readonly T[], weight: (g: T) => number, petty: number): { said: T; weighed: T } | null {
  const bad = grievances.filter((g) => weight(g) < 0).sort((a, b) => weight(a) - weight(b));
  if (!bad.length) return null;
  const least = bad[bad.length - 1];
  return { weighed: bad[0], said: petty >= PETTY_FROM && weight(least) > weight(bad[0]) ? least : bad[0] };
}
