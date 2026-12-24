/**
 * LEAGUEBOT 20, TWO PLAYERS SIDE BY SIDE (SPEC-leaguebot-20.md, push 4, feature 16). Given two players' numbers as STATS
 * already works them out for one (`Stats`, from `computeStats`), the same champions and the same lanes are lined up,
 * stat by stat: both numbers, then a sign AND a word for A set against B (▲ MORE, ▼ LESS, = SAME), FEW GAMES where either
 * side has under FEW_GAMES games in that block, NO NUMBER where a side has none.
 *
 * A comparison, not a ranking: the words are MORE and LESS for every stat (never BETTER or WORSE), there is no score of
 * ours and no sentence saying who is the better player. The headline only says what the two have in common.
 *
 * Pure: no fetching, no look-up, no React. Loading the second player is wired elsewhere.
 */

import { FEW_GAMES } from '../compare';
import type { Line, Stats } from '../stats';
import { signed } from '../timescale';
import { LANES, type Lane } from '../types';

export { FEW_GAMES } from '../compare';

export type DuoStat = {
  key: string;
  /** The stat's word as LEAGUEBOT writes it (the icon seam takes this). */
  label: string;
  places: number;
  unit: string;
  /** A difference smaller than this is called the same. */
  same: number;
  pick: (l: Line) => number | null;
};

export const DUO_STATS: DuoStat[] = [
  { key: 'winRate', label: 'Win rate', places: 0, unit: '%', same: 3, pick: (l) => Math.round(l.winRate * 100) },
  { key: 'kills', label: 'Kills', places: 1, unit: '', same: 0.3, pick: (l) => l.kills },
  { key: 'deaths', label: 'Deaths', places: 1, unit: '', same: 0.3, pick: (l) => l.deaths },
  { key: 'assists', label: 'Assists', places: 1, unit: '', same: 0.3, pick: (l) => l.assists },
  { key: 'kda', label: 'KDA', places: 2, unit: '', same: 0.2, pick: (l) => l.kda },
  { key: 'cs', label: 'CS a minute', places: 1, unit: '', same: 0.2, pick: (l) => l.csPerMin },
  { key: 'gold', label: 'Gold a minute', places: 0, unit: '', same: 10, pick: (l) => l.goldPerMin },
  { key: 'vision', label: 'Vision a minute', places: 2, unit: '', same: 0.05, pick: (l) => l.visionPerMin },
  { key: 'kp', label: 'Kill participation', places: 0, unit: '%', same: 3, pick: (l) => l.killParticipation },
  { key: 'minutes', label: 'Game length', places: 1, unit: ' MIN', same: 1, pick: (l) => l.avgMinutes },
];

export type DuoRow = {
  key: string;
  label: string;
  /** Each side as text (`3.1`, `54%`), or `-` when that side has no number for it. */
  a: string;
  b: string;
  /** a minus b; null when a side has no number or too few games. */
  diff: number | null;
  /** `▲ +1.2 MORE` / `▼ -1.2 LESS` / `= SAME` / `FEW GAMES` / `NO NUMBER`. */
  word: string;
  few: boolean;
};

export type DuoBlock = {
  /** `all`, `champion:103`, `lane:MID`. */
  key: string;
  /** `ALL GAMES`, `AHRI`, `MID LANE`. */
  title: string;
  championId: number | null;
  lane: Lane | null;
  gamesA: number;
  gamesB: number;
  /** Either side under FEW_GAMES here: no row carries a sign. */
  few: boolean;
  rows: DuoRow[];
};

export type DuoSide = { label: string; stats: Stats };

export type DuoResult = {
  a: { label: string; games: number };
  b: { label: string; games: number };
  /** Every game of each, whatever was played. */
  all: DuoBlock;
  /** Champions both have played, the one with most games on the thinner side first. */
  champions: DuoBlock[];
  /** Lanes both have played, in the map's order. */
  lanes: DuoBlock[];
  /** Champions only one of them has played (ids), most played first: named, never compared. */
  onlyA: number[];
  onlyB: number[];
  /** One plain sentence first: what they have in common. Never a verdict. */
  headline: string;
};

