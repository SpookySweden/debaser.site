/**
 * The mock site's LEAGUEBOT answers (SPEC-leaguebot.md): one real player's recorded answers from U.GG and OP.GG
 * (2026-11-17), every Riot ID renamed (`MOCK PLAYER#EUW`, `PLAYER 1#EUW`, ...). Any Riot ID gets them, except a name
 * starting `nobody`, which is "not found", `blocked`, which is U.GG turning the server away (the browser's OP.GG look-up then
 * fills in), `fresh`, with no LP history anywhere, `broken`, where everything fails, and `down`, where the look-up itself fails
 * (no answer at all: the error box and its TRY AGAIN), so every state of the window can be seen.
 */

import type { RegionId } from '../regions';
import type { RiotId } from '../riot-id';
import type { LiveAnswer, LiveGame, MatchupGuide } from '../live-types';
import type { MatchReview } from '../review-types';
import type { ChampionGamesAnswer, Lane, LpPoint, MatchSummary, PlayerAnswer, Profile } from '../types';
import type { CcNote, NoteLine, PairAdvice } from '../advice-notes';
import type { TopPlayersAnswer } from '../top-players-answer';
import type { TimeGame } from '../timescale';
import { decideFirstFifteen, firstFifteen, type FirstFifteen } from '../first-fifteen';
import { toOpggDamageSplit, type DamageSplitAnswer, type SplitTarget } from '../opgg-site';
import { RANKS, toChampionMinutes, type ChampionMinutesAnswer, type RankId } from '../champion-minutes';
import championMinutes from './champion-minutes.json';
import { decideBuilds, type BuildSlice, type BuildsAnswer } from '../builds/ugg-overview';
import ahriNow from './builds/ahri-16_23.json';
import ahriBefore from './builds/ahri-16_22.json';
import patchNotes from './builds/notes-16_23.json';
import tagIndex from './builds/index-16_23.json';
import askWords from './builds/ask-16_23.json';
import { answerAfterLadder, answerPicked, answerQuestion, createAskLimits, lexiconFor, type AskAnswer } from '../builds/ask';
import { tagSearch, withTags, type TagAnswer, type TagIndex } from '../builds/tags';
import { withNotes, type PatchNotes, type PatchNotesAnswer } from '../builds/patch-notes';
import liveGame from './live-game.json';
import lpOpgg from './lp-opgg.json';
import lpUgg from './lp-ugg.json';
import matchReview from './match-review.json';
import matchReviewWhole from './match-review-whole.json';
import matchupGuide from './matchup-guide.json';
import brainLine from './brain/line.json';
import type { FirstLine, Sure } from '../brain/line';
import matches from './player-matches.json';

/** OP.GG's app server's few LP points (what the server had before U.GG's snapshots, 2026-11-17). */
const OPGG_APP_LP: LpPoint[] = [
  { at: '2026-11-06T15:11:38.000Z', tier: 'MASTER', division: 1, lp: 1260 },
  { at: '2026-11-09T18:31:48.000Z', tier: 'MASTER', division: 1, lp: 1305 },
  { at: '2026-11-12T21:41:42.000Z', tier: 'MASTER', division: 1, lp: 1455 },
  { at: '2026-11-16T16:01:46.000Z', tier: 'MASTER', division: 1, lp: 1815 },
];

/** The server's answer when U.GG answers: its rank snapshot after every game (recorded, 101 of them). */
export const MOCK_PROFILE: Omit<Profile, 'riotId' | 'region'> = {
  level: 619,
  iconId: 6621,
  ranks: [{ queue: 'SOLO', tier: 'GRANDMASTER', division: 1, lp: 1837, wins: 1149, losses: 1084, hotStreak: true }],
  lpHistory: lpUgg as LpPoint[],
  lpFrom: 'U.GG',
  pastSeasons: [
    { season: 31, tier: 'MASTER', division: 1, lp: 471 },
    { season: 29, tier: 'EMERALD', division: 1, lp: 14 },
    { season: 27, tier: 'DIAMOND', division: 4, lp: 88 },
    { season: 25, tier: 'EMERALD', division: 3, lp: 0 },
  ],
};

export const MOCK_MATCHES = matches as MatchSummary[];

/** The recorded game with the looked-up player standing in MOCK PLAYER's place, so the window finds them in it. */
function mockGame(id: RiotId): LiveGame {
  const game = liveGame as LiveGame;
  const me = game.players.find((p) => p.name === 'MOCK PLAYER');
  const players = game.players.map((p) => (p === me ? { ...p, name: id.name, tag: id.tag } : p));
  return { ...game, players, fetchedAt: Date.now() };
}

