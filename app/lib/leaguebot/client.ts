/**
 * The window's door to LEAGUEBOT's routes (SPEC-leaguebot.md). On the mock site (`LEAGUEBOT_DATA_SOURCE` is mock) it answers
 * from recorded, renamed answers in `./fixtures/` instead, so the whole window can be built and proved with no network and
 * no live source. Browser-side; it never imports the server's fetching code.
 */

import { browserOpggDamageSplit, browserOpggHistory, browserOpggLive, browserOpggLpHistory } from './browser-opgg';
import type { DamageSplitAnswer, SplitTarget } from './opgg-site';
import { wantsBrowserLp, withBrowserHistory, withBrowserLive, withBrowserLp } from './fallback';
import { LEAGUEBOT_DATA_SOURCE } from './riot-id-store';
import type { RegionId } from './regions';
import type { RiotId } from './riot-id';
import type { LiveAnswer, MatchupGuide } from './live-types';
import type { FirstLine } from './brain/line';
import type { MatchReview } from './review-types';
import { browserStorage, MOCK_REVIEWS_KEY, reviewKey, REVIEWS_KEY, reviewThrough } from './review-store';
import type { PairAdvice } from './advice-notes';
import type { FirstFifteen } from './first-fifteen';
import type { ChampionMinutesAnswer, RankId } from './champion-minutes';
import type { AskAnswer } from './builds/ask';
import type { PatchNotesAnswer } from './builds/patch-notes';
import type { TagAnswer } from './builds/tags';
import type { BuildsAnswer } from './builds/ugg-overview';
import type { TopPlayersAnswer } from './top-players-answer';
import { STATS_GAMES, type ChampionGamesAnswer, type Lane, type MatchSummary, type PlayerAnswer } from './types';

export class LookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LookupError';
  }
}

async function getAnswer<T>(path: string, query: Record<string, string>): Promise<T> {
  const params = new URLSearchParams(query);
  let response: Response;
  try {
    response = await fetch(`${path}?${params.toString()}`, { cache: 'no-store' });
  } catch {
    throw new LookupError("Couldn't reach the site. Check your connection.");
  }
  const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || body === null) throw new LookupError(body?.error ?? 'Something went wrong. Try again in a minute.');
  return body;
}

export async function lookUpLive(id: RiotId, region: RegionId): Promise<LiveAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockLive, mockBrowserLive } = await import('./fixtures/mock-answers');
    return withBrowserLive(await mockLive(id), () => mockBrowserLive(id));
  }
  const answer = await getAnswer<LiveAnswer>('/api/leaguebot/live', { region, name: id.name, tag: id.tag });
  return withBrowserLive(answer, () => browserOpggLive(id, region));
}

export async function lookUpMatchup(lane: Lane, mine: number, theirs: number): Promise<MatchupGuide> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockMatchup } = await import('./fixtures/mock-answers');
    return mockMatchup(lane, mine, theirs);
  }
  return getAnswer<MatchupGuide>('/api/leaguebot/matchup', { lane, mine: String(mine), theirs: String(theirs) });
}

/** LIVE's first line from the patch brain: how often this champion wins against the lane opponent, or why it won't say. */
export async function lookUpFirstLine(lane: Lane, mine: number, theirs: number): Promise<FirstLine> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockFirstLine } = await import('./fixtures/mock-answers');
    return mockFirstLine(mine, theirs);
  }
  return getAnswer<FirstLine>('/api/leaguebot/first-line', { lane, mine: String(mine), theirs: String(theirs) });
}

/**
 * One finished game. `whole` is REVIEW's ask: the game minute by minute for all ten (SPEC-leaguebot-20.md, push 1). A
 * finished game never changes, so a whole answer is kept in this browser (`review-store.ts`) and the second opening of
 * the same game asks nobody. TIME opens ten games at a time and needs only the light answer: it asks without `whole`
 * and keeps nothing.
 */
