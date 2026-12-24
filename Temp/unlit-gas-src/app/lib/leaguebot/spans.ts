/**
 * LEAGUEBOT's STATS tab, you against yourself (SPEC-leaguebot-20.md, push 3: features 10 and 11). A span is a named part
 * of the games already read (the last 10, a patch, a champion, a lane, the wins); two spans are set side by side,
 * measure by measure. Nothing is asked for: it is all worked out from the game list the tab already holds.
 * A measure that rests on fewer than FEW_GAMES games on either side says FEW GAMES instead of a difference.
 * Pure: no fetching, no React.
 */

import { LANE_WORDS } from './advice';
import { FEW_GAMES } from './compare';
import { LANES, type Lane, type MatchSummary } from './types';

export type Span = { id: string; label: string; games: MatchSummary[] };

/** Games under five minutes are remakes: `stats.ts` leaves them out, and so does this. Newest first. */
export function playedGames(matches: readonly MatchSummary[]): MatchSummary[] {
  return matches.filter((m) => m.durationSec >= 300).sort((a, b) => b.at - a.at);
}

/** `16_23` as [16, 23]; anything else sorts last. */
function patchParts(version: string): [number, number] {
  const [major, minor] = version.split(/[_.]/).map((part) => Number(part));
  return [Number.isFinite(major) ? major : -1, Number.isFinite(minor) ? minor : -1];
}

export const patchWord = (version: string) => version.replace('_', '.');

/** How many champions the pickers offer: the most played. */
export const SPAN_CHAMPIONS = 8;

/**
 * Every span the games can be cut into, in the order the pickers list them: by recency, by patch (the newest first), by
 * champion (the most played first) and by lane. A span with no games is not listed.
 */
export function spansOf(matches: readonly MatchSummary[], nameOf: (championId: number) => string): Span[] {
  const games = playedGames(matches);
  const spans: Span[] = [];
  const add = (id: string, label: string, list: MatchSummary[]) => {
    if (list.length > 0) spans.push({ id, label, games: list });
  };
  add('last10', 'THE LAST 10', games.slice(0, 10));
  add('prev10', 'THE 10 BEFORE', games.slice(10, 20));
  add('last20', 'THE LAST 20', games.length > 10 ? games.slice(0, 20) : []);
  add('before20', 'THE GAMES BEFORE THE LAST 20', games.slice(20));

  // A game read from the fallback source has no patch (`version: ''`): it joins no patch part, and makes none.
  const patches = [...new Set(games.map((m) => m.version).filter((version) => version !== ''))].sort((a, b) => {
    const [aMajor, aMinor] = patchParts(a);
    const [bMajor, bMinor] = patchParts(b);
    return bMajor - aMajor || bMinor - aMinor;
  });
  patches.forEach((version, i) => {
    const word = patchWord(version);
    add(`patch:${version}`, i === 0 ? `THIS PATCH (${word})` : i === 1 ? `LAST PATCH (${word})` : `PATCH ${word}`, games.filter((m) => m.version === version));
  });

  const byChampion = new Map<number, MatchSummary[]>();
  for (const game of games) byChampion.set(game.championId, [...(byChampion.get(game.championId) ?? []), game]);
  [...byChampion]
    .sort((a, b) => b[1].length - a[1].length || a[0] - b[0])
    .slice(0, SPAN_CHAMPIONS)
    .forEach(([championId, list]) => add(`champion:${championId}`, nameOf(championId).toUpperCase(), list));

  const lanes = LANES.map((lane) => ({ lane, list: games.filter((m) => m.lane === lane) })).sort((a, b) => b.list.length - a.list.length);
  for (const { lane, list } of lanes) add(`lane:${lane}`, LANE_WORDS[lane as Lane].toUpperCase(), list);
  return spans;
}

/** Feature 10's two spans: the wins and the losses. */
export function winLossSpans(matches: readonly MatchSummary[]): [Span, Span] {
  const games = playedGames(matches);
  return [
    { id: 'wins', label: 'WINS', games: games.filter((m) => m.win) },
    { id: 'losses', label: 'LOSSES', games: games.filter((m) => !m.win) },
  ];
}

export type Preset = { id: 'recent' | 'patch' | 'champions' | 'lanes'; label: string; a: string; b: string };

/** The pairs offered as one key each, when the games hold both halves. */
export function presetsOf(spans: readonly Span[]): Preset[] {
  const has = (id: string) => spans.some((span) => span.id === id);
  const first = (prefix: string) => spans.filter((span) => span.id.startsWith(prefix));
  const out: Preset[] = [];
  if (has('last10') && has('prev10')) out.push({ id: 'recent', label: 'LAST 10 AGAINST THE 10 BEFORE', a: 'last10', b: 'prev10' });
  const patches = first('patch:');
  if (patches.length >= 2) out.push({ id: 'patch', label: 'THIS PATCH AGAINST LAST', a: patches[0].id, b: patches[1].id });
  const champions = first('champion:');
  if (champions.length >= 2) out.push({ id: 'champions', label: `${champions[0].label} AGAINST ${champions[1].label}`, a: champions[0].id, b: champions[1].id });
  const lanes = first('lane:');
  if (lanes.length >= 2) out.push({ id: 'lanes', label: `${lanes[0].label} AGAINST ${lanes[1].label}`, a: lanes[0].id, b: lanes[1].id });
  return out;
}

