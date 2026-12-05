/**
 * LEAGUEBOT's one number formatter (SPEC-leaguebot-builds.md, the restyle's rule 4): compact numbers, with the full one
 * kept for pointing at. 48,912 -> "48.9K"; 1,332,417 -> "1.3M"; under 1,000 as it is. Pure.
 */

export const full = (n: number): string => Math.round(n).toLocaleString('en-GB');

export function compact(n: number): string {
  const a = Math.abs(n);
  const one = (v: number, unit: string) => `${(Math.round(v * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 })}${unit}`;
  if (a >= 999_950) return one(n / 1_000_000, 'M');
  if (a >= 1_000) return one(n / 1_000, 'K');
  return full(n);
}