export async function lookUpReview(id: RiotId, region: RegionId, matchId: string, version: string, whole = false): Promise<MatchReview> {
  const mock = LEAGUEBOT_DATA_SOURCE === 'mock';
  const ask = async (): Promise<MatchReview> => {
    if (mock) {
      const { mockReview } = await import('./fixtures/mock-answers');
      return mockReview(id, matchId, whole);
    }
    return getAnswer<MatchReview>('/api/leaguebot/match', { region, name: id.name, tag: id.tag, match: matchId, version, ...(whole ? { whole: '1' } : {}) });
  };
  if (!whole) return ask();
  return reviewThrough(browserStorage(), mock ? MOCK_REVIEWS_KEY : REVIEWS_KEY, reviewKey(region, id.name, id.tag, matchId), ask, (review) => review.whole !== undefined);
}

const splits = new Map<string, Promise<DamageSplitAnswer>>();

/**
 * 12b: a REVIEW game's damage split, read by this browser from OP.GG's site on a press (no route of the site's, nothing
 * from SERVER's address). A split is kept in memory for the window's life, so a second press on the same game asks
 * nobody; a failed read or a miss (OP.GG hasn't the game, or isn't giving its split) is not kept, so after a RENEW on
 * OP.GG the next press asks again.
 */
export function lookUpDamageSplit(id: RiotId, region: RegionId, target: SplitTarget): Promise<DamageSplitAnswer> {
  const key = `${region}:${id.name.toLowerCase()}#${id.tag.toLowerCase()}:${target.startedAt}:${target.championId}`;
  const kept = splits.get(key);
  if (kept) return kept;
  const ask =
    LEAGUEBOT_DATA_SOURCE === 'mock'
      ? import('./fixtures/mock-answers').then(({ mockDamageSplit }) => mockDamageSplit(id, target))
      : browserOpggDamageSplit(id, region, target);
  const answer = ask.then(
    (found) => {
      if (found.kind !== 'split') splits.delete(key);
      return found;
    },
    (error: unknown) => {
      splits.delete(key);
      throw error;
    },
  );
  splits.set(key, answer);
  return answer;
}

export async function lookUpPlayer(id: RiotId, region: RegionId, refresh = false): Promise<PlayerAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockPlayer } = await import('./fixtures/mock-answers');
    return mockPlayer(id, region);
  }
  return getAnswer<PlayerAnswer>('/api/leaguebot/player', { region, name: id.name, tag: id.tag, ...(refresh ? { refresh: '1' } : {}) });
}

/**
 * One player's recent games on one champion (the CHAMPION panel). When U.GG turns the server away, this browser reads the
 * player's last 60 ranked solo games from OP.GG itself and keeps that champion's: fewer, and solo queue only, so it says so.
 */
export async function lookUpChampionGames(id: RiotId, region: RegionId, championId: number): Promise<ChampionGamesAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockChampionGames } = await import('./fixtures/mock-answers');
    return mockChampionGames(id, championId);
  }
  const answer = await getAnswer<ChampionGamesAnswer>('/api/leaguebot/champion', { region, name: id.name, tag: id.tag, champion: String(championId) });
  if (answer.matches !== null) return answer;
  try {
    const games = (await browserOpggHistory(id, region, 60)).filter((m) => m.championId === championId);
    return { matches: games, source: 'OP.GG', notes: [`U.GG didn't answer: their ranked solo games on it from OP.GG's last 60 instead.`], uggTrouble: answer.uggTrouble };
  } catch {
    return { ...answer, notes: ["Neither U.GG nor OP.GG answered for this player's games."] };
  }
}

/** How many of a player's games on one champion TIME averages (SPEC-leaguebot-timescale.md, Q3: the last 10). */
export const TIME_GAMES = 10;

/** TIME's sample: the games read in full, how many were asked for, and plain notes on any that didn't come. */
export type TimeSample = { games: MatchReview[]; asked: number; notes: string[] };

/**
 * A player's last `TIME_GAMES` games on one champion, each read minute by minute from U.GG (as REVIEW reads one), three at
 * a time. The list comes from U.GG's games on that champion, or else from the history already on screen. Each game is
 * kept a day on the server, so picking the champion again costs nothing; a fresh pick costs up to 11 of the visitor's 20
 * look-ups a minute, and when the limit is reached the games that came are used and the note says so.
 */