/** Which two spans the section opens on: the first pair on offer, or simply the first two spans. */
export function firstPair(spans: readonly Span[]): [string, string] | null {
  const preset = presetsOf(spans)[0];
  if (preset) return [preset.a, preset.b];
  return spans.length >= 2 ? [spans[0].id, spans[1].id] : null;
}

// --- the measures ---

/** One number of a span: its value and how many games it rests on (vision and kill share are not in every game). */
type Reading = { value: number; games: number };

export type Measure = {
  id: string;
  /** As LEAGUEBOT prints it, so it takes the same icon as everywhere else. */
  label: string;
  /** As a sentence says it: `minutes a game`, `CS a minute`. */
  said: string;
  /** Null: neither way is better (the length of a game). */
  higherIsBetter: boolean | null;
  places: number;
  unit: '' | '%';
  of: (games: readonly MatchSummary[]) => Reading | null;
};

const sum = (games: readonly MatchSummary[], pick: (m: MatchSummary) => number) => games.reduce((total, m) => total + pick(m), 0);
const perGame = (pick: (m: MatchSummary) => number) => (games: readonly MatchSummary[]) => (games.length === 0 ? null : { value: sum(games, pick) / games.length, games: games.length });
const perMinute = (pick: (m: MatchSummary) => number | null) => (all: readonly MatchSummary[]) => {
  const games = all.filter((m) => pick(m) !== null);
  const minutes = sum(games, (m) => m.durationSec) / 60;
  return minutes === 0 ? null : { value: sum(games, (m) => pick(m) ?? 0) / minutes, games: games.length };
};

export const MEASURES: readonly Measure[] = [
  { id: 'winRate', label: 'Win rate', said: 'win rate', higherIsBetter: true, places: 0, unit: '%', of: (games) => (games.length === 0 ? null : { value: (games.filter((m) => m.win).length / games.length) * 100, games: games.length }) },
  { id: 'kda', label: 'KDA', said: 'KDA', higherIsBetter: true, places: 2, unit: '', of: (games) => (games.length === 0 ? null : { value: (sum(games, (m) => m.kills) + sum(games, (m) => m.assists)) / Math.max(1, sum(games, (m) => m.deaths)), games: games.length }) },
  { id: 'kills', label: 'Kills a game', said: 'kills a game', higherIsBetter: true, places: 1, unit: '', of: perGame((m) => m.kills) },
  { id: 'deaths', label: 'Deaths a game', said: 'deaths a game', higherIsBetter: false, places: 1, unit: '', of: perGame((m) => m.deaths) },
  { id: 'assists', label: 'Assists a game', said: 'assists a game', higherIsBetter: true, places: 1, unit: '', of: perGame((m) => m.assists) },
  { id: 'cs', label: 'CS a minute', said: 'CS a minute', higherIsBetter: true, places: 1, unit: '', of: perMinute((m) => m.cs) },
  { id: 'gold', label: 'Gold a minute', said: 'gold a minute', higherIsBetter: true, places: 0, unit: '', of: perMinute((m) => m.gold) },
  { id: 'damage', label: 'Damage a minute', said: 'damage a minute', higherIsBetter: true, places: 0, unit: '', of: perMinute((m) => m.damage) },
  { id: 'vision', label: 'Vision a minute', said: 'vision a minute', higherIsBetter: true, places: 2, unit: '', of: perMinute((m) => m.vision) },
  {
    id: 'kp',
    label: 'Kill participation',
    said: 'kill participation',
    higherIsBetter: true,
    places: 0,
    unit: '%',
    of: (all) => {
      const games = all.filter((m) => m.killParticipation !== null);
      return games.length === 0 ? null : { value: sum(games, (m) => m.killParticipation ?? 0) / games.length, games: games.length };
    },
  },
  { id: 'minutes', label: 'Min a game', said: 'minutes a game', higherIsBetter: null, places: 1, unit: '', of: perGame((m) => m.durationSec / 60) },
];

export type SpanRow = {
  id: string;
  label: string;
  said: string;
  /** Each side as printed (`58%`, `3.1`), or `—` when no game of that span has the number. */
  a: string;
  b: string;
  aGames: number;
  bGames: number;
  /** A minus B, rounded as printed; null when either side has too few games, or none. */
  diff: number | null;
  /** A against B, in a sign and a word, never colour: `▲ 1.2 BETTER`, `▼ 0.4 WORSE`, `▲ 3.3 MORE`, `= SAME`, `FEW GAMES`. */
  change: string;
};