/**
 * A recorded ranked game in progress (renamed). A name starting `idle` is not in a game; `blocked` is U.GG turning the
 * server away, as on the live site (2026-11-17), so the browser's own OP.GG look-up takes over (`mockBrowserLive`).
 */
export async function mockLive(id: RiotId): Promise<LiveAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  const name = id.name.toLowerCase();
  if (name.startsWith('idle')) return { game: null, source: 'U.GG', notes: [], uggTrouble: null };
  if (name.startsWith('blocked')) return { game: null, source: 'OP.GG', notes: [], uggTrouble: 'HTTP 403' };
  return { game: mockGame(id), source: 'U.GG', notes: [], uggTrouble: null };
}

/** The browser's own OP.GG look-ups on the mock site: `blocked` answers (the games, the live game); `broken` fails too. */
export async function mockBrowserHistory(id: RiotId): Promise<MatchSummary[]> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  if (id.name.toLowerCase().startsWith('broken')) throw new Error('OP.GG did not answer');
  return MOCK_MATCHES;
}

/** OP.GG's point a day of LP (recorded, 11 days) as the browser reads it; `fresh` has none, `broken` fails. */
export async function mockBrowserLp(id: RiotId): Promise<LpPoint[]> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  const name = id.name.toLowerCase();
  if (name.startsWith('broken')) throw new Error('OP.GG did not answer');
  return name.startsWith('fresh') ? [] : (lpOpgg as LpPoint[]);
}

export async function mockBrowserLive(id: RiotId): Promise<LiveGame | null> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  if (id.name.toLowerCase().startsWith('broken')) throw new Error('OP.GG did not answer');
  const game = mockGame(id);
  // OP.GG's spectate answer carries no roles or duos.
  return { ...game, players: game.players.map((p) => ({ ...p, onRole: null, lanes: [], party: null })) };
}

/**
 * 12b on the mock site: a page shaped like OP.GG's site games (made-up players, numbers only) built round the REVIEW game,
 * then read by the real shaping (`toOpggDamageSplit`). OP.GG's start is 90 seconds after U.GG's and its length 4 seconds
 * longer, as a real pair can be; a decoy game on the same champion four hours earlier must not be taken. A name starting
 * `nosplit` gets the page without the game (the "hasn't got this game" line); `broken` fails (OP.GG not answering).
 */
export async function mockDamageSplit(id: RiotId, target: SplitTarget): Promise<DamageSplitAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const name = id.name.toLowerCase();
  if (name.startsWith('broken')) throw new Error('OP.GG did not answer');
  const stats = (physical: number, magic: number, total: number) => ({
    physical_damage_dealt_to_champions: physical,
    magic_damage_dealt_player: magic,
    total_damage_dealt_to_champions: total,
    damage_dealt_to_turrets: Math.round(total / 4),
    damage_dealt_to_objectives: Math.round(total / 2),
    total_damage_taken: Math.round(total * 1.1),
    damage_self_mitigated: Math.round(total * 0.6),
  });
  const fillers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((c) => c !== target.championId && c !== target.opponentChampionId).slice(0, target.opponentChampionId === null ? 9 : 8);
  const participants = [
    { champion_id: target.championId, team_key: 'BLUE', position: 'MID', summoner: { game_name: 'MOCK PLAYER', tagline: 'MOCK' }, stats: stats(4800, 15200, 21400) },
    ...(target.opponentChampionId === null ? [] : [{ champion_id: target.opponentChampionId, team_key: 'RED', position: 'MID', summoner: { game_name: 'MOCK RIVAL', tagline: 'MOCK' }, stats: stats(13100, 2200, 16900) }]),
    ...fillers.map((c, i) => ({ champion_id: c, team_key: i < 4 ? 'BLUE' : 'RED', position: '', summoner: { game_name: `MOCK ${i + 3}`, tagline: 'MOCK' }, stats: stats(9000, 3000, 12500) })),
  ];
  const game = { created_at: new Date(target.startedAt + 90_000).toISOString(), game_length_second: target.durationSec + 4, is_remake: false, participants };
  const decoy = { ...game, created_at: new Date(target.startedAt - 4 * 3_600_000).toISOString(), participants: participants.map((p) => ({ ...p, stats: stats(1, 1, 2) })) };
  return toOpggDamageSplit({ data: name.startsWith('nosplit') ? [decoy] : [game, decoy] }, target);
}

