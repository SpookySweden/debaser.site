/**
 * OP.GG's site API (`lol-api-summoner.op.gg`, SPEC-leaguebot.md): the JSON OP.GG's own pages read. It answers any browser
 * (CORS `*`), so when U.GG turns LEAGUEBOT's server away the visitor's own browser can read a player's games and live game
 * from here over their own connection (`./browser-opgg.ts`); the server uses the same shaping (`./sources/live.ts`).
 * Pure: addresses built from validated values, and answers turned into LEAGUEBOT's shapes. No fetching here.
 *
 * Said once (SPEC-leaguebot.md, "The terms"): OP.GG's terms forbid scraping and republishing; Luke accepted the risk (8A).
 */

import type { LiveGame, LivePlayer } from './live-types';
import type { Region } from './regions';
import { sameRiotId, type RiotId } from './riot-id';
import type { Lane, LpPoint, MatchPlayer, MatchSummary } from './types';

export const OPGG_SITE_HOST = 'lol-api-summoner.op.gg';
const SITE = `https://${OPGG_SITE_HOST}`;
/** OP.GG's own summoner ids: base64-ish, never anything that could leave the path. */
const SUMMONER_ID = /^[A-Za-z0-9_-]{10,100}$/;

type Json = Record<string, unknown>;
const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const nums = (value: unknown): number[] => (Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number' && v > 0) : []);
const arr = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : []);

export function opggLane(position: unknown): Lane | null {
  switch (str(position).toUpperCase()) {
    case 'TOP':
      return 'TOP';
    case 'JUNGLE':
      return 'JUNGLE';
    case 'MID':
      return 'MID';
    case 'ADC':
    case 'BOTTOM':
      return 'BOTTOM';
    case 'SUPPORT':
      return 'SUPPORT';
    default:
      return null;
  }
}

export function isOpggSummonerId(value: unknown): value is string {
  return typeof value === 'string' && SUMMONER_ID.test(value);
}

/** The look-up of a Riot ID: its answer's first `summoner_id`. */
export function opggSummonerUrl(region: Region, id: RiotId): string {
  return `${SITE}/api/v3/${region.opgg}/summoners?riot_id=${encodeURIComponent(`${id.name}#${id.tag}`)}&hl=en_US`;
}

/** Twenty ranked solo games, the newest first; `endedAt` (a game's `created_at`) asks for the twenty before it. */
export function opggGamesUrl(region: Region, summonerId: string, endedAt?: string): string {
  if (!isOpggSummonerId(summonerId)) throw new Error('not an OP.GG summoner id');
  const ended = endedAt && !Number.isNaN(Date.parse(endedAt)) ? `&ended_at=${encodeURIComponent(endedAt)}` : '';
  return `${SITE}/api/${region.opgg}/summoners/${summonerId}/games?limit=20&hl=en_US&game_type=soloranked${ended}`;
}

export function opggSpectateUrl(region: Region, summonerId: string): string {
  if (!isOpggSummonerId(summonerId)) throw new Error('not an OP.GG summoner id');
  return `${SITE}/api/${region.opgg}/spectates/${summonerId}?hl=en_US`;
}

/** OP.GG's point a day of ranked solo LP (what OP.GG's own LP graph draws). */
export function opggLpHistoryUrl(region: Region, summonerId: string): string {
  if (!isOpggSummonerId(summonerId)) throw new Error('not an OP.GG summoner id');
  return `${SITE}/api/${region.opgg}/summoners/${summonerId}/lp-histories?hl=en_US`;
}

/** OP.GG's daily LP points, oldest first. */
export function toOpggSiteLpHistory(answer: unknown): LpPoint[] {
  return arr((answer as Json | null)?.data)
    .map((row) => {
      const info = (row.tier_info ?? {}) as Json;
      return { at: Date.parse(str(row.created_at)), tier: str(info.tier).toUpperCase(), division: num(info.division), lp: num(info.lp) };
    })
    .filter((p): p is { at: number; tier: string; division: number | null; lp: number } => Number.isFinite(p.at) && p.tier !== '' && p.lp !== null)
    .sort((a, b) => a.at - b.at)
    .map((p) => ({ at: new Date(p.at).toISOString(), tier: p.tier, division: p.division, lp: p.lp }));
}

/** The summoner id from a look-up answer, or null. */
export function summonerIdOf(answer: unknown): string | null {
  const first = arr((answer as Json | null)?.data)[0];
  const id = str(first?.summoner_id);
  return isOpggSummonerId(id) ? id : null;
}

