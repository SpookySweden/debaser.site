/**
 * LIVE's HOW THEY PLAY THE FIRST 15 (SPEC-leaguebot-20.md, feature 15): on a press, one enemy at a time, from their last
 * few games on the champion they are playing now: when they usually first go back, their gold and CS at 10, and where
 * their early kills and deaths happen, in words. Other people's games ("Other people's games" in the SPEC): shown only to
 * the visitor who pressed, kept in that browser's memory, asked inside a ceiling and never before the game has started.
 *
 * Pure: the summary, the sentences and the route's decision, apart from the network so the checks can drive them. The
 * answer carries numbers and places only, never another player's name.
 */

import type { LiveGame } from './live-types';
import type { MatchReview } from './review-types';
import { clock, firstBack, median } from './timescale';
import { placeWords } from './zones';

/** How many of the enemy's recent games on the champion are opened. */
export const FIRST_FIFTEEN_GAMES = 4;
/** "Early": before this second. */
export const EARLY_SEC = 15 * 60;
/** The minute the gold and CS are read at. */
export const AT_MINUTE = 10;

export type EarlyPlace = { atSec: number; where: string };

export type FirstFifteen = {
  /** Games read (each one counted where it can be). */
  games: number;
  /** The usual first trip back (median second), and in how many games one was seen. */
  firstBackSec: number | null;
  backGames: number;
  /** Median gold and CS at minute 10, and how many games reached it. */
  goldAt10: number | null;
  csAt10: number | null;
  at10Games: number;
  /** Their kills and deaths before minute 15, in time order, with the place in words from their own side. */
  kills: EarlyPlace[];
  deaths: EarlyPlace[];
  /** Games whose kills came with places (the whole game was read). */
  placeGames: number;
};

/** A place in words from the point of view of the player it happened to: their own side, or the other team's. */
export function ownPlaceWords(x: number, y: number, team: 100 | 200): string {
  return placeWords(x, y, team)
    .replace(/^your /, 'their own ')
    .replace(/, your side$/, ', their own side')
    .replace(/^their (?!own )/, "the other team's ")
    .replace(/, their side$/, ", the other team's side");
}

/** Where the looked-up player of a game sits in its ten (by champion and team: one of each per game). */
export function subjectIndex(review: MatchReview): number {
  return review.players.findIndex((p) => p.championId === review.me.championId && p.team === review.me.team);
}

/** The summary of one enemy's first fifteen minutes over the games read. */
export function firstFifteen(reviews: readonly MatchReview[]): FirstFifteen {
  const backs = reviews.map((r) => firstBack([r])).filter((s): s is number => s !== null && s < EARLY_SEC);
  const at10 = reviews.map((r) => r.frames.find((f) => f.minute === AT_MINUTE)).filter((f) => f !== undefined);
  const kills: EarlyPlace[] = [];
  const deaths: EarlyPlace[] = [];
  let placeGames = 0;
  for (const review of reviews) {
    const me = subjectIndex(review);
    if (!review.whole || me < 0) continue;
    placeGames += 1;
    for (const k of review.whole.kills) {
      if (k.atSec >= EARLY_SEC || k.x === null || k.y === null) continue;
      const where = ownPlaceWords(k.x, k.y, review.me.team);
      if (k.victim === me) deaths.push({ atSec: k.atSec, where });
      else if (k.killer === me) kills.push({ atSec: k.atSec, where });
    }
  }
  const byTime = (a: EarlyPlace, b: EarlyPlace) => a.atSec - b.atSec;
  return {
    games: reviews.length,
    firstBackSec: median(backs),
    backGames: backs.length,
    goldAt10: median(at10.map((f) => f.gold[0])),
    csAt10: median(at10.map((f) => f.cs[0])),
    at10Games: at10.length,
    kills: kills.sort(byTime),
    deaths: deaths.sort(byTime),
    placeGames,
  };
}

/** The place named most often, and how many times (the first named wins a tie). */
export function mostOften(places: readonly EarlyPlace[]): { where: string; times: number } | null {
  const counts = new Map<string, number>();
  for (const p of places) counts.set(p.where, (counts.get(p.where) ?? 0) + 1);
  let best: { where: string; times: number } | null = null;
  for (const [where, times] of counts) if (best === null || times > best.times) best = { where, times };
  return best;
}