const shown = (value: number, places: number, unit: string) => `${value.toLocaleString('en-GB', { minimumFractionDigits: places, maximumFractionDigits: places })}${unit}`;
// Halves away from zero, as people round.
const rounded = (value: number, places: number) => (Math.sign(value) * Math.round(Math.abs(value) * 10 ** places)) / 10 ** places;

/**
 * Two spans measure by measure, A against B. `words` picks how a difference is said: `better` (BETTER or WORSE: the
 * newer span against the older) or `more` (MORE or LESS: wins against losses, where "better" would say nothing).
 * `skip` leaves measures out (win rate, between the wins and the losses).
 */
export function compareSpans(a: Span, b: Span, words: 'better' | 'more', skip: readonly string[] = []): SpanRow[] {
  return MEASURES.filter((measure) => !skip.includes(measure.id)).map((measure) => {
    const left = measure.of(a.games);
    const right = measure.of(b.games);
    const text = (reading: Reading | null) => (reading ? shown(rounded(reading.value, measure.places), measure.places, measure.unit) : '—');
    const row = { id: measure.id, label: measure.label, said: measure.said, a: text(left), b: text(right), aGames: left?.games ?? 0, bGames: right?.games ?? 0 };
    if (!left || !right || left.games < FEW_GAMES || right.games < FEW_GAMES) return { ...row, diff: null, change: 'FEW GAMES' };
    // The difference of the numbers as printed, so the row never says 0.1 between two numbers that read the same.
    const diff = rounded(rounded(left.value, measure.places) - rounded(right.value, measure.places), measure.places);
    if (diff === 0) return { ...row, diff, change: '= SAME' };
    const size = shown(Math.abs(diff), measure.places, measure.unit);
    if (words === 'more' || measure.higherIsBetter === null) return { ...row, diff, change: diff > 0 ? `▲ ${size} MORE` : `▼ ${size} LESS` };
    const better = measure.higherIsBetter ? diff > 0 : diff < 0;
    return { ...row, diff, change: `${diff > 0 ? '+' : '-'}${size} ${better ? '▲ BETTER' : '▼ WORSE'}` };
  });
}

const gamesWord = (n: number) => `${n} ${n === 1 ? 'game' : 'games'}`;

/** ANY TWO SPANS' one sentence. */
export function spansHeadline(a: Span, b: Span, rows: readonly SpanRow[]): string {
  const pair = `${a.label} (${gamesWord(a.games.length)}) against ${b.label} (${gamesWord(b.games.length)})`;
  if (a.id === b.id) return `${a.label} against itself: pick a second span to see a difference.`;
  const judged = rows.filter((row) => row.diff !== null);
  if (judged.length === 0) {
    const thin = a.games.length <= b.games.length ? a : b;
    return `${pair}: ${thin.label} has too few games to compare yet (${FEW_GAMES} needed on each side).`;
  }
  const better = judged.filter((row) => row.change.includes('BETTER')).length;
  const worse = judged.filter((row) => row.change.includes('WORSE')).length;
  const numbers = `${judged.length} ${judged.length === 1 ? 'number' : 'numbers'}`;
  return `${pair}: better in ${better} of ${numbers}, worse in ${worse}.`;
}

/**
 * WINS AGAINST LOSSES' one sentence: the measure where the two differ most for their size (the gap over the mean of the
 * two), named with both numbers. A fixed rule, so the same games always give the same sentence.
 */
export function winLossHeadline(wins: Span, losses: Span, rows: readonly SpanRow[]): string {
  const counts = `${wins.games.length} ${wins.games.length === 1 ? 'win' : 'wins'} against ${losses.games.length} ${losses.games.length === 1 ? 'loss' : 'losses'}`;
  const thin = wins.games.length < FEW_GAMES ? 'wins' : losses.games.length < FEW_GAMES ? 'losses' : null;
  if (thin) return `Your ${counts}: too few ${thin} to set the two against each other yet (${FEW_GAMES} needed on each side).`;
  let widest: { row: SpanRow; gap: number } | null = null;
  for (const row of rows) {
    if (row.diff === null || row.diff === 0) continue;
    const left = parseFloat(row.a.replace(/,/g, ''));
    const right = parseFloat(row.b.replace(/,/g, ''));
    const mean = (Math.abs(left) + Math.abs(right)) / 2;
    const gap = mean === 0 ? 0 : Math.abs(left - right) / mean;
    if (!widest || gap > widest.gap) widest = { row, gap };
  }
  if (!widest) return `Your ${counts}: every number reads the same in both.`;
  return `Your ${counts}: the widest gap is ${widest.row.said}, ${widest.row.a} in wins and ${widest.row.b} in losses.`;
}
