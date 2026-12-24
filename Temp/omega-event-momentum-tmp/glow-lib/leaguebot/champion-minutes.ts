/**
 * THE CHAMPION'S USUAL (SPEC-leaguebot-20.md, feature 12): what players of one champion, in one lane and one rank, usually
 * have at each game minute (gold, CS, XP and the level it makes, kills, deaths, wards), from U.GG's champion-wide minute
 * table, and the champion's usual damage split. Champion-wide numbers only: no player is named or read for them.
 * The answer, the rank list, the minute reader and the gold curve BUILD's SPIKES lays a build against. Pure: no fetching.
 */

import type { GoldCurve } from './build';
import { levelFromXp } from './timescale';
import type { Lane } from './types';

/** The ranks a visitor can pick, in U.GG's own words (checked by real asks, 2026-12-05), lowest first. */
export const RANKS = [
  { id: 'iron', word: 'IRON' },
  { id: 'bronze', word: 'BRONZE' },
  { id: 'silver', word: 'SILVER' },
  { id: 'gold', word: 'GOLD' },
  { id: 'platinum', word: 'PLATINUM' },
  { id: 'emerald', word: 'EMERALD' },
  { id: 'diamond', word: 'DIAMOND' },
  { id: 'master', word: 'MASTER' },
  { id: 'grandmaster', word: 'GRANDMASTER' },
  { id: 'challenger', word: 'CHALLENGER' },
  { id: 'emerald_plus', word: 'EMERALD AND ABOVE' },
] as const;
export type RankId = (typeof RANKS)[number]['id'];
/** When the player's own rank isn't known. */
export const DEFAULT_RANK: RankId = 'emerald_plus';

export const isRankId = (value: unknown): value is RankId => RANKS.some((r) => r.id === value);
export const rankWord = (rank: RankId): string => RANKS.find((r) => r.id === rank)?.word ?? rank.toUpperCase();

/** The player's own solo tier (IRON .. CHALLENGER from STATS) as a rank to compare with, or the default. */
export function rankOfTier(tier: string | null | undefined): RankId {
  const id = (tier ?? '').toLowerCase();
  return isRankId(id) ? id : DEFAULT_RANK;
}

/** U.GG's word for each lane (its minute table refuses the others). */
export const UGG_ROLE: Record<Lane, string> = { TOP: 'top', JUNGLE: 'jungle', MID: 'mid', BOTTOM: 'adc', SUPPORT: 'supp' };
/** U.GG's number for each lane in the damage split. */
export const UGG_ROLE_NUMBER: Record<Lane, number> = { JUNGLE: 1, SUPPORT: 2, BOTTOM: 3, TOP: 4, MID: 5 };

/** Minute 0 to the last minute U.GG gives (index = game minute). */
export type ChampionMinutes = {
  championId: number;
  lane: Lane;
  rank: RankId;
  gold: number[];
  cs: number[];
  xp: number[];
  kills: number[];
  deaths: number[];
  wards: number[];
  /** True when U.GG had too few games of the champion in that lane and gave the lane's numbers instead. */
  laneOnly: boolean;
  /** The champion's usual damage to champions by kind, in shares of 100 (rounded); null when U.GG didn't give it. */
  damage: { physical: number; magic: number; true: number } | null;
};

/** What the route answers: the minutes, or that U.GG has none for this champion in this lane and rank. */
export type ChampionMinutesAnswer = { kind: 'minutes'; minutes: ChampionMinutes } | { kind: 'none' };

type Json = Record<string, unknown>;

const numbers = (value: unknown): number[] => (Array.isArray(value) ? value.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)) : []);

/** Shares of 100 from three totals; null when there is nothing to share. */
export function damageShares(physical: unknown, magic: unknown, trueDamage: unknown): ChampionMinutes['damage'] {
  const p = typeof physical === 'number' && physical > 0 ? physical : 0;
  const m = typeof magic === 'number' && magic > 0 ? magic : 0;
  const t = typeof trueDamage === 'number' && trueDamage > 0 ? trueDamage : 0;
  const all = p + m + t;
  if (all <= 0) return null;
  const physicalShare = Math.round((p / all) * 100);
  const magicShare = Math.round((m / all) * 100);
  return { physical: physicalShare, magic: magicShare, true: Math.max(0, 100 - physicalShare - magicShare) };
}

/**
 * U.GG's answer (`minutes` and `damage`, as `sources/champion-minutes.ts` asks) into the page's shape. No minute table, or
 * a gold column that doesn't start at the game's 500, is no answer: U.GG changed shape and the page says so.
 */
export function toChampionMinutes(data: Json, championId: number, lane: Lane, rank: RankId): ChampionMinutesAnswer {
  const minutes = data.minutes as Json | null | undefined;
  if (!minutes || typeof minutes !== 'object') return { kind: 'none' };
  const gold = numbers(minutes.goldMinuteData);
  if (gold.length < 2 || gold.some((g) => Number.isNaN(g))) return { kind: 'none' };
  const fit = (column: unknown) => {
    const list = numbers(column);
    return gold.map((_, minute) => (Number.isNaN(list[minute] ?? NaN) ? 0 : list[minute]));
  };
  const damage = data.damage as Json | null | undefined;
  return {
    kind: 'minutes',
    minutes: {
      championId,
      lane,
      rank,
      gold,
      cs: fit(minutes.csMinuteData),
      xp: fit(minutes.xpMinuteData),
      kills: fit(minutes.killsMinuteData),
      deaths: fit(minutes.deathsMinuteData),
      wards: fit(minutes.wardsMinuteData),
      laneOnly: minutes.isRoleOnly === true,
      damage: damage && typeof damage === 'object' ? damageShares(damage.damagePhysical, damage.damageMagic, damage.damageTrue) : null,
    },
  };
}