/** One page of OP.GG's game list in LEAGUEBOT's shape (remakes and games the player isn't in are left out). */
export function toOpggSiteMatches(answer: unknown, id: RiotId): MatchSummary[] {
  const out: MatchSummary[] = [];
  for (const game of arr((answer as Json | null)?.data)) {
    if (game.is_remake === true) continue;
    const parts = arr(game.participants);
    const players: MatchPlayer[] = parts.map((p) => {
      const summoner = (p.summoner ?? {}) as Json;
      return { championId: num(p.champion_id) ?? 0, name: str(summoner.game_name), tag: str(summoner.tagline), lane: opggLane(p.position), team: p.team_key === 'RED' ? 200 : 100 };
    });
    const index = players.findIndex((p) => sameRiotId(p, id));
    if (index < 0) continue;
    const me = parts[index];
    const stats = (me.stats ?? {}) as Json;
    const rune = (me.rune ?? {}) as Json;
    const team = players[index].team;
    const teamStat = (arr(game.teams).find((t) => (t.key === 'RED' ? 200 : 100) === team)?.game_stat ?? {}) as Json;
    const teamKills = num(teamStat.champion_kill);
    const kills = num(stats.kill) ?? 0;
    const assists = num(stats.assist) ?? 0;
    out.push({
      id: str(game.id),
      version: '',
      at: Date.parse(str(game.created_at)) || 0,
      durationSec: num(game.game_length_second) ?? 0,
      win: stats.result === 'WIN',
      championId: players[index].championId,
      lane: players[index].lane,
      kills,
      deaths: num(stats.death) ?? 0,
      assists,
      cs: (num(stats.minion_kill) ?? 0) + (num(stats.neutral_minion_kill) ?? 0),
      gold: num(stats.gold_earned) ?? 0,
      damage: num(stats.total_damage_dealt_to_champions) ?? 0,
      vision: num(stats.vision_score),
      killParticipation: teamKills && teamKills > 0 ? Math.round(((kills + assists) / teamKills) * 100) : null,
      items: nums(me.items),
      spells: nums(me.spells),
      runes: [num(rune.primary_rune_id)].filter((v): v is number => v !== null),
      primaryStyle: num(rune.primary_page_id),
      subStyle: num(rune.secondary_page_id),
      team,
      players,
    });
  }
  return out;
}

/**
 * 12b, THE DAMAGE SPLIT (SPEC-leaguebot-20.md): OP.GG's site rows carry, for all ten players, the damage to champions split
 * into physical and magic (true is what is left), and the damage to towers and objectives, taken and mitigated. OP.GG's
 * game ids are not Riot's, so a REVIEW game is found by its champion, its start and its length; the players by champion
 * (each champion plays once in a ranked game), so no name is read.
 */
export type DamageSide = {
  championId: number;
  physical: number;
  magic: number;
  true: number;
  total: number;
  turrets: number | null;
  objectives: number | null;
  taken: number | null;
  mitigated: number | null;
};
export type DamageSplit = { me: DamageSide; opponent: DamageSide | null };
/** `missing`: OP.GG's list has no such game (yet). `bare`: the game is there without the split's numbers. */
export type DamageSplitAnswer = { kind: 'split'; split: DamageSplit } | { kind: 'missing' } | { kind: 'bare' };
/** The REVIEW game: the player's champion, its lane opponent's (when known), its start (ms) and length. */
export type SplitTarget = { championId: number; opponentChampionId: number | null; startedAt: number; durationSec: number };

/** U.GG's start and OP.GG's can differ by the lobby and loading time; no two of one player's games start this close. */
export const SPLIT_START_SLACK_MS = 5 * 60_000;
export const SPLIT_LENGTH_SLACK_SEC = 30;

/** The one page of games whose first rows are the REVIEW game: OP.GG lists the games that began before `ended_at`. */
export function opggSplitPageUrl(region: Region, summonerId: string, target: SplitTarget): string {
  return opggGamesUrl(region, summonerId, new Date(target.startedAt + SPLIT_START_SLACK_MS + 60_000).toISOString());
}

function damageSide(p: Json): DamageSide | null {
  const stats = (p.stats ?? {}) as Json;
  const physical = num(stats.physical_damage_dealt_to_champions);
  // OP.GG's name for magic damage to champions (its neighbours are all "to champions"; true never comes out below 0).
  const magic = num(stats.magic_damage_dealt_player);
  const total = num(stats.total_damage_dealt_to_champions);
  if (physical === null || magic === null || total === null) return null;
  return {
    championId: num(p.champion_id) ?? 0,
    physical,
    magic,
    true: Math.max(0, total - physical - magic),
    total,
    turrets: num(stats.damage_dealt_to_turrets),
    objectives: num(stats.damage_dealt_to_objectives),
    taken: num(stats.total_damage_taken),
    mitigated: num(stats.damage_self_mitigated),
  };
}

