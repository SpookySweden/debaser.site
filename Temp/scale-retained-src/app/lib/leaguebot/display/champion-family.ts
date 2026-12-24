/**
 * A champion's main stat family (SPEC-leaguebot-builds.md, the restyle's rule 11: one accent per card, the champion's
 * main family). From what Riot's own data already gives LEAGUEBOT: MAGIC when Riot's rating leans to magic over attack
 * (`leansAp`, static-data.ts), ATTACK otherwise. DEFENCE and UTILITY (tanks, enchanters) would need Riot's champion tags,
 * which static-data.ts does not keep yet (SPEC-leaguebot-restyle.md). Pure.
 */

import type { ChampionFacts } from '../static-data';
import type { Family } from './families';

export function championFamily(champion: Pick<ChampionFacts, 'leansAp'> | null | undefined): Family | null {
  if (!champion) return null;
  return champion.leansAp ? 'magic' : 'attack';
}
