/**
 * TIME's `VS TOP PLAYERS` (SPEC-leaguebot-timescale.md, Q1 A as the coordinator took it, 2026-11-30): on a press, a few
 * recent games of OP.GG's top (Master and above) players on one champion, read minute by minute from U.GG, so the
 * player's numbers can be set beside theirs. Labelled `TOP PLAYERS · N games`, never "the champion's average".
 *
 * When that can't be had (a source refuses, is slow or changes shape, or the site's hourly ceiling is reached) the panel
 * falls back to B: OP.GG's usual build order for the champion and lane, without times. Both sources are unofficial and may
 * block or change (said once, in the SPEC). Server-side only; nothing is stored, the answer is kept in memory for the patch.
 */

import type { FetchLike } from '../../web/safe-fetch';
import type { Decoded } from '../opgg-decode';
import type { Region } from '../regions';
import type { TimeGame } from '../timescale';
import type { Lane } from '../types';
import { opggTool } from './opgg-mcp';
import { uggReview } from './review';
import { uggChampionMatches } from './ugg';

/** How many top players, and how many of each one's recent games on the champion. */
export const TOP_PLAYERS = 5;
export const GAMES_PER_TOP_PLAYER = 2;
/** Fresh champions the whole site may sample in an hour (one constant; each costs about 16 requests to the sources). */
export const TOP_PLAYER_CHAMPIONS_PER_HOUR = 18;
/** The gap between two requests to the sources while sampling. */
export const SPACING_MS = 300;

/** What `/api/leaguebot/top-players` answers lives in `../top-players-answer` (the browser names it there). */
import type { TopSample, UsualBuild, TopPlayersAnswer } from '../top-players-answer';
export type { TopSample, UsualBuild, TopPlayersAnswer };

type Obj = { [field: string]: Decoded };
const obj = (value: Decoded | undefined): Obj => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {});
const list = (value: Decoded | undefined): Decoded[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);
const str = (value: Decoded | undefined): string => (typeof value === 'string' ? value : '');
const ids = (value: Decoded | undefined): number[] => list(obj(list(value)[0]).ids).filter((v): v is number => typeof v === 'number');

/** The leaderboard's players with a Riot ID, in rank order. Exported for the checks. */
export function toLeaderboard(decoded: Decoded): { name: string; tag: string }[] {
  const out: { name: string; tag: string }[] = [];
  for (const row of list(obj(decoded).leaderboard).map(obj)) {
    const summoner = obj(row.summoner);
    const name = str(summoner.game_name).trim();
    const tag = str(summoner.tagline).trim();
    if (name !== '' && tag !== '' && name.length <= 16 && tag.length <= 5) out.push({ name, tag });
  }
  return out;
}

const POSITION: Record<Lane, string> = { TOP: 'top', JUNGLE: 'jungle', MID: 'mid', BOTTOM: 'adc', SUPPORT: 'support' };

/** OP.GG's usual build for a champion and lane (B), or null when the answer has no items. Exported for the checks. */
export function toUsualBuild(decoded: Decoded, lane: Lane): UsualBuild | null {
  const data = obj(obj(decoded).data);
  const skills = list(obj(list(data.skills)[0]).order).filter((v): v is string => typeof v === 'string' && /^[QWER]$/.test(v));
  const build = { lane, starter: ids(data.starter_items), core: ids(data.core_items), boots: ids(data.boots)[0] ?? null, skills: skills.slice(0, 18) };
  return build.core.length === 0 && build.starter.length === 0 ? null : build;
}

export async function opggUsualBuild(word: string, lane: Lane, fetchImpl?: FetchLike): Promise<UsualBuild | null> {
  const decoded = await opggTool(
    'lol_get_champion_analysis',
    { game_mode: 'ranked', champion: word, position: POSITION[lane], desired_output_fields: ['data.starter_items.{ids[]}', 'data.core_items.{ids[]}', 'data.boots.{ids[]}', 'data.skills.{order[]}'] },
    fetchImpl,
  );
  return toUsualBuild(decoded, lane);
}

/** A site-wide count of fresh samples in the last hour. */
export function createCeiling(perHour: number, now: () => number = Date.now) {
  let taken: number[] = [];
  return {
    /** True (and counted) when another fresh sample may start now. */
    take(): boolean {
      const t = now();
      taken = taken.filter((at) => at > t - 3_600_000);
      if (taken.length >= perHour) return false;
      taken.push(t);
      return true;
    },
  };
}

