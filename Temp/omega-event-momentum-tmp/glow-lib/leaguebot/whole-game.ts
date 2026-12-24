/**
 * What REVIEW works out from the whole game (SPEC-leaguebot-20.md, push 1): all ten players at any minute, each of your
 * deaths read one by one, your wards by kind and phase, and your damage minute by minute with the fights picked out.
 * Everything here is worked out from U.GG's once-a-minute samples and its list of kills and wards, so a number that
 * leans on a sample (who was near, gold in your pocket) is an estimate and the page says "about". No score or rating of
 * any player is made or passed on here. Pure: no React, no fetch.
 */

import type { MatchReview, PlayerMinute, ReviewKill } from './review-types';
import { sameRiotId } from './riot-id';
import type { ItemBook } from './timescale';
import { mapDistance, placeWords } from './zones';

export type WholeMeasure = 'gold' | 'xp' | 'cs' | 'damage' | 'taken';

/** What ALL TEN can be put in order by, with the word LEAGUEBOT prints for each. */
export const WHOLE_MEASURES: readonly { id: WholeMeasure; word: string }[] = [
  { id: 'gold', word: 'GOLD' },
  { id: 'xp', word: 'XP' },
  { id: 'cs', word: 'CS' },
  { id: 'damage', word: 'ALL DAMAGE' },
  { id: 'taken', word: 'DAMAGE TAKEN' },
];

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** Your place in `review.players`, or -1. */
export const meIndex = (review: MatchReview): number => review.players.findIndex((p) => sameRiotId(p, review.me));

/** The last minute the whole game has a row for (0 when there is none). */
export const lastWholeMinute = (review: MatchReview): number => Math.max(0, (review.whole?.minutes.length ?? 1) - 1);

const rowsAt = (review: MatchReview, minute: number): PlayerMinute[] => {
  const minutes = review.whole?.minutes ?? [];
  return minutes[Math.max(0, Math.min(minutes.length - 1, Math.round(minute)))] ?? [];
};

/** All ten at a minute, the most of `by` first. `player` is the place in `review.players`. */
export function tenAt(review: MatchReview, minute: number, by: WholeMeasure): { player: number; at: PlayerMinute }[] {
  return rowsAt(review, minute)
    .map((at, player) => ({ player, at }))
    .sort((a, b) => b.at[by] - a.at[by] || a.player - b.player);
}

/** ALL TEN's one sentence: who had the most of the measure at that minute, by how much, and where you stood. */
export function tenHeadline(review: MatchReview, minute: number, by: WholeMeasure, nameOf: (championId: number) => string): string {
  const order = tenAt(review, minute, by);
  const me = meIndex(review);
  if (order.length < 2 || me < 0) return 'No minute-by-minute numbers for all ten players in this game.';
  // In a sentence the measure is in small letters, except the two that are initials (XP, CS).
  const key = WHOLE_MEASURES.find((m) => m.id === by)?.word ?? by;
  const word = key.length <= 2 ? key : key.toLowerCase();
  const [first, second] = order;
  const gap = first.at[by] - second.at[by];
  const side = (player: number) => (review.players[player].team === review.me.team ? 'your team' : 'their team');
  const mine = order.findIndex((row) => row.player === me) + 1;
  // Level at the top (every player at 0:00, for one): nobody "had the most", so it says who was level.
  const level = order.filter((row) => row.at[by] === first.at[by]);
  if (level.length > 1) {
    const each = `${thousands(first.at[by])} each`;
    if (level.length === order.length) return `At ${minute}:00 all ten were level on ${word}: ${each}.`;
    if (level.some((row) => row.player === me)) return `At ${minute}:00 you and ${level.length - 1} other${level.length > 2 ? 's' : ''} were level on the most ${word}: ${each}.`;
    return `At ${minute}:00 ${level.length} players were level on the most ${word}: ${each}. You were ${ordinal(mine)} of ten with ${thousands(order[mine - 1].at[by])}.`;
  }
  if (first.player === me) {
    return `At ${minute}:00 you had the most ${word} of all ten: ${thousands(first.at[by])}, ${thousands(gap)} more than ${nameOf(review.players[second.player].championId)} (${side(second.player)}).`;
  }
  return `At ${minute}:00 ${nameOf(review.players[first.player].championId)} (${side(first.player)}) had the most ${word}: ${thousands(first.at[by])}, ${thousands(gap)} more than the next. You were ${ordinal(mine)} of ten with ${thousands(order[mine - 1].at[by])}.`;
}

/**
 * Gold spent on the items bought up to `sec`: each item's price less the parts already held (a missing part's own held
 * parts count too, as the shop does). Selling isn't in the data, so this can run a little high late in a game.
 */