/** A real OP.GG guide (Lee Sin against Ambessa in the jungle), answered for any matchup on the mock site. */
export async function mockMatchup(lane: Lane, mine: number, theirs: number): Promise<MatchupGuide> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  return { ...(matchupGuide as MatchupGuide), lane, myChampionId: mine, opponentChampionId: theirs };
}

/** The patch brain's first line, made up (no count of U.GG's is ever in the repo), said for any matchup on the mock site. */
export async function mockFirstLine(mine: number, theirs: number): Promise<FirstLine> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  const { pct, half, sure, meetings, patches, countedTo, changes } = brainLine;
  return { kind: 'said', mine, theirs, pct, half, sure: sure as Sure, meetings, patches, countedTo, stale: false, changes: changes.map((c) => ({ championId: c.who === 'mine' ? mine : theirs, patch: c.patch, way: c.way as 'stronger' | 'weaker' })) };
}

/**
 * A recorded game in full (renamed), opened for any game on the mock site. `whole` is REVIEW's ask: another recorded
 * game, with every player's minutes, every kill with its place and every ward (SPEC-leaguebot-20.md, push 1).
 */
export async function mockReview(id: RiotId, matchId: string, whole = false): Promise<MatchReview> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  const review = (whole ? matchReviewWhole : matchReview) as MatchReview;
  const swap = <T extends { name: string; tag: string }>(p: T): T => (p.name === 'MOCK PLAYER' ? { ...p, name: id.name, tag: id.tag } : p);
  return { ...review, id: matchId, me: swap(review.me), players: review.players.map(swap) };
}

export async function mockPlayer(id: RiotId, region: RegionId): Promise<PlayerAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  const name = id.name.toLowerCase();
  if (name.startsWith('down')) throw new Error('LEAGUEBOT did not answer');
  // Step 2's "wrong server": a player called `elsewhere...` plays only on EUNE.
  if (name.startsWith('nobody') || (name.startsWith('elsewhere') && region !== 'EUNE')) return { profile: null, profileSource: null, matches: null, matchesSource: null, notFound: true, notes: [], uggTrouble: null };
  const twenty = "Only your last 20 games: U.GG isn't answering LEAGUEBOT's server right now.";
  if (name.startsWith('broken')) {
    return { profile: null, profileSource: null, matches: MOCK_MATCHES.slice(0, 20), matchesSource: 'OP.GG', notFound: false, notes: ['Neither OP.GG nor U.GG answered for the rank.', twenty], uggTrouble: 'timed out' };
  }
  if (name.startsWith('blocked')) {
    // As the live site answered on 2026-11-17: U.GG turns the server away; OP.GG's app server gives 20.
    return { profile: { riotId: id, region, ...MOCK_PROFILE, lpHistory: OPGG_APP_LP, lpFrom: 'OP.GG' }, profileSource: 'OP.GG', matches: MOCK_MATCHES.slice(0, 20), matchesSource: 'OP.GG', notFound: false, notes: [twenty], uggTrouble: 'HTTP 403' };
  }
  if (name.startsWith('fresh')) {
    // A player nobody has kept LP for yet: the chart's empty state.
    return { profile: { riotId: id, region, ...MOCK_PROFILE, lpHistory: [], lpFrom: null }, profileSource: 'OP.GG', matches: MOCK_MATCHES, matchesSource: 'U.GG', notFound: false, notes: [], uggTrouble: null };
  }
  return { profile: { riotId: id, region, ...MOCK_PROFILE }, profileSource: 'OP.GG', matches: MOCK_MATCHES, matchesSource: 'U.GG', notFound: false, notes: [], uggTrouble: null };
}

/**
 * A player's games on one champion on the mock site: the recorded games relabelled, a different slice per player so the
 * numbers differ. A name ending `3` has only three games (the "read loosely" line), one ending `7` none (the empty state).
 */
export async function mockChampionGames(id: RiotId, championId: number): Promise<ChampionGamesAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 250));
  const name = id.name.toLowerCase();
  const offset = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 60;
  const want = name.endsWith('7') ? 0 : name.endsWith('3') ? 3 : 20;
  const games = MOCK_MATCHES.slice(offset, offset + want).map((m) => ({ ...m, championId, players: [] }));
  return { matches: games, source: 'U.GG', notes: [], uggTrouble: null };
}

