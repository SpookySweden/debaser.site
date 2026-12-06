/**
 * Tags from the numbers, no model (SPEC-leaguebot-builds.md, "The tagging pipeline" 4, push 3): U.GG's games and wins,
 * Riot's notes and Data Dragon's prices decide them, so they are never a model's opinion. Ids start "n:" (and "k:" for a
 * keystone, named by Riot's rune name) so they never clash with the model tags in the vocabulary.
 */

import type { Change } from './patch-notes';
import type { FoundBuild } from './ugg-overview';
import type { TagWord } from './vocabulary';

export const NUMBER_TAGS: Record<string, TagWord> = {
  'n:strong-low-ranks': { word: 'STRONG IN LOW RANKS', family: 'numbers', means: 'Wins more often in Gold than in Emerald and up.' },
  'n:high-rank-pick': { word: 'HIGH-RANK PICK', family: 'numbers', means: 'Wins more often in Emerald and up than in Gold.' },
  'n:popular': { word: 'POPULAR', family: 'numbers', means: 'Among the most played builds in its lane this patch.' },
  'n:niche': { word: 'NICHE', family: 'numbers', means: 'Among the least played builds in its lane this patch.' },
  'n:main-lane': { word: 'MAIN LANE', family: 'numbers', means: "The lane most of this champion's games are played in." },
  'n:off-lane': { word: 'OFF-LANE', family: 'numbers', means: 'A lane this champion is rarely played in.' },
  'n:buffed': { word: 'BUFFED THIS PATCH', family: 'numbers', means: "Riot's changes to this champion this patch were mostly buffs." },
  'n:nerfed': { word: 'NERFED THIS PATCH', family: 'numbers', means: "Riot's changes to this champion this patch were mostly nerfs." },
  'n:changed': { word: 'CHANGED THIS PATCH', family: 'numbers', means: 'Riot changed this champion this patch, neither clearly up nor down.' },
  'n:cheap-core': { word: 'CHEAP CORE', family: 'numbers', means: 'Its core items cost less than most cores.' },
  'n:costly-core': { word: 'COSTLY CORE', family: 'numbers', means: 'Its core items cost more than most cores.' },
  'n:max-q': { word: 'MAX Q FIRST', family: 'numbers', means: 'Most players put their points in Q first.' },
  'n:max-w': { word: 'MAX W FIRST', family: 'numbers', means: 'Most players put their points in W first.' },
  'n:max-e': { word: 'MAX E FIRST', family: 'numbers', means: 'Most players put their points in E first.' },
};

/** Fewer games than this and a number tag isn't given (the same line as the thin-patch rule). */
export const ENOUGH_GAMES = 1000;
/** Win-rate points between Gold and Emerald+ before one is called stronger. */
export const RANK_GAP = 1;
export const POPULAR_FROM = 0.8;
export const NICHE_UNDER = 0.2;
export const MAIN_LANE_FROM = 0.6;
export const OFF_LANE_UNDER = 0.15;
export const CHEAP_CORE_UPTO = 8000;
export const COSTLY_CORE_FROM = 9800;

export type NumberFacts = {
  /** The build at Emerald and up. */
  build: FoundBuild;
  /** The same champion and lane in Gold, or null. */
  low: FoundBuild | null;
  /** This lane's share of the champion's games (0 to 1). */
  laneShare: number;
  /** Where its games stand among its lane's builds, 0 (least played) to 1 (most); null when too few builds to say. */
  laneRank: number | null;
  /** Riot's and the files' changes to the champion this patch, or null. */
  changes: Change[] | null;
  /** An item's price in gold from Data Dragon, or null when unknown. */
  gold: (id: number) => number | null;
};

const rate = (b: FoundBuild) => (b.wins / b.games) * 100;

export function numberTags(f: NumberFacts): string[] {
  const tags: string[] = [];
  const { build } = f;
  if (f.low && f.low.games >= ENOUGH_GAMES && build.games >= ENOUGH_GAMES) {
    const low = rate(f.low);
    const high = rate(build);
    if (low - high >= RANK_GAP && low >= 50) tags.push('n:strong-low-ranks');
    else if (high - low >= RANK_GAP && high >= 50) tags.push('n:high-rank-pick');
  }
  if (f.laneRank !== null && build.games >= ENOUGH_GAMES) {
    if (f.laneRank >= POPULAR_FROM) tags.push('n:popular');
    else if (f.laneRank < NICHE_UNDER) tags.push('n:niche');
  }
  if (f.laneShare >= MAIN_LANE_FROM) tags.push('n:main-lane');
  else if (f.laneShare < OFF_LANE_UNDER) tags.push('n:off-lane');
  if (f.changes && f.changes.length > 0) {
    const buffs = f.changes.filter((c) => c.way === 'buff').length;
    const nerfs = f.changes.filter((c) => c.way === 'nerf').length;
    tags.push(buffs > nerfs ? 'n:buffed' : nerfs > buffs ? 'n:nerfed' : 'n:changed');
  }
  const prices = build.core.items.map(f.gold);
  if (prices.length > 0 && prices.every((p): p is number => p !== null)) {
    const total = prices.reduce((sum, p) => sum + p, 0);
    if (total <= CHEAP_CORE_UPTO) tags.push('n:cheap-core');
    else if (total >= COSTLY_CORE_FROM) tags.push('n:costly-core');
  }
  const first = build.skills.max[0];
  if (first === 'Q' || first === 'W' || first === 'E') tags.push(`n:max-${first.toLowerCase()}`);
  if (build.runes.perks[0]) tags.push(`k:${build.runes.perks[0]}`);
  return tags;
}

/** Each build's place among its lane's builds by games (0 least played, 1 most); builds under ENOUGH_GAMES aren't ranked. */
export function laneRanks(builds: { key: string; lane: string; games: number }[]): Map<string, number> {
  const out = new Map<string, number>();
  const lanes = new Map<string, { key: string; games: number }[]>();
  for (const b of builds) if (b.games >= ENOUGH_GAMES) (lanes.get(b.lane) ?? lanes.set(b.lane, []).get(b.lane)!).push(b);
  for (const list of lanes.values()) {
    if (list.length < 5) continue;
    list.sort((a, b) => a.games - b.games);
    list.forEach((b, i) => out.set(b.key, i / (list.length - 1)));
  }
  return out;
}