export function spentAt(buys: MatchReview['buys'], sec: number, book: ItemBook): number {
  const bag: number[] = [];
  let spent = 0;
  const credit = (id: number, depth: number): number => {
    const at = bag.indexOf(id);
    if (at >= 0) {
      bag.splice(at, 1);
      return book.get(id)?.gold ?? 0;
    }
    if (depth > 4) return 0;
    return (book.get(id)?.from ?? []).reduce((sum, part) => sum + credit(part, depth + 1), 0);
  };
  for (const buy of buys) {
    if (buy.atSec > sec) break;
    const facts = book.get(buy.itemId);
    if (!facts) continue;
    const parts = facts.from.reduce((sum, part) => sum + credit(part, 0), 0);
    spent += Math.max(0, facts.gold - parts);
    if (!facts.consumable) bag.push(buy.itemId);
  }
  return spent;
}

/** How close a sampled teammate must have stood to count as "near" a death, in map units (about a screen and a half). */
export const NEAR = 2500;

export type DeathRead = {
  atSec: number;
  /** `their bottom-side jungle`; null when the source gave no place. */
  place: string | null;
  /** Places in `review.players`. `killer` is null for an execution (a tower or a monster). */
  killer: number | null;
  helpers: number[];
  /** You and your killer at the minute mark before the death. */
  myGold: number;
  myLevel: number;
  killerGold: number | null;
  killerLevel: number | null;
  /**
   * About how much gold you were carrying: what you had earned at the minute mark before, less what your items had cost
   * by the death itself (so a shop trip just before it counts, and the number runs a little low rather than high).
   * null without item prices.
   */
  pocket: number | null;
  /** Enemies who took part: the killer and their helpers. */
  enemies: number;
  /** About how many teammates stood within `NEAR` of the place at the nearest minute mark; null without positions. */
  alliesNear: number | null;
  /** More enemies took part than you and the teammates near you. null when it can't be told. */
  outnumbered: boolean | null;
};

/** Each of your deaths, in order. */
export function deathsOf(review: MatchReview, book: ItemBook | null): DeathRead[] {
  const whole = review.whole;
  const me = meIndex(review);
  if (!whole || me < 0) return [];
  const myTeam = review.me.team;
  return whole.kills
    .filter((kill) => kill.victim === me)
    .sort((a, b) => a.atSec - b.atSec)
    .map((kill: ReviewKill) => {
      const before = rowsAt(review, Math.floor(kill.atSec / 60));
      const nearest = rowsAt(review, Math.round(kill.atSec / 60));
      const enemySide = (player: number) => review.players[player]?.team !== myTeam;
      const enemies = [kill.killer, ...kill.helpers].filter((p): p is number => p !== null && enemySide(p)).length;
      const here = kill.x !== null && kill.y !== null ? { x: kill.x, y: kill.y } : null;
      const alliesNear = here
        ? nearest.filter((row, player) => player !== me && review.players[player]?.team === myTeam && row.x !== null && row.y !== null && mapDistance({ x: row.x, y: row.y }, here) <= NEAR).length
        : null;
      const mine = before[me];
      const theirs = kill.killer !== null ? before[kill.killer] : undefined;
      return {
        atSec: kill.atSec,
        place: here ? placeWords(here.x, here.y, myTeam) : null,
        killer: kill.killer,
        helpers: kill.helpers,
        myGold: mine?.gold ?? 0,
        myLevel: mine?.level ?? 0,
        killerGold: theirs?.gold ?? null,
        killerLevel: theirs?.level ?? null,
        pocket: book && mine ? Math.max(0, mine.gold - spentAt(review.buys, kill.atSec, book)) : null,
        enemies,
        alliesNear,
        outnumbered: alliesNear === null || enemies === 0 ? null : enemies > 1 + alliesNear,
      };
    });
}

/** DEATHS' one sentence. */
export function deathsHeadline(deaths: DeathRead[]): string {
  if (deaths.length === 0) return "You didn't die in this game.";
  const told = deaths.filter((d) => d.outnumbered !== null);
  const outnumbered = told.filter((d) => d.outnumbered).length;
  const alone = deaths.filter((d) => d.alliesNear === 0).length;
  const many = deaths.length === 1 ? 'your one death' : `your ${deaths.length} deaths`;
  if (told.length === 0) return `${deaths.length === 1 ? 'One death' : `${deaths.length} deaths`}: the source gave no places for them, so who was near can't be told.`;
  return `About ${outnumbered} of ${many} ${outnumbered === 1 ? 'was' : 'were'} outnumbered${alone > 0 ? `, and in ${alone} no teammate was near` : ''}.`;
}

/** Who killed you and where, in words (the clock is printed beside it): `by Lee Sin and 1 more, in their top-side jungle`. */
export function deathWords(death: DeathRead, review: MatchReview, nameOf: (championId: number) => string): string {
  const champion = (player: number | null) => (player === null ? null : nameOf(review.players[player]?.championId ?? 0));
  const killer = champion(death.killer);
  const helpers = death.helpers.length;
  const by = killer ? `by ${killer}${helpers > 0 ? ` and ${helpers} more` : ''}` : helpers > 0 ? `executed, with ${helpers} of their team taking part` : 'executed (a tower or a monster)';
  return `${by}${death.place ? `, in ${death.place}` : ''}`;
}

export type WardRead = { trinket: number; sight: number; control: number; other: number; placed: number; cleared: number; /** Placed before 10:00, from 10:00 to 20:00, after 20:00. */ phases: [number, number, number] };