export async function lookUpTimeGames(id: RiotId, region: RegionId, championId: number, history: MatchSummary[] | null): Promise<TimeSample> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockTimeGames } = await import('./fixtures/mock-answers');
    return mockTimeGames(id, championId);
  }
  let list: MatchSummary[] = [];
  try {
    const answer = await lookUpChampionGames(id, region, championId);
    // OP.GG's list can't be opened on U.GG minute by minute: the history (read from U.GG) is the fallback.
    if (answer.source === 'U.GG' && answer.matches) list = answer.matches;
  } catch {
    // the history below
  }
  if (list.length === 0 && history) list = history.filter((m) => m.championId === championId);
  list = [...list].sort((a, b) => b.at - a.at).slice(0, TIME_GAMES);
  const games: MatchReview[] = [];
  let failed = 0;
  let limited = false;
  let next = 0;
  const worker = async () => {
    while (next < list.length && !limited) {
      const match = list[next++];
      try {
        games.push(await lookUpReview(id, region, match.id, match.version));
      } catch (error) {
        if (error instanceof LookupError && /too many/i.test(error.message)) limited = true;
        failed += 1;
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const notes: string[] = [];
  const missing = list.length - games.length;
  if (limited) notes.push(`Only ${games.length} of ${list.length} games came: the site's limit of 20 look-ups a minute was reached. Pick the champion again in a minute for the rest.`);
  else if (failed > 0 || missing > 0) notes.push(`${missing} of ${list.length} games didn't come from U.GG: the numbers are from the other ${games.length}.`);
  games.sort((a, b) => Number(b.id) - Number(a.id));
  return { games, asked: list.length, notes };
}

/**
 * TIME's VS TOP PLAYERS, only on a press: a few recent games of OP.GG's top players on the champion, or (when they can't be
 * had) OP.GG's usual build order without times, with why. Kept for the patch on the server.
 */
/** `id` is the player looked up, or null for a champion picked without one (step 2): the route itself never needs it. */
export async function lookUpTopPlayers(id: RiotId | null, region: RegionId, championId: number, lane: Lane, patch: string): Promise<TopPlayersAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockTopPlayers } = await import('./fixtures/mock-answers');
    return mockTopPlayers(id ?? { name: '', tag: '' }, championId, lane);
  }
  return getAnswer<TopPlayersAnswer>('/api/leaguebot/top-players', { region, champion: String(championId), lane, patch });
}

/** Feature 12's answers this page has had: a second look at the same champion, lane and rank asks nobody. */
const championMinutesSeen = new Map<string, Promise<ChampionMinutesAnswer>>();

/**
 * THE CHAMPION'S USUAL (feature 12): what players of a champion in a lane and rank usually have at each minute, and its
 * damage split. Champion-wide, so nobody is named in the ask. Kept for the patch on the server and for the page here.
 */
export function lookUpChampionMinutes(championId: number, lane: Lane, rank: RankId, patch: string): Promise<ChampionMinutesAnswer> {
  const key = `${patch}:${championId}:${lane}:${rank}`;
  const kept = championMinutesSeen.get(key);
  if (kept) return kept;
  const asking =
    LEAGUEBOT_DATA_SOURCE === 'mock'
      ? import('./fixtures/mock-answers').then(({ mockChampionMinutes }) => mockChampionMinutes(championId, lane, rank))
      : // The server picks the patch itself; `patch` only keys this page's memory.
        getAnswer<ChampionMinutesAnswer>('/api/leaguebot/champion-minutes', { champion: String(championId), lane, rank });
  championMinutesSeen.set(key, asking);
  // A failed ask, or "none", is not kept: the next look asks again.
  asking.then(
    (answer) => {
      if (answer.kind !== 'minutes') championMinutesSeen.delete(key);
    },
    () => championMinutesSeen.delete(key),
  );
  return asking;
}

const buildsSeen = new Map<string, Promise<BuildsAnswer>>();