/**
 * TIME's sample on the mock site (SPEC-leaguebot-timescale.md): the recorded game ten times over, each copy varied the same
 * way every time for the same player (gold, CS and XP a little higher or lower, items bought sooner or later, the game
 * ending between minute 20 and 29, the skill order's first two swapped in every other game), so averages, thinning
 * samples and medians can be seen. A name ending `1` has one game, `3` three, `7` none; a name starting `blocked` is U.GG
 * down (no minute data from anywhere). For rule 14's suggestion (step 3), both play every game to its recorded end (so no
 * buy falls off a short game): a name starting `slow` buys at the recorded times in its wins and 2:30 later in its
 * losses (the suggestion shows), one starting `even` buys at the recorded times in every game (it doesn't).
 */
/** A second rune page for the mock TIME games: Arcane Comet, Manaflow Band, Transcendence, Gathering Storm; Domination. */
const COMET_PAGE: Pick<MatchReview, 'runes' | 'primaryStyle' | 'subStyle' | 'shards'> = { runes: [8229, 8226, 8210, 8236, 8139, 8106], primaryStyle: 8200, subStyle: 8100, shards: [5008, 5010, 5011] };

export async function mockTimeGames(id: RiotId, championId: number): Promise<{ games: MatchReview[]; asked: number; notes: string[] }> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const name = id.name.toLowerCase();
  if (name.startsWith('blocked')) return { games: [], asked: 10, notes: ["U.GG didn't answer, and only U.GG has the minute-by-minute detail. Try again in a minute."] };
  const want = name.endsWith('7') ? 0 : name.endsWith('3') ? 3 : name.endsWith('1') ? 1 : 10;
  const seed = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) + championId;
  const base = matchReview as MatchReview;
  const games: MatchReview[] = [];
  for (let i = 0; i < want; i += 1) {
    const f = 0.85 + ((seed + i * 37) % 30) / 100;
    const fixed = name.startsWith('slow') || name.startsWith('even');
    const last = fixed ? base.frames.length - 1 : Math.min(base.frames.length - 1, 20 + ((seed + i * 7) % 10));
    const durationSec = last * 60 + 30;
    const scale = (value: number, start = 0) => Math.round(start + (value - start) * f);
    const skills = i % 2 ? [base.skills[1], base.skills[0], ...base.skills.slice(2)] : base.skills;
    const win = (seed + i) % 2 === 0;
    const buyAt = (sec: number) => (name.startsWith('even') ? sec : name.startsWith('slow') ? sec + (win ? 0 : 150) : Math.round(sec / f));
    games.push({
      ...base,
      id: String(8_000_000_000 + seed * 100 + i),
      win,
      durationSec,
      me: { ...base.me, name: id.name, tag: id.tag, championId },
      frames: base.frames.slice(0, last + 1).map((frame) => ({
        minute: frame.minute,
        gold: [scale(frame.gold[0], 500), frame.gold[1]],
        cs: [scale(frame.cs[0]), frame.cs[1]],
        xp: [scale(frame.xp[0]), frame.xp[1]],
      })),
      buys: base.buys.map((b) => ({ ...b, atSec: b.atSec === 0 ? 0 : buyAt(b.atSec) })).filter((b) => b.atSec <= durationSec),
      skills,
      events: base.events.filter((e) => e.atSec <= durationSec),
      // R1201-38 part B: every third game on a second page (Arcane Comet with Gathering Storm), so TIME offers two.
      ...(i % 3 === 2 ? COMET_PAGE : {}),
    });
  }
  return { games, asked: want, notes: [] };
}

/**
 * VS TOP PLAYERS on the mock site: six made-up "top player" games (the recorded game, a little ahead of the player's) from
 * three players; for a name ending 3 the sources "refuse", so the fallback B answers with a usual build and why. With no
 * player (the champion panel, step 2), SUPPORT is the lane that "refuses", so that panel's fallback can be seen too.
 */