const games = (n: number) => `${n} GAME${n === 1 ? '' : 'S'}`;
const thousands = (n: number) => Math.round(n).toLocaleString('en-GB');

/** One line per question, in the order the SPEC asks them (`key` names the line for the page and the checks). */
export function firstFifteenLines(f: FirstFifteen): { key: 'back' | 'ten' | 'deaths' | 'kills'; text: string }[] {
  const out: { key: 'back' | 'ten' | 'deaths' | 'kills'; text: string }[] = [];
  out.push({
    key: 'back',
    text: f.firstBackSec === null ? `FIRST BACK: NONE SEEN BEFORE 15:00 IN ${games(f.games)}` : `FIRST BACK: USUALLY AT ${clock(f.firstBackSec)} (SEEN IN ${f.backGames} OF ${games(f.games)})`,
  });
  out.push({
    key: 'ten',
    text:
      f.goldAt10 === null || f.csAt10 === null
        ? `AT ${AT_MINUTE}:00: NO GAME REACHED IT`
        : `AT ${AT_MINUTE}:00: ${thousands(f.goldAt10)} GOLD AND ${Math.round(f.csAt10)} CS (THE MIDDLE OF ${games(f.at10Games)})`,
  });
  const early = (kind: 'DEATHS' | 'KILLS', list: EarlyPlace[]) => {
    if (f.placeGames === 0) return `${kind} BEFORE 15:00: THE PLACES DIDN'T COME WITH THESE GAMES`;
    if (list.length === 0) return `${kind} BEFORE 15:00: NONE IN ${games(f.placeGames)}`;
    const top = mostOften(list);
    const most = top && top.times > 1 ? `, MOST OFTEN ${top.where.toUpperCase()} (${top.times})` : `, EACH IN A DIFFERENT PLACE`;
    return `${kind} BEFORE 15:00: ${list.length} IN ${games(f.placeGames)}${most}`;
  };
  out.push({ key: 'deaths', text: early('DEATHS', f.deaths) });
  out.push({ key: 'kills', text: early('KILLS', f.kills) });
  return out;
}

export const WHY_NO_GAME = 'LIVE shows no game for this player right now, so there is no enemy to read.';
export const WHY_NOT_STARTED = 'Only once the game has started: LEAGUEBOT reads nobody during the loading screen.';
export const WHY_NOT_ENEMY = 'Only an enemy in your game can be read here.';

/**
 * The route's decision, apart from the network. The game is the kept live answer for the player looked up (`asker`);
 * `index` is the enemy's place among its ten. A kept answer costs nothing; a fresh one counts against the visitor
 * (`allow`), then takes one of the site's hourly slots (`ceiling`).
 */
export async function decideFirstFifteen(o: {
  game: LiveGame | null;
  asker: { name: string; tag: string };
  index: number;
  fresh: boolean;
  allow: () => boolean;
  ceiling: { take(): boolean };
  whyCeiling: string;
  read: (enemy: { name: string; tag: string; championId: number }) => Promise<FirstFifteen>;
}): Promise<{ status: number; body: FirstFifteen | { error: string } }> {
  if (o.game === null) return { status: 409, body: { error: WHY_NO_GAME } };
  if (!(o.game.lengthSec > 0)) return { status: 409, body: { error: WHY_NOT_STARTED } };
  const same = (p: { name: string; tag: string }) => p.name.toLowerCase() === o.asker.name.toLowerCase() && p.tag.toLowerCase() === o.asker.tag.toLowerCase();
  const asker = o.game.players.find(same);
  const enemy = o.game.players[o.index];
  if (!asker || !enemy || enemy.team === asker.team) return { status: 409, body: { error: WHY_NOT_ENEMY } };
  if (o.fresh && !o.allow()) return { status: 429, body: { error: 'Too many look-ups in a minute. Wait a moment and try again.' } };
  if (o.fresh && !o.ceiling.take()) return { status: 429, body: { error: o.whyCeiling } };
  try {
    return { status: 200, body: await o.read({ name: enemy.name, tag: enemy.tag, championId: enemy.championId }) };
  } catch {
    return { status: 502, body: { error: "U.GG didn't answer, and only U.GG has their minute-by-minute games. Try again in a minute." } };
  }
}