/** One player's wards: what they placed by kind and by phase of the game, and how many of the other team's they cleared. */
export function wardsOf(review: MatchReview, player: number): WardRead {
  const read: WardRead = { trinket: 0, sight: 0, control: 0, other: 0, placed: 0, cleared: 0, phases: [0, 0, 0] };
  for (const ward of review.whole?.wards ?? []) {
    if (ward.player !== player) continue;
    if (ward.cleared) read.cleared += 1;
    else {
      read[ward.kind] += 1;
      read.placed += 1;
      read.phases[ward.atSec < 600 ? 0 : ward.atSec < 1200 ? 1 : 2] += 1;
    }
  }
  return read;
}

/** WARDS' one sentence: yours against your lane opponent's when there is one. */
export function wardsHeadline(mine: WardRead, theirs: WardRead | null, opponentName: string | null): string {
  const said = `You placed ${mine.placed} ward${mine.placed === 1 ? '' : 's'} (${mine.control} control) and cleared ${mine.cleared}`;
  if (!theirs || !opponentName) return `${said}.`;
  return `${said}; ${opponentName} placed ${theirs.placed} (${theirs.control} control) and cleared ${theirs.cleared}.`;
}

/**
 * One player's minute (not the running total). `dealt` is ALL damage dealt in it, minions and monsters included: U.GG's
 * per-minute field is named for champions but adds up to several times the scoreboard's damage to champions (checked
 * against a recorded game, 2026-12-01), so LEAGUEBOT calls it what it is. `taken` matches the scoreboard exactly.
 */
export type DamageMinute = { minute: number; dealt: number; taken: number };

/** One player's damage dealt (to anything) and damage taken in each minute. `minute` 12 is the minute from 11:00 to 12:00. */
export function damageOf(review: MatchReview, player: number): DamageMinute[] {
  const minutes = review.whole?.minutes ?? [];
  const out: DamageMinute[] = [];
  for (let m = 1; m < minutes.length; m += 1) {
    const now = minutes[m][player];
    const before = minutes[m - 1][player];
    if (!now || !before) continue;
    out.push({ minute: m, dealt: Math.max(0, now.damage - before.damage), taken: Math.max(0, now.taken - before.taken) });
  }
  return out;
}

/** A player's share of their team's damage to champions over the whole game (the scoreboard's numbers), 0 to 1. */
export function championShare(review: MatchReview, player: number): number | null {
  const mine = review.players[player];
  if (!mine) return null;
  const team = review.players.reduce((sum, p) => (p.team === mine.team ? sum + p.damage : sum), 0);
  return team > 0 ? mine.damage / team : null;
}

/** A minute counts as a fight when the damage you took in it is at least this much and twice your usual minute. */
export const FIGHT_FLOOR = 500;

export type Fight = { minute: number; dealt: number; taken: number; kills: number; assists: number; died: boolean };

/**
 * The minutes you were in a fight, in time order, at most `most` (the heaviest kept): a minute where the damage you
 * took jumped, or one where you got a kill, helped with one or died.
 */
export function fightsOf(review: MatchReview, player: number, most = 6): Fight[] {
  const minutes = damageOf(review, player);
  const sorted = minutes.map((m) => m.taken).sort((a, b) => a - b);
  const usual = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;
  const kills = review.whole?.kills ?? [];
  // The last row holds the totals at the end of the game, so it takes the kills of the part-minute after it too.
  const lastMinute = minutes.length > 0 ? minutes[minutes.length - 1].minute : 0;
  return minutes
    .map((m) => {
      const inMinute = kills.filter((kill) => kill.atSec >= (m.minute - 1) * 60 && (m.minute === lastMinute || kill.atSec < m.minute * 60));
      return {
        minute: m.minute,
        dealt: m.dealt,
        taken: m.taken,
        kills: inMinute.filter((kill) => kill.killer === player).length,
        assists: inMinute.filter((kill) => kill.helpers.includes(player)).length,
        died: inMinute.some((kill) => kill.victim === player),
      };
    })
    .filter((f) => f.taken >= Math.max(FIGHT_FLOOR, usual * 2) || f.kills > 0 || f.assists > 0 || f.died)
    .sort((a, b) => b.taken - a.taken)
    .slice(0, most)
    .sort((a, b) => a.minute - b.minute);
}

/** FIGHTS & DAMAGE's one sentence: your damage to champions and share (the scoreboard's), and the minute you took the most. */
export function damageHeadline(review: MatchReview, player: number): string {
  const mine = review.players[player];
  const minutes = damageOf(review, player);
  if (!mine || minutes.length === 0) return 'No minute-by-minute damage for this game.';
  const share = championShare(review, player);
  const worst = [...minutes].sort((a, b) => b.taken - a.taken)[0];
  return `You dealt ${thousands(mine.damage)} damage to champions${share === null ? '' : `, ${Math.round(share * 100)}% of your team's`}; the minute you took the most was ${worst.minute - 1}:00 to ${worst.minute}:00, with ${thousands(worst.taken)}.`;
}