export async function mockTopPlayers(id: RiotId, championId: number, lane: Lane): Promise<TopPlayersAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (id.name.toLowerCase().endsWith('3') || (id.name === '' && lane === 'SUPPORT')) {
    return {
      kind: 'build',
      build: { lane, starter: [1056, 2003], core: [6655, 4645, 3089], boots: 3020, skills: ['Q', 'W', 'E', 'Q', 'Q', 'R', 'Q', 'E', 'Q', 'E', 'R', 'E', 'E', 'W', 'W', 'R', 'W', 'W'] },
      why: "The top players' games couldn't be read just now (the sites they come from refused or were slow).",
    };
  }
  const base = matchReview as MatchReview;
  const games: TimeGame[] = [];
  for (let i = 0; i < 6; i += 1) {
    const f = 1.1 + ((championId + i * 13) % 20) / 100;
    const last = Math.min(base.frames.length - 1, 22 + i);
    const durationSec = last * 60 + 10;
    const scale = (value: number, start = 0) => Math.round(start + (value - start) * f);
    games.push({
      id: String(9_000_000_000 + championId * 100 + i),
      win: i % 3 !== 0,
      durationSec,
      frames: base.frames.slice(0, last + 1).map((frame) => ({ minute: frame.minute, gold: [scale(frame.gold[0], 500), frame.gold[1]], cs: [scale(frame.cs[0]), frame.cs[1]], xp: [scale(frame.xp[0]), frame.xp[1]] })),
      buys: base.buys.map((b) => ({ ...b, atSec: b.atSec === 0 ? 0 : Math.round(b.atSec / f) })).filter((b) => b.atSec <= durationSec),
      skills: base.skills,
      events: base.events.filter((e) => e.atSec <= durationSec),
    });
  }
  return { kind: 'top', games, players: 3 };
}

/**
 * The Claude-written notes on the mock site: plainly marked samples (the real ones live in a folder on SERVER). The
 * mock player's own champion has a note against or with everyone; a picked champion whose alias starts with `Z` has no
 * file yet (the "not written yet" state).
 */
export async function mockAdvice(mine: string, theirs: string, side: PairAdvice['side']): Promise<PairAdvice> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  if (theirs.startsWith('Z')) return { side, lines: null, cc: null, model: null, patch: null, deep: false };
  const cc: CcNote[] = [
    { key: 'Q', type: 'slow', dodge: `Sample dodge line for ${theirs}'s Q on the mock site: step out of the line it is aimed along.` },
    { key: 'E', type: 'stun', dodge: `Sample dodge line for ${theirs}'s E: keep a minion between you, it stops on the first one hit.` },
  ];
  if (side === 'self') return { side, lines: null, cc, model: 'claude-opus-5-5', patch: '16.22.1', deep: true };
  const lines: NoteLine[] =
    side === 'with'
      ? [
          { mark: '+', text: `Sample note on the mock site: how ${mine} and ${theirs} work together shows here.` },
          { mark: '>', text: 'A second sample line: when to group, and who starts the fight.' },
        ]
      : [
          { mark: '!', text: `Sample note on the mock site: what ${theirs} threatens against ${mine} shows here.` },
          { mark: '+', text: 'A second sample line: the window where you are stronger.' },
          { mark: '>', text: 'A third sample line: one thing to try in this matchup.' },
        ];
  return { side, lines, cc, model: 'claude-opus-5-5', patch: '16.22.1', deep: side === 'against' };
}

/**
 * HOW THEY PLAY THE FIRST 15 on the mock site (SPEC-leaguebot-20.md, feature 15): the recorded whole game four times over,
 * each time read as a different player of its red team playing the enemy's champion (so the deaths and kills differ),
 * the trips back a little later each game. The same rules as the route (`decideFirstFifteen`): an enemy of the mock game
 * only, which has started. An enemy whose name ends `7` has no recent games on it.
 */
const FIRST_FIFTEEN_AS = [6, 8, 7, 4];

export async function mockFirstFifteen(id: RiotId, index: number): Promise<FirstFifteen> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const answer = await decideFirstFifteen({
    game: mockGame(id),
    asker: id,
    index,
    fresh: false,
    allow: () => true,
    ceiling: { take: () => true },
    whyCeiling: '',
    read: async (enemy) => {
      if (enemy.name.endsWith('7')) return firstFifteen([]);
      const base = matchReviewWhole as MatchReview;
      return firstFifteen(
        FIRST_FIFTEEN_AS.map((at, i) => {
          const me = { ...base.players[at], name: enemy.name, tag: enemy.tag, championId: enemy.championId };
          return { ...base, id: String(9_000_000_000 + i), me, players: base.players.map((p, j) => (j === at ? me : p)), buys: base.buys.map((b) => (b.atSec > 90 ? { ...b, atSec: b.atSec + i * 25 } : b)) };
        }),
      );
    },
  });
  if (answer.status !== 200 || 'error' in answer.body) throw new Error('error' in answer.body ? answer.body.error : 'Something went wrong.');
  return answer.body;
}

