/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 5, feature 17): HABITS. From the games the visitor has opened in REVIEW (the
 * whole game of push 1: `MatchReview.whole`), what they usually do: when in a game they die most (by five-minute band),
 * where (in words), how often they die carrying over 1,000 gold, their usual first ward, first trip back and CS at 10.
 * Beside each, the newest game set against that usual, with a sign AND a word. One sentence first: the one habit that
 * stands out most, picked by a fixed rule (below), or that nothing does.
 *
 * Built on what main already works out: `deathsOf` and `meIndex` (`whole-game.ts`: each death's time, place in words and
 * the gold in the pocket, about), `firstBack` and `median` (`timescale.ts`), the lane frames (`MatchReview.frames`) and
 * the ward list (`MatchReview.whole.wards`). Nothing here reads or keeps anything: the games are handed in.
 *
 * Under FEW_GAMES games that carry the whole game, every row says FEW GAMES, no sign is given and nothing stands out.
 * No score of ours: these are counts and clock times of his own games, never a rating. Pure: no fetching, no React.
 */

import { FEW_GAMES } from '../compare';
import type { MatchReview } from '../review-types';
import { clock, firstBack, median, signed, type ItemBook } from '../timescale';
import { deathsOf, meIndex } from '../whole-game';

export { FEW_GAMES } from '../compare';

/** A death "with gold unspent" carried at least this much, about. */
export const UNSPENT_GOLD = 1000;
/** A band, a place or the unspent count stands out only with at least this many deaths in it... */
export const STAND_MIN = 5;
/** ...and at least this share of the deaths it is counted among. */
export const STAND_SHARE = 0.3;
/** A usual first ward later than this stands out (when no count does). */
export const LATE_WARD_SEC = 180;
/** Deaths are counted in bands this long; the last band is everything from `LAST_BAND` bands on. */
export const BAND_SEC = 300;
const LAST_BAND = 8;

/** One opened game: the review, and when the game was played (`MatchSummary.at` of the same id), which the review itself doesn't hold. */
export type HabitGame = { at: number; review: MatchReview };

export const bandOf = (atSec: number) => Math.min(LAST_BAND, Math.max(0, Math.floor(atSec / BAND_SEC)));
export const bandWords = (band: number) => (band >= LAST_BAND ? `AFTER ${clock(LAST_BAND * BAND_SEC)}` : `${clock(band * BAND_SEC)} TO ${clock((band + 1) * BAND_SEC)}`);

/** What one game holds for the habits. */
export type GameHabits = {
  id: string;
  at: number;
  /** The answer carried all ten players by minute: deaths and wards can be read. */
  whole: boolean;
  deaths: { atSec: number; band: number; place: string | null; /** null without item prices. */ pocket: number | null }[];
  /** The second his first ward went down; null when he placed none (or the game isn't whole). */
  firstWardSec: number | null;
  /** The second of his first buy after the start; null when he never went back. */
  firstBackSec: number | null;
  /** His CS at the 10-minute mark; null when the game ended before it. */
  csAt10: number | null;
};

export function gameHabits(game: HabitGame, book: ItemBook | null): GameHabits {
  const { review } = game;
  const whole = review.whole !== undefined && meIndex(review) >= 0;
  const me = meIndex(review);
  const wards = whole ? (review.whole?.wards ?? []).filter((w) => w.player === me && !w.cleared).map((w) => w.atSec) : [];
  return {
    id: review.id,
    at: game.at,
    whole,
    deaths: whole ? deathsOf(review, book).map((d) => ({ atSec: d.atSec, band: bandOf(d.atSec), place: d.place, pocket: d.pocket })) : [],
    firstWardSec: wards.length > 0 ? Math.min(...wards) : null,
    firstBackSec: firstBack([review]),
    csAt10: review.frames.find((f) => f.minute === 10)?.cs[0] ?? null,
  };
}

export const unspentDeaths = (game: GameHabits) => game.deaths.filter((d) => d.pocket !== null && d.pocket >= UNSPENT_GOLD).length;

export type HabitKey = 'deathBand' | 'deathPlace' | 'unspent' | 'firstWard' | 'firstBack' | 'csAt10';