/** Fresh asks of U.GG the whole site may make in an hour (kept answers don't count): insurance against a script walking every champion, lane and rank. */
export const CHAMPION_MINUTES_ASKS_PER_HOUR = 300;
export const WHY_CHAMPION_MINUTES_CEILING = `LEAGUEBOT asks U.GG for ${CHAMPION_MINUTES_ASKS_PER_HOUR} champions' usual numbers an hour across the whole site, and that's used up. Try again later.`;

/** The current patch and the champions on it, as the server knows them (Data Dragon). */
export type ChampionBook = { patch: string; champions: ReadonlySet<number> };
type Lane5 = Lane;
const LANE_LIST: readonly Lane5[] = ['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'];

/**
 * The route's decision (the coordinator's three conditions, 2026-12-05): the lane and rank are checked against their
 * fixed lists and the champion against the current patch's champions before anything is asked; the patch is the server's
 * own (a browser can't pick one); a fresh ask must be inside the visitor's look-ups a minute and the site's hourly
 * ceiling, and a kept answer counts against neither. `params` is the query as sent.
 */
export async function decideChampionMinutes(o: {
  params: { get(name: string): string | null };
  book: () => Promise<ChampionBook>;
  fresh: (patch: string, championId: number, lane: Lane, rank: RankId) => boolean;
  allow: () => boolean;
  ceiling: { take(): boolean };
  read: (patch: string, championId: number, lane: Lane, rank: RankId) => Promise<ChampionMinutesAnswer>;
}): Promise<{ status: number; body: ChampionMinutesAnswer | { error: string } }> {
  const raw = o.params.get('champion');
  const championId = raw !== null && /^\d{1,4}$/.test(raw) ? Number(raw) : null;
  const lane = o.params.get('lane');
  const rank = o.params.get('rank');
  if (championId === null) return { status: 400, body: { error: 'That is not a champion LEAGUEBOT knows.' } };
  if (lane === null || !LANE_LIST.includes(lane as Lane)) return { status: 400, body: { error: 'That is not a lane LEAGUEBOT knows.' } };
  if (!isRankId(rank)) return { status: 400, body: { error: 'That is not a rank LEAGUEBOT knows.' } };
  let book: ChampionBook;
  try {
    book = await o.book();
  } catch {
    return { status: 502, body: { error: "Riot's champion list didn't load. Try again in a minute." } };
  }
  if (!book.champions.has(championId)) return { status: 400, body: { error: 'That is not a champion LEAGUEBOT knows.' } };
  const known = lane as Lane;
  if (o.fresh(book.patch, championId, known, rank)) {
    if (!o.allow()) return { status: 429, body: { error: 'Too many look-ups in a minute. Wait a moment and try again.' } };
    if (!o.ceiling.take()) return { status: 429, body: { error: WHY_CHAMPION_MINUTES_CEILING } };
  }
  try {
    return { status: 200, body: await o.read(book.patch, championId, known, rank) };
  } catch {
    return { status: 502, body: { error: "U.GG didn't answer. Try again in a minute." } };
  }
}

/** Data Dragon's champion list (champion.json) as the champions' numbers. */
export function championNumbers(championJson: Record<string, unknown>): Set<number> {
  const out = new Set<number>();
  for (const entry of Object.values((championJson.data ?? {}) as Record<string, { key?: unknown }>)) {
    const id = Number(entry?.key);
    if (Number.isInteger(id) && id > 0) out.add(id);
  }
  return out;
}

/** The usual numbers at a game minute; null past the last minute U.GG gives. */
export type UsualAt = { minute: number; gold: number; cs: number; xp: number; level: number; kills: number; deaths: number; wards: number };
export function usualAt(m: ChampionMinutes, minute: number): UsualAt | null {
  const at = Math.round(minute);
  if (at < 0 || at >= m.gold.length) return null;
  return { minute: at, gold: m.gold[at], cs: m.cs[at], xp: m.xp[at], level: levelFromXp(m.xp[at]), kills: m.kills[at], deaths: m.deaths[at], wards: m.wards[at] };
}

/** The champion's usual gold as BUILD's SPIKES reads a curve. */
export const usualGoldCurve = (m: ChampionMinutes): GoldCurve => [...m.gold];

/** Who the numbers belong to, in words: "LEE SIN, JUNGLE, EMERALD AND ABOVE" (with "(ALL JUNGLERS)" when lane-only). */
export function usualWho(m: ChampionMinutes, champion: string): string {
  const lane = { TOP: 'TOP', JUNGLE: 'JUNGLE', MID: 'MID', BOTTOM: 'BOTTOM', SUPPORT: 'SUPPORT' }[m.lane];
  return `${champion.toUpperCase()}, ${lane}, ${rankWord(m.rank)}${m.laneOnly ? ` (TOO FEW GAMES: EVERY ${lane} PLAYER)` : ''}`;
}