/**
 * Feature 12 THE CHAMPION'S USUAL on the mock site: one recorded champion-wide table (Lee Sin, jungle, Emerald and above)
 * answers every champion, lane and rank, its gold, CS and XP scaled a little by rank so the rank keys visibly change it.
 * Ambessa (799) has none, as U.GG really answered on 2026-12-05.
 */
export function mockChampionMinutes(championId: number, lane: Lane, rank: RankId): ChampionMinutesAnswer {
  if (championId === 799) return { kind: 'none' };
  const at = RANKS.findIndex((r) => r.id === rank);
  const scale = rank === 'emerald_plus' ? 1 : 0.94 + 0.012 * Math.max(0, at);
  const m = championMinutes.minutes as Record<string, unknown>;
  // Minute 0 stays as recorded: every game starts on the same 500 gold.
  const scaled = (key: string) => (m[key] as number[]).map((v, minute) => (minute === 0 ? v : Math.round(v * scale * 100) / 100));
  return toChampionMinutes({ minutes: { ...m, goldMinuteData: scaled('goldMinuteData'), csMinuteData: scaled('csMinuteData'), xpMinuteData: scaled('xpMinuteData') }, damage: championMinutes.damage }, championId, lane, rank);
}

/**
 * FIND A BUILD's mock (SPEC-leaguebot-builds.md, push 1): the recorded Ahri files (U.GG, 26.23 and 26.22, cut down;
 * champion-wide numbers only) answer for every champion, through the route's own decision, so the thin-patch rule and
 * the refusals behave as on the site. Ambessa (799) has no file, as a champion the run found nothing for.
 */
export async function mockBuild(championId: number, lane: Lane, rank: RankId): Promise<BuildsAnswer> {
  const answer = await decideBuilds({
    params: new URLSearchParams({ champion: String(championId), lane, rank }),
    latest: async () => ({ current: '16_23', previous: '16_22', read: '2026-12-05T00:00:00.000Z' }),
    slice: async (ugg) => (championId === 799 ? null : ({ ...(ugg === '16_23' ? ahriNow : ahriBefore), championId } as unknown as BuildSlice)),
  });
  if (answer.status !== 200) throw new Error((answer.body as { error: string }).error);
  return withTags(withNotes(answer.body as BuildsAnswer, patchNotes as PatchNotes), tagIndex as TagIndex);
}

/**
 * Click-a-tag search's mock (SPEC-leaguebot-builds.md, push 3): a small hand-made index in the script's shape (seven
 * builds, made-up games), searched by the route's own function.
 */
export async function mockTag(id: string): Promise<TagAnswer> {
  await new Promise((done) => setTimeout(done, 200));
  return tagSearch(tagIndex as TagIndex, id);
}

/**
 * PATCH NOTES' mock (SPEC-leaguebot-builds.md, push 2): a small hand-made notes file in the script's shape (Ahri and
 * Annie, two of the recorded build's items, its keystone, one thing no name matched), with made-up numbers.
 */
export async function mockPatchNotes(): Promise<PatchNotesAnswer> {
  await new Promise((done) => setTimeout(done, 200));
  return { kind: 'notes', notes: patchNotes as PatchNotes };
}

const mockLimits = createAskLimits();

/**
 * ASK's mock (SPEC-leaguebot-builds.md, push 4): the route's own matcher and ranking over the hand-made index, with
 * made-up 'also' phrases and its six champions' names; the limit counted for this page as the server counts a visitor.
 * There are no free models here (push 5): a question the matcher isn't sure of is answered as A QUICK GUESS, as the live
 * site answers it before the keys are in.
 */
export async function mockAsk(question: string): Promise<AskAnswer> {
  await new Promise((done) => setTimeout(done, 150));
  const room = mockLimits.take('mock');
  if (!room.ok) return { kind: 'limit', per: room.per, max: room.max, againAt: room.againAt };
  const index = tagIndex as TagIndex;
  return answerAfterLadder(answerQuestion(question, index, lexiconFor(index, askWords.also, askWords.names)), null, index);
}

export async function mockAskPicked(picked: { tags: string[]; lanes: string[]; champions: number[] }): Promise<AskAnswer> {
  await new Promise((done) => setTimeout(done, 150));
  return answerPicked({ tags: picked.tags, lanes: picked.lanes, champions: picked.champions.map(String) }, tagIndex as TagIndex);
}
