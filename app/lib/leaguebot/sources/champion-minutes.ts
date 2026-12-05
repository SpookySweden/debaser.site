/**
 * The reading behind THE CHAMPION'S USUAL (SPEC-leaguebot-20.md, feature 12; `../champion-minutes.ts` for the shape).
 * One ask of U.GG for a champion in a lane and rank: its minute-by-minute table and its damage split together. Champion-wide
 * numbers: nobody is named. Server-side only; nothing is stored, the answer is kept in memory for the patch.
 */

import { safeFetchJson, type FetchLike } from '../../web/safe-fetch';
import { championNumbers, toChampionMinutes, UGG_ROLE, UGG_ROLE_NUMBER, type ChampionBook, type ChampionMinutesAnswer, type RankId } from '../champion-minutes';
import { DDRAGON_HOST } from '../static-data';
import type { Lane } from '../types';
import { uggQuery } from './ugg';

const QUERY = `query ChampionMinutes($championId: Int!, $queueType: String!, $role: String!, $tier: String!, $roleNumber: Int!) {
  minutes: getMinuteByMinuteTierData(championId: $championId, queueType: $queueType, role: $role, tier: $tier) {
    goldMinuteData csMinuteData xpMinuteData killsMinuteData deathsMinuteData wardsMinuteData isRoleOnly
  }
  damage: getChampionDamageBreakdown(championId: $championId, queueType: $queueType, role: $roleNumber) { damagePhysical damageMagic damageTrue }
}`;

/** The current patch and its champions from Data Dragon (Riot's own files, which the browser already reads). */
export async function readChampionBook(fetchImpl?: FetchLike): Promise<ChampionBook> {
  const versions = await safeFetchJson(`https://${DDRAGON_HOST}/api/versions.json`, { allowedHosts: [DDRAGON_HOST], fetchImpl, maxBytes: 512 * 1024 });
  const patch = Array.isArray(versions) ? versions.find((v): v is string => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)) : undefined;
  if (!patch) throw new Error('no patch');
  const champions = championNumbers((await safeFetchJson(`https://${DDRAGON_HOST}/cdn/${patch}/data/en_GB/champion.json`, { allowedHosts: [DDRAGON_HOST], fetchImpl, maxBytes: 4 * 1024 * 1024 })) as Record<string, unknown>);
  if (champions.size === 0) throw new Error('no champions');
  return { patch, champions };
}

/** Ranked solo games only, as the rest of LEAGUEBOT. U.GG answers a champion it has no table for with null: that is `none`. */
export async function readChampionMinutes(championId: number, lane: Lane, rank: RankId, fetchImpl?: FetchLike): Promise<ChampionMinutesAnswer> {
  const data = await uggQuery(QUERY, { championId, queueType: 'ranked_solo_5x5', role: UGG_ROLE[lane], tier: rank, roleNumber: UGG_ROLE_NUMBER[lane] }, fetchImpl);
  return toChampionMinutes(data, championId, lane, rank);
}
