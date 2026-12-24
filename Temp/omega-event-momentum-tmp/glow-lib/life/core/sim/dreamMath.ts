import { pow } from './steady';
// A dream's price (docs/design/ink-and-control.md 5.1; the conductor's step 25). No game imports, so npm test checks it
// (tools/check-dreams.ts): the same sum for the confirm line, the intent fact and the ledger.

export interface DreamPriceData {
  base: number;
  motivationWeight: number;
  perExtra: number;
  maxSize: number;
  leveragePer: number;
  fatigueTimes: number;
}

export interface DreamPrice {
  total: number;
  size: number;
  leverage: number;
  fatigue: number;
  why: string; // the arithmetic, in words
}

const two = (n: number) => (Math.round(n * 100) / 100).toString();

// How far what a user has with this character bears on this dream: for each type, the dream's share of it x the user's
// influence of it / leveragePer.
export function leverageOf(shares: Record<string, number>, influence: Record<string, number> | null, per: number): number {
  if (!influence) return 0;
  const sum = Object.values(shares).reduce((a, b) => a + b, 0);
  if (!(sum > 0)) return 0;
  return Object.entries(shares).reduce((a, [h, n]) => a + ((n / sum) * (influence[h] ?? 0)) / per, 0);
}

// price = ceil(base x (1 + weight x (1 - motivation)) x size / (1 + leverage) x fatigue), at least 1. `motivation` is 0-1,
// `ideas` how many it read in the dream, `dreamsLately` how many it got in the last day.
export function dreamPrice(d: DreamPriceData, motivation: number, ideas: number, leverage: number, dreamsLately: number): DreamPrice {
  const m = Math.min(1, Math.max(0, motivation));
  const size = Math.min(d.maxSize, 1 + d.perExtra * Math.max(0, ideas - 1));
  const fatigue = pow(d.fatigueTimes, dreamsLately);
  const total = Math.max(1, Math.ceil(((d.base * (1 + d.motivationWeight * (1 - m)) * size) / (1 + leverage)) * fatigue - 1e-9));
  const why = `BASE ${d.base} x (1 + ${d.motivationWeight} x (1 - MOTIVATION ${two(m)})) x SIZE ${two(size)} (${ideas} IDEAS) / (1 + LEVERAGE ${two(leverage)}) x FATIGUE ${two(fatigue)} (${dreamsLately} IN THE LAST DAY) = ${total} INK`;
  return { total, size, leverage, fatigue, why };
}
