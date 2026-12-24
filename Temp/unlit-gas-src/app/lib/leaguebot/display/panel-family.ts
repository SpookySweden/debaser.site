/**
 * The champion stat panel's rows in their families (SPEC-leaguebot-restyle.md, push 6b; the restyle's rule 1): the keys
 * `statPanel` in champion-stats.ts gives each row. A key it doesn't know has no family and keeps the window's ink. Pure.
 */

import type { Family } from './families';

const PANEL_FAMILY: Record<string, Family> = {
  ad: 'attack',
  as: 'attack',
  crit: 'attack',
  lethality: 'attack',
  armorPen: 'attack',
  ap: 'magic',
  mana: 'magic',
  magicPen: 'magic',
  hp: 'defence',
  armor: 'defence',
  mr: 'defence',
  ms: 'utility',
  haste: 'utility',
};

export function panelFamily(key: string): Family | null {
  return PANEL_FAMILY[key] ?? null;
}