const text = (stat: DuoStat, value: number | null) => (value === null ? '-' : `${value.toFixed(stat.places)}${stat.unit}`);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function block(key: string, title: string, championId: number | null, lane: Lane | null, a: Line, b: Line): DuoBlock {
  const few = a.games < FEW_GAMES || b.games < FEW_GAMES;
  const rows = DUO_STATS.map((stat): DuoRow => {
    const va = a.games === 0 ? null : stat.pick(a);
    const vb = b.games === 0 ? null : stat.pick(b);
    const base = { key: stat.key, label: stat.label, a: text(stat, va), b: text(stat, vb) };
    if (few) return { ...base, diff: null, word: 'FEW GAMES', few: true };
    if (va === null || vb === null) return { ...base, diff: null, word: 'NO NUMBER', few: false };
    const diff = va - vb;
    if (Math.abs(diff) < stat.same) return { ...base, diff, word: '= SAME', few: false };
    const sign = `${signed(diff, stat.places)}${stat.unit}`;
    return { ...base, diff, word: diff > 0 ? `▲ ${sign} MORE` : `▼ ${sign} LESS`, few: false };
  });
  return { key, title, championId, lane, gamesA: a.games, gamesB: b.games, few, rows };
}

/** A set against B. Both sides' `Stats` are read as they are; nothing is recomputed from games. */
export function sideBySide(a: DuoSide, b: DuoSide, nameOf: (championId: number) => string): DuoResult {
  const all = block('all', 'ALL GAMES', null, null, a.stats.all, b.stats.all);

  const champions: DuoBlock[] = [];
  for (const ca of a.stats.champions) {
    const cb = b.stats.champions.find((c) => c.championId === ca.championId);
    if (cb) champions.push(block(`champion:${ca.championId}`, nameOf(ca.championId).toUpperCase(), ca.championId, null, ca, cb));
  }
  const thin = (x: DuoBlock) => Math.min(x.gamesA, x.gamesB);
  champions.sort((x, y) => thin(y) - thin(x) || y.gamesA + y.gamesB - (x.gamesA + x.gamesB) || (x.championId ?? 0) - (y.championId ?? 0));

  const lanes: DuoBlock[] = [];
  for (const lane of LANES) {
    const la = a.stats.lanes.find((l) => l.lane === lane);
    const lb = b.stats.lanes.find((l) => l.lane === lane);
    if (la && lb) lanes.push(block(`lane:${lane}`, `${lane} LANE`, null, lane, la, lb));
  }

  const onlyA = a.stats.champions.filter((c) => !b.stats.champions.some((o) => o.championId === c.championId)).map((c) => c.championId);
  const onlyB = b.stats.champions.filter((c) => !a.stats.champions.some((o) => o.championId === c.championId)).map((c) => c.championId);

  const sides = { a: { label: a.label, games: a.stats.all.games }, b: { label: b.label, games: b.stats.all.games } };
  let headline: string;
  if (sides.a.games === 0 || sides.b.games === 0) {
    const empty = sides.a.games === 0 ? a.label : b.label;
    headline = `No games read for ${empty} yet, so there is nothing to set side by side.`;
  } else {
    const shared = `${a.label} (${plural(sides.a.games, 'game', 'games')}) and ${b.label} (${plural(sides.b.games, 'game', 'games')}) have ${plural(champions.length, 'champion', 'champions')} and ${plural(lanes.length, 'lane', 'lanes')} in common.`;
    const top = champions[0];
    const most = top ? ` Most games on both sides: ${nameOf(top.championId ?? 0)}, ${top.gamesA} and ${top.gamesB}.` : '';
    const thinAll = all.few ? ` Few games: a side needs ${FEW_GAMES} before the two are set against each other.` : '';
    headline = `${shared}${most}${thinAll}`;
  }
  return { ...sides, all, champions, lanes, onlyA, onlyB, headline };
}

/** Every block in the order the panel offers them: all games, the shared champions, the shared lanes. */
export function duoBlocks(result: DuoResult): DuoBlock[] {
  return [result.all, ...result.champions, ...result.lanes];
}