/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, push 1): a champion's most played build for a lane and rank, this patch and
 * last. The route only reads files SERVER's per-patch run wrote, so the ask reaches nobody outside. Kept for the page;
 * a failure or "none" is not kept.
 */
export function lookUpBuild(championId: number, lane: Lane, rank: RankId): Promise<BuildsAnswer> {
  const key = `${championId}:${lane}:${rank}`;
  const kept = buildsSeen.get(key);
  if (kept) return kept;
  const asking =
    LEAGUEBOT_DATA_SOURCE === 'mock'
      ? import('./fixtures/mock-answers').then(({ mockBuild }) => mockBuild(championId, lane, rank))
      : getAnswer<BuildsAnswer>('/api/leaguebot/builds', { champion: String(championId), lane, rank });
  buildsSeen.set(key, asking);
  asking.then(
    (answer) => {
      if (answer.kind !== 'found') buildsSeen.delete(key);
    },
    () => buildsSeen.delete(key),
  );
  return asking;
}

const tagsSeen = new Map<string, Promise<TagAnswer>>();

/**
 * Click-a-tag search (SPEC-leaguebot-builds.md, push 3): the builds of this patch that carry one tag, read from the index
 * SERVER's per-patch run wrote. Kept for the page; a failure or "none" is not kept.
 */
export function lookUpTag(id: string): Promise<TagAnswer> {
  const kept = tagsSeen.get(id);
  if (kept) return kept;
  const asking =
    LEAGUEBOT_DATA_SOURCE === 'mock'
      ? import('./fixtures/mock-answers').then(({ mockTag }) => mockTag(id))
      : getAnswer<TagAnswer>('/api/leaguebot/builds', { tag: id });
  tagsSeen.set(id, asking);
  asking.then(
    (answer) => {
      if (answer.kind !== 'tag') tagsSeen.delete(id);
    },
    () => tagsSeen.delete(id),
  );
  return asking;
}

/**
 * ASK FOR A BUILD (SPEC-leaguebot-builds.md, push 4): a plain-word question read on the server by the quick matcher into
 * tags, lanes and champions, answered with this patch's builds that fit. Counted against the visitor's hourly and daily
 * limit; never kept, so asking again reads again.
 */
export function askForBuild(question: string): Promise<AskAnswer> {
  return LEAGUEBOT_DATA_SOURCE === 'mock'
    ? import('./fixtures/mock-answers').then(({ mockAsk }) => mockAsk(question))
    : getAnswer<AskAnswer>('/api/leaguebot/ask', { q: question });
}

/** What a visitor kept of a reading after taking tags off, searched again. Never counted against the limit. */
export function askPicked(picked: { tags: string[]; lanes: string[]; champions: number[] }): Promise<AskAnswer> {
  return LEAGUEBOT_DATA_SOURCE === 'mock'
    ? import('./fixtures/mock-answers').then(({ mockAskPicked }) => mockAskPicked(picked))
    : getAnswer<AskAnswer>('/api/leaguebot/ask', { tags: picked.tags.join(','), lanes: picked.lanes.join(','), champions: picked.champions.join(',') });
}

let patchNotesSeen: Promise<PatchNotesAnswer> | null = null;

/**
 * PATCH NOTES (SPEC-leaguebot-builds.md, push 2): this patch's whole notes, read from the file SERVER's per-patch run
 * wrote. Asked once a page; a failure or "none" is not kept.
 */
export function lookUpPatchNotes(): Promise<PatchNotesAnswer> {
  if (patchNotesSeen) return patchNotesSeen;
  const asking =
    LEAGUEBOT_DATA_SOURCE === 'mock'
      ? import('./fixtures/mock-answers').then(({ mockPatchNotes }) => mockPatchNotes())
      : getAnswer<PatchNotesAnswer>('/api/leaguebot/builds', { notes: 'all' });
  patchNotesSeen = asking;
  asking.then(
    (answer) => {
      if (answer.kind !== 'notes') patchNotesSeen = null;
    },
    () => {
      patchNotesSeen = null;
    },
  );
  return asking;
}