/** The reasons B gives (exported for the checks). */
export const WHY_REFUSED = "The top players' games couldn't be read just now (the sites they come from refused or were slow).";
export const WHY_CEILING = `LEAGUEBOT reads top players' games for ${TOP_PLAYER_CHAMPIONS_PER_HOUR} champions an hour across the whole site, and that's used up. Try again later.`;

/**
 * The route's decision, apart from the network so the checks can drive it. A kept sample costs nothing. A fresh one counts
 * against the visitor (`allow`), then takes one of the site's hourly slots; when the slots are used up, or the sample
 * fails, the answer is B with why. `null` means the visitor's own limit was reached.
 */
export async function decideTopPlayers(o: {
  fresh: boolean;
  allow: () => boolean;
  ceiling: { take(): boolean };
  sample: () => Promise<TopSample>;
  build: () => Promise<UsualBuild | null>;
}): Promise<TopPlayersAnswer | null> {
  let why = WHY_REFUSED;
  if (o.fresh && !o.allow()) return null;
  if (!o.fresh || o.ceiling.take()) {
    try {
      const sample = await o.sample();
      return { kind: 'top', games: sample.games, players: sample.players };
    } catch {
      // B below
    }
  } else {
    why = WHY_CEILING;
  }
  try {
    const build = await o.build();
    return build ? { kind: 'build', build, why } : { kind: 'build', build: null, why: `${why} OP.GG's usual build didn't come either.` };
  } catch {
    return { kind: 'build', build: null, why: `${why} OP.GG's usual build didn't come either.` };
  }
}

/**
 * `work(wait)` given at most `ms`: past that it is refused, and the `wait` it was handed throws from then on, so the sample
 * stops at its next gap instead of crawling on behind a refused answer.
 */
export function withinTime<T>(ms: number, work: (wait: (gap: number) => Promise<void>) => Promise<T>): Promise<T> {
  let stopped = false;
  const wait = async (gap: number) => {
    if (stopped) throw new Error('stopped');
    await new Promise((r) => setTimeout(r, gap));
    if (stopped) throw new Error('stopped');
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<T>((_, reject) => {
    timer = setTimeout(() => {
      stopped = true;
      reject(new Error('slow'));
    }, ms);
  });
  return Promise.race([work(wait), limit]).finally(() => clearTimeout(timer));
}

const trim = (game: { id: string; win: boolean; durationSec: number; frames: TimeGame['frames']; buys: TimeGame['buys']; skills: string[]; events: TimeGame['events'] }): TimeGame => ({
  id: game.id,
  win: game.win,
  durationSec: game.durationSec,
  frames: game.frames,
  buys: game.buys,
  skills: game.skills,
  events: game.events,
});

/**
 * The sample: OP.GG's leaderboard for the champion on this server, then for each of the first players U.GG's recent games
 * on it and each game's minutes, one request at a time with a gap. A player U.GG doesn't know is skipped. Throws when the
 * leaderboard can't be read or no game at all came.
 */
export async function topPlayerSample(region: Region, championId: number, word: string, fetchImpl?: FetchLike, wait = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<TopSample> {
  const board = toLeaderboard(
    await opggTool('lol_list_champion_leaderboard', { region: region.opgg.toUpperCase(), champion: word, desired_output_fields: ['leaderboard[].summoner.{game_name,tagline}'] }, fetchImpl),
  ).slice(0, TOP_PLAYERS);
  if (board.length === 0) throw new Error('no leaderboard');
  const games: TimeGame[] = [];
  let players = 0;
  for (const player of board) {
    await wait(SPACING_MS);
    let matches;
    try {
      matches = (await uggChampionMatches(player, region, championId, GAMES_PER_TOP_PLAYER, fetchImpl)).slice(0, GAMES_PER_TOP_PLAYER);
    } catch {
      continue;
    }
    let counted = false;
    for (const match of matches) {
      await wait(SPACING_MS);
      try {
        const review = await uggReview(player, region, match.id, match.version, fetchImpl);
        if (review && review.frames.length > 0) {
          games.push(trim(review));
          counted = true;
        }
      } catch {
        // one game missing: the rest still count
      }
    }
    if (counted) players += 1;
  }
  if (games.length === 0) throw new Error('no games');
  return { games, players };
}