export type HabitRow = {
  key: HabitKey;
  /** The stat's word, for the icon (`LeagueStat`). */
  label: string;
  /** `WHEN YOU DIE MOST`. */
  title: string;
  /** His usual: `10:00 TO 15:00`, `THEIR BOTTOM-SIDE JUNGLE`, `4:10`, `62`; `-` when there is none. */
  usual: string;
  /** What that rests on: `9 OF 31 DEATHS (29%)`, `MEDIAN OF 6 GAMES`. */
  basis: string;
  /** The newest game's own number: `2 DEATHS`, `3:35`, `NO WARD`; `-` when it has none. */
  last: string;
  /** The newest game against the usual: `▲ +0.5 MORE THAN USUAL`, `▼ -0:35 EARLIER`, `= SAME`, `FEW GAMES`, `NO NUMBER`. */
  word: string;
  /** This is the one habit the headline names. */
  stands: boolean;
};

export type Standout =
  | { key: 'unspent'; count: number; of: number }
  | { key: 'deathBand'; band: number; count: number; of: number }
  | { key: 'deathPlace'; place: string; count: number; of: number }
  | { key: 'firstWard'; sec: number; games: number };

export type HabitsResult = {
  /** Opened games handed in (one a game id). */
  games: number;
  /** Those that carry the whole game: the ones deaths and wards are read from. */
  wholeGames: number;
  /** Under FEW_GAMES whole games: no sign, nothing stands out. */
  few: boolean;
  deaths: number;
  rows: HabitRow[];
  /** Every band with its deaths, in time order (empty bands after the last death left off). */
  bands: { band: number; words: string; deaths: number }[];
  standout: Standout | null;
  /** One plain sentence first. */
  headline: string;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const pct = (count: number, of: number) => `${Math.round((count / of) * 100)}%`;
const share = (count: number, of: number, what: string) => `${count} OF ${plural(of, what, `${what}S`)} (${pct(count, of)})`;

/** The largest group; a tie goes to the one met first (so the earlier band, or the place of the earlier death). */
function most<K>(keys: readonly K[]): { key: K; count: number } | null {
  const counts = new Map<K, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  let best: { key: K; count: number } | null = null;
  for (const [key, count] of counts) if (!best || count > best.count) best = { key, count };
  return best;
}

/** A count in the newest game against the usual a game. */
function countWord(last: number, perGame: number): string {
  const diff = last - perGame;
  if (Math.abs(diff) < 0.5) return '= SAME AS USUAL';
  return diff > 0 ? `▲ ${signed(diff, 1)} MORE THAN USUAL` : `▼ ${signed(diff, 1)} FEWER THAN USUAL`;
}

/** A clock time in the newest game against the usual. */
function clockWord(last: number, usual: number): string {
  const diff = last - usual;
  if (Math.abs(diff) < 15) return '= SAME AS USUAL';
  return diff > 0 ? `▲ +${clock(diff)} LATER THAN USUAL` : `▼ -${clock(-diff)} EARLIER THAN USUAL`;
}

/** The habits of these opened games. Any order; a game handed in twice counts once. */
export function habits(input: readonly HabitGame[], book: ItemBook | null): HabitsResult {
  const seen = new Set<string>();
  const all = [...input]
    .sort((a, b) => b.at - a.at)
    .filter((g) => (seen.has(g.review.id) ? false : (seen.add(g.review.id), true)))
    .map((g) => gameHabits(g, book));
  const whole = all.filter((g) => g.whole);
  const few = whole.length < FEW_GAMES;
  const newest = all[0] ?? null;
  const newestWhole = newest?.whole ? newest : null;
  const deaths = whole.flatMap((g) => g.deaths);
  const over = `over your last ${plural(whole.length, 'opened game', 'opened games')}`;

  // When, where, and with how much gold.
  const band = most([...deaths].sort((a, b) => a.band - b.band).map((d) => d.band));
  const placed = deaths.filter((d) => d.place !== null);
  const place = most(placed.map((d) => d.place as string));
  const priced = deaths.filter((d) => d.pocket !== null);
  const unspent = priced.filter((d) => (d.pocket as number) >= UNSPENT_GOLD).length;
  // Clocks and CS.
  const wardSecs = whole.map((g) => g.firstWardSec).filter((s): s is number => s !== null);
  const noWard = whole.length - wardSecs.length;
  const usualWard = median(wardSecs);
  const backSecs = all.map((g) => g.firstBackSec).filter((s): s is number => s !== null);
  const usualBack = median(backSecs);
  const csGames = all.map((g) => g.csAt10).filter((n): n is number => n !== null);
  const usualCs = csGames.length > 0 ? Math.round(csGames.reduce((t, n) => t + n, 0) / csGames.length) : null;

  // The one that stands out: the largest share among the three counts that pass both floors (a tie: unspent, then when,
  // then where); with none, a late usual first ward; else nothing.
  let standout: Standout | null = null;
  if (!few) {
    const passes = (count: number, of: number) => count >= STAND_MIN && count / of >= STAND_SHARE;
    const counts: { s: Standout; share: number }[] = [];
    if (priced.length > 0 && passes(unspent, priced.length)) counts.push({ s: { key: 'unspent', count: unspent, of: priced.length }, share: unspent / priced.length });
    if (band && passes(band.count, deaths.length)) counts.push({ s: { key: 'deathBand', band: band.key, count: band.count, of: deaths.length }, share: band.count / deaths.length });
    if (place && passes(place.count, placed.length)) counts.push({ s: { key: 'deathPlace', place: place.key, count: place.count, of: placed.length }, share: place.count / placed.length });
    const top = counts.reduce<{ s: Standout; share: number } | null>((best, c) => (best === null || c.share > best.share ? c : best), null);
    if (top) standout = top.s;
    else if (usualWard !== null && usualWard > LATE_WARD_SEC) standout = { key: 'firstWard', sec: usualWard, games: wardSecs.length };
  }

  const fewOr = (word: string) => (few ? 'FEW GAMES' : word);
  const rows: HabitRow[] = [
    {
      key: 'deathBand',
      label: 'Deaths',
      title: 'WHEN YOU DIE MOST',
      usual: band ? bandWords(band.key) : '-',
      basis: band ? share(band.count, deaths.length, 'DEATH') : 'NO DEATHS READ',
      last: band && newestWhole ? plural(newestWhole.deaths.filter((d) => d.band === band.key).length, 'DEATH THEN', 'DEATHS THEN') : '-',
      word: band && newestWhole ? fewOr(countWord(newestWhole.deaths.filter((d) => d.band === band.key).length, band.count / whole.length)) : few ? 'FEW GAMES' : 'NO NUMBER',
      stands: standout?.key === 'deathBand',
    },
    {
      key: 'deathPlace',
      label: 'Deaths',
      title: 'WHERE YOU DIE MOST',
      usual: place ? place.key.toUpperCase() : '-',
      basis: place ? share(place.count, placed.length, 'DEATH') : 'NO PLACES GIVEN',
      last: place && newestWhole ? plural(newestWhole.deaths.filter((d) => d.place === place.key).length, 'DEATH THERE', 'DEATHS THERE') : '-',
      word: place && newestWhole ? fewOr(countWord(newestWhole.deaths.filter((d) => d.place === place.key).length, place.count / whole.length)) : few ? 'FEW GAMES' : 'NO NUMBER',
      stands: standout?.key === 'deathPlace',
    },
    {
      key: 'unspent',
      label: 'Gold',
      title: `DEATHS WITH OVER ${UNSPENT_GOLD.toLocaleString('en-GB')} GOLD UNSPENT (ABOUT)`,
      usual: priced.length > 0 ? pct(unspent, priced.length) : '-',
      basis: priced.length > 0 ? share(unspent, priced.length, 'DEATH') : 'NO ITEM PRICES YET',
      last: priced.length > 0 && newestWhole ? plural(unspentDeaths(newestWhole), 'DEATH', 'DEATHS') : '-',
      word: priced.length > 0 && newestWhole ? fewOr(countWord(unspentDeaths(newestWhole), unspent / whole.length)) : few ? 'FEW GAMES' : 'NO NUMBER',
      stands: standout?.key === 'unspent',
    },
    {
      key: 'firstWard',
      label: 'Vision',
      title: 'YOUR FIRST WARD',
      usual: usualWard !== null ? clock(usualWard) : '-',
      basis: usualWard !== null ? `MEDIAN OF ${plural(wardSecs.length, 'GAME', 'GAMES')}${noWard > 0 ? ` · NO WARD IN ${noWard}` : ''}` : whole.length > 0 ? `NO WARD IN ${plural(whole.length, 'GAME', 'GAMES')}` : 'NO GAMES READ',
      last: newestWhole ? (newestWhole.firstWardSec !== null ? clock(newestWhole.firstWardSec) : 'NO WARD') : '-',
      word: usualWard !== null && newestWhole && newestWhole.firstWardSec !== null ? fewOr(clockWord(newestWhole.firstWardSec, usualWard)) : few ? 'FEW GAMES' : 'NO NUMBER',
      stands: standout?.key === 'firstWard',
    },
    {
      key: 'firstBack',
      label: 'Game clock',
      title: 'YOUR FIRST TRIP BACK',
      usual: usualBack !== null ? clock(usualBack) : '-',
      basis: usualBack !== null ? `MEDIAN OF ${plural(backSecs.length, 'GAME', 'GAMES')}` : 'NO GAMES READ',
      last: newest && newest.firstBackSec !== null ? clock(newest.firstBackSec) : '-',
      word: usualBack !== null && newest && newest.firstBackSec !== null ? fewOr(clockWord(newest.firstBackSec, usualBack)) : few ? 'FEW GAMES' : 'NO NUMBER',
      stands: false,
    },
    {
      key: 'csAt10',
      label: 'CS at 10',
      title: 'CS AT 10 MINUTES',
      usual: usualCs !== null ? String(usualCs) : '-',
      basis: usualCs !== null ? `AVERAGE OF ${plural(csGames.length, 'GAME', 'GAMES')}` : 'NO GAMES READ',
      last: newest && newest.csAt10 !== null ? String(newest.csAt10) : '-',
      word:
        usualCs !== null && newest && newest.csAt10 !== null
          ? fewOr(Math.abs(newest.csAt10 - usualCs) < 3 ? '= SAME AS USUAL' : newest.csAt10 > usualCs ? `▲ ${signed(newest.csAt10 - usualCs)} MORE THAN USUAL` : `▼ ${signed(newest.csAt10 - usualCs)} LESS THAN USUAL`)
          : few
            ? 'FEW GAMES'
            : 'NO NUMBER',
      stands: false,
    },
  ];

  const lastBand = deaths.reduce((top, d) => Math.max(top, d.band), -1);
  const bands = Array.from({ length: lastBand + 1 }, (_, b) => ({ band: b, words: bandWords(b), deaths: deaths.filter((d) => d.band === b).length }));

  let headline: string;
  if (all.length === 0) headline = 'No opened games yet: each game you open in REVIEW is read here for your habits.';
  else if (few) headline = `Few games: ${plural(whole.length, 'opened game carries', 'opened games carry')} the whole game, and habits need ${FEW_GAMES}.`;
  else if (!standout) headline = `Nothing stands out ${over}.`;
  else if (standout.key === 'unspent') headline = `The habit that stands out: in ${standout.count} of your ${standout.of} deaths (${pct(standout.count, standout.of)}) you were carrying over ${UNSPENT_GOLD.toLocaleString('en-GB')} gold, about, ${over}.`;
  else if (standout.key === 'deathBand') headline = `The habit that stands out: ${standout.count} of your ${standout.of} deaths (${pct(standout.count, standout.of)}) came ${bandWords(standout.band).toLowerCase().replace(' to ', ' and ').replace(/^(\d)/, 'between $1')}, ${over}.`;
  else if (standout.key === 'deathPlace') headline = `The habit that stands out: ${standout.count} of your ${standout.of} deaths (${pct(standout.count, standout.of)}) were in ${standout.place}, ${over}.`;
  else headline = `The habit that stands out: your first ward usually goes down at ${clock(standout.sec)}, ${over}.`;

  return { games: all.length, wholeGames: whole.length, few, deaths: deaths.length, rows, bands, standout, headline };
}