/** Feature 15's answers this page has had, by enemy and champion: kept in this browser's memory only, so a second pick asks nobody. */
const firstFifteenSeen = new Map<string, FirstFifteen>();
const firstFifteenKey = (region: RegionId, enemy: { name: string; tag: string; championId: number }) => `${region}:${enemy.name.toLowerCase()}#${enemy.tag.toLowerCase()}:${enemy.championId}`;

/** What this page already read about this enemy, or null (asks nobody). */
export const keptFirstFifteen = (region: RegionId, enemy: { name: string; tag: string; championId: number }): FirstFifteen | null => firstFifteenSeen.get(firstFifteenKey(region, enemy)) ?? null;

/**
 * LIVE's HOW THEY PLAY THE FIRST 15, only on a press: `id` is the player LIVE looked up, `index` the enemy's place among
 * the game's ten. The server reads the enemy from the live game itself, so `enemy` only names what is kept here.
 */
export async function lookUpFirstFifteen(id: RiotId, region: RegionId, index: number, enemy: { name: string; tag: string; championId: number }): Promise<FirstFifteen> {
  const seen = firstFifteenKey(region, enemy);
  const kept = firstFifteenSeen.get(seen);
  if (kept) return kept;
  let answer: FirstFifteen;
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockFirstFifteen } = await import('./fixtures/mock-answers');
    answer = await mockFirstFifteen(id, index).catch((failure: unknown) => {
      throw new LookupError(failure instanceof Error ? failure.message : 'Something went wrong. Try again in a minute.');
    });
  } else {
    answer = await getAnswer<FirstFifteen>('/api/leaguebot/first-fifteen', { region, name: id.name, tag: id.tag, player: String(index) });
  }
  firstFifteenSeen.set(seen, answer);
  return answer;
}

/** The Claude-written notes for your champion and the picked one, by Data Dragon's aliases. */
export async function lookUpAdvice(mine: string, theirs: string, side: PairAdvice['side']): Promise<PairAdvice> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockAdvice } = await import('./fixtures/mock-answers');
    return mockAdvice(mine, theirs, side);
  }
  return getAnswer<PairAdvice>('/api/leaguebot/advice', { mine, theirs, side });
}

/** True when the window should fill the game list out from the browser (U.GG turned the server away). */
export function wantsBrowserHistory(answer: PlayerAnswer): boolean {
  return !answer.notFound && answer.uggTrouble !== null && (answer.matches?.length ?? 0) < STATS_GAMES;
}

/** True when the window should fill anything in from this browser: the game list, or LP over time. */
export function wantsBrowserFill(answer: PlayerAnswer): boolean {
  return wantsBrowserHistory(answer) || wantsBrowserLp(answer);
}

/**
 * The game list ALONE filled out by this browser: no LP over time. For a second player set beside the first (COMPARE WITH
 * ANOTHER PLAYER), whose LP is never shown, so OP.GG is not asked for it.
 */
export async function fillGames(answer: PlayerAnswer, id: RiotId, region: RegionId): Promise<PlayerAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockBrowserHistory } = await import('./fixtures/mock-answers');
    return withBrowserHistory(answer, () => mockBrowserHistory(id));
  }
  return withBrowserHistory(answer, () => browserOpggHistory(id, region));
}

/**
 * The game list filled out to 100, and LP over time filled from OP.GG's point a day, by this browser. The window shows the
 * server's answer first and swaps this in when it arrives (five pages of games take several seconds).
 */
export async function fillHistory(answer: PlayerAnswer, id: RiotId, region: RegionId): Promise<PlayerAnswer> {
  if (LEAGUEBOT_DATA_SOURCE === 'mock') {
    const { mockBrowserHistory, mockBrowserLp } = await import('./fixtures/mock-answers');
    const games = wantsBrowserHistory(answer) ? await withBrowserHistory(answer, () => mockBrowserHistory(id)) : answer;
    return withBrowserLp(games, () => mockBrowserLp(id));
  }
  const games = wantsBrowserHistory(answer) ? await withBrowserHistory(answer, () => browserOpggHistory(id, region)) : answer;
  return withBrowserLp(games, () => browserOpggLpHistory(id, region));
}
