/**
 * An item stat's printed word and its value as text (SPEC-leaguebot-builds.md, the restyle's shared pieces). The words
 * are the ones `stat-icons.ts` finds Riot's icons by, so every line gets its icon where Riot has one. Pure.
 */

import type { ItemStatKey, ItemStats } from '../champion-stats';
import { STAT_FAMILY, type Family } from './families';

export const STAT_WORD: Record<ItemStatKey, string> = {
  ad: 'ATTACK DAMAGE',
  asPct: 'ATTACK SPEED',
  critPct: 'CRIT CHANCE',
  lethality: 'LETHALITY',
  armorPenPct: 'ARMOUR PEN',
  ap: 'ABILITY POWER',
  magicPen: 'MAGIC PEN',
  magicPenPct: 'MAGIC PEN',
  mana: 'MANA',
  hp: 'HEALTH',
  armor: 'ARMOUR',
  mr: 'MAGIC RESIST',
  haste: 'ABILITY HASTE',
  msFlat: 'MOVE SPEED',
  msPct: 'MOVE SPEED',
};

const PER_CENT: readonly ItemStatKey[] = ['asPct', 'critPct', 'armorPenPct', 'magicPenPct', 'msPct'];

export type StatLineData = { key: ItemStatKey; word: string; value: string; family: Family };

/** An item's stat lines in the order of `STAT_WORD`, each "+40" or "+25%", with its family. */
export function statLines(stats: ItemStats): StatLineData[] {
  const out: StatLineData[] = [];
  for (const key of Object.keys(STAT_WORD) as ItemStatKey[]) {
    const n = stats[key] ?? 0;
    if (n === 0) continue;
    const shown = Math.round(n * 10) / 10;
    out.push({ key, word: STAT_WORD[key], value: `${shown > 0 ? '+' : ''}${shown}${PER_CENT.includes(key) ? '%' : ''}`, family: STAT_FAMILY[key] });
  }
  return out;
}