/** The REVIEW game in a page of OP.GG's games: the player's champion, start and length all agree; the closest start wins. */
export function findSplitGame(answer: unknown, target: SplitTarget): Json | null {
  let best: { game: Json; off: number } | null = null;
  for (const game of arr((answer as Json | null)?.data)) {
    if (game.is_remake === true) continue;
    const started = Date.parse(str(game.created_at));
    const length = num(game.game_length_second);
    if (!Number.isFinite(started) || length === null) continue;
    const off = Math.abs(started - target.startedAt);
    if (off > SPLIT_START_SLACK_MS || Math.abs(length - target.durationSec) > SPLIT_LENGTH_SLACK_SEC) continue;
    if (!arr(game.participants).some((p) => num(p.champion_id) === target.championId)) continue;
    if (best === null || off < best.off) best = { game, off };
  }
  return best?.game ?? null;
}

/** The split for the REVIEW game, from one page of OP.GG's games. */
export function toOpggDamageSplit(answer: unknown, target: SplitTarget): DamageSplitAnswer {
  const game = findSplitGame(answer, target);
  if (game === null) return { kind: 'missing' };
  const parts = arr(game.participants);
  const mine = parts.find((p) => num(p.champion_id) === target.championId);
  const me = mine ? damageSide(mine) : null;
  if (me === null || !mine) return { kind: 'bare' };
  const theirs = target.opponentChampionId === null ? undefined : parts.find((p) => num(p.champion_id) === target.opponentChampionId && p.team_key !== mine.team_key);
  return { kind: 'split', split: { me, opponent: theirs ? damageSide(theirs) : null } };
}

/** Whole percents of physical, magic and true that add up to 100 (the largest remainders round up). */
export function splitPercents(side: Pick<DamageSide, 'physical' | 'magic' | 'true'>): { physical: number; magic: number; true: number } {
  const parts = [side.physical, side.magic, side.true];
  const sum = parts.reduce((a, b) => a + b, 0);
  if (sum <= 0) return { physical: 0, magic: 0, true: 0 };
  const raw = parts.map((v) => (v / sum) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  const short = 100 - out.reduce((a, b) => a + b, 0);
  for (let k = 0; k < short; k += 1) out[order[k].i] += 1;
  return { physical: out[0], magic: out[1], true: out[2] };
}

/** "MOSTLY MAGIC: 71% MAGIC, 23% PHYSICAL, 6% TRUE" (largest first); "MIXED" when no kind has more than half. */
export function splitHeadline(side: Pick<DamageSide, 'physical' | 'magic' | 'true'>): string {
  const pct = splitPercents(side);
  const kinds = (['physical', 'magic', 'true'] as const).map((k) => ({ k, v: pct[k] })).sort((a, b) => b.v - a.v);
  if (kinds[0].v === 0) return 'NO DAMAGE TO CHAMPIONS';
  const lead = kinds[0].v > 50 ? `MOSTLY ${kinds[0].k.toUpperCase()}` : 'MIXED';
  return `${lead}: ${kinds.map(({ k, v }) => `${v}% ${k.toUpperCase()}`).join(', ')}`;
}

/** OP.GG's spectate answer in LEAGUEBOT's shape. */
export function toOpggLive(data: Json, now: number): LiveGame | null {
  const game = data.data as Json | undefined;
  if (!game || !Array.isArray(game.participants)) return null;
  const created = Date.parse(str(game.created_at));
  const players: LivePlayer[] = (game.participants as Json[]).map((p) => {
    const summoner = (p.summoner ?? {}) as Json;
    const solo = arr(summoner.league_stats).find((l) => l.game_type === 'SOLORANKED');
    const tierInfo = (solo?.tier_info ?? {}) as Json;
    const tier = str(tierInfo.tier).toUpperCase();
    const runes = (p.rune_build ?? {}) as Json;
    const most = (p.most_champion_stat ?? null) as Json | null;
    const sameChampion = most !== null && num(most.id) === num(p.champion_id);
    return {
      team: p.team_key === 'RED' ? 200 : 100,
      championId: num(p.champion_id) ?? 0,
      name: str(summoner.game_name),
      tag: str(summoner.tagline),
      lane: opggLane(p.position),
      onRole: null,
      spells: nums(p.spells),
      primaryStyle: num(runes.primary_page_id),
      subStyle: num(runes.secondary_page_id),
      keystone: nums(runes.primary_rune_ids)[0] ?? null,
      rank: tier === '' ? null : { tier, division: num(tierInfo.division), lp: num(tierInfo.lp), wins: num(solo?.win), losses: num(solo?.lose) },
      championGames: sameChampion ? num(most?.play) : null,
      championWins: sameChampion ? num(most?.win) : null,
      lanes: [],
      party: null,
    };
  });
  const bans = arr(game.teams).flatMap((t) => nums(t.banned_champions));
  return {
    queueId: num(game.queue_id) ?? 0,
    lengthSec: Number.isFinite(created) ? Math.max(0, Math.round((now - created) / 1000)) : 0,
    fetchedAt: now,
    players,
    bans,
  };
}
