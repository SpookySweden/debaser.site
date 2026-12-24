/**
 * The four stat families (SPEC-leaguebot-builds.md, the restyle's rule 1): ATTACK, MAGIC, DEFENCE, UTILITY, each with one
 * colour that goes only on the number and a thin edge, never a filled panel, and always beside the stat's own word, so
 * colour never carries the meaning alone.
 *
 * The colours are inks every theme already has for words on the window, checked there at 4.5:1 or better (themes.ts:
 * the stream queue's red, green and blue, lowest 4.96:1, and the accent ink), so no new theme token is needed and no
 * theme file changes. Pure.
 */

import type { ItemStatKey, ItemStats } from '../champion-stats';

export type Family = 'attack' | 'magic' | 'defence' | 'utility';

export const FAMILY_WORD: Record<Family, string> = { attack: 'ATTACK', magic: 'MAGIC', defence: 'DEFENCE', utility: 'UTILITY' };
/** The number's ink. Written out whole so the style sheet keeps them. */
export const FAMILY_INK: Record<Family, string> = {
  attack: 'text-queue-played-ink',
  magic: 'text-queue-next-ink',
  defence: 'text-queue-now-ink',
  utility: 'text-accent-ink',
};
/** The thin edge a card or line wears. */
export const FAMILY_EDGE: Record<Family, string> = {
  attack: 'border-queue-played-ink',
  magic: 'border-queue-next-ink',
  defence: 'border-queue-now-ink',
  utility: 'border-accent-ink',
};

export const STAT_FAMILY: Record<ItemStatKey, Family> = {
  ad: 'attack',
  asPct: 'attack',
  critPct: 'attack',
  lethality: 'attack',
  armorPenPct: 'attack',
  ap: 'magic',
  magicPen: 'magic',
  magicPenPct: 'magic',
  mana: 'magic',
  hp: 'defence',
  armor: 'defence',
  mr: 'defence',
  haste: 'utility',
  msFlat: 'utility',
  msPct: 'utility',
};

/** An item's family: the one most of its stat lines belong to (ties go in the order above); null with no stats. */
export function itemFamily(stats: ItemStats): Family | null {
  const counts = new Map<Family, number>();
  for (const key of Object.keys(stats) as ItemStatKey[]) if ((stats[key] ?? 0) !== 0) counts.set(STAT_FAMILY[key], (counts.get(STAT_FAMILY[key]) ?? 0) + 1);
  let best: Family | null = null;
  for (const family of ['attack', 'magic', 'defence', 'utility'] as Family[]) if ((counts.get(family) ?? 0) > (best ? (counts.get(best) ?? 0) : 0)) best = family;
  return best;
}
