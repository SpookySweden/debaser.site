/**
 * STATS (SPEC-cardbot.md, push 5, 6abcd): every figure counted from the kept matches. Pure: matches in, rows out, so the
 * checks hand-count them. A win rate is wins out of games won or lost (a concede by you is a loss; a draw is a game that
 * counts in the sample but not in the rate), and it never travels without its games.
 */
import type { CardLogEntry, MatchResult, SavedMatch } from './deck-shape';
import { CLASS_WORDS, gameMode } from './hearthstone/enums';

/** The short figure beside the whole one: the newest this many games. */
export const LAST_GAMES = 20;
/** Best and worst cards need this many games of one deck (Luke's SPEC), or they say how many there are instead. */
export const CARD_GAMES_FLOOR = 50;
/** ...and a card is only ranked with this many games on each side, with it and without it: 1 won game is not a best card. */
export const CARD_SIDE_FLOOR = 10;

export type Tally = { games: number; wins: number; losses: number; draws: number };

export function tally(matches: readonly { result: MatchResult }[]): Tally {
  const t: Tally = { games: 0, wins: 0, losses: 0, draws: 0 };
  for (const m of matches) {
    t.games += 1;
    if (m.result === 'win') t.wins += 1;
    else if (m.result === 'draw') t.draws += 1;
    else t.losses += 1;
  }
  return t;
}

/** Wins out of games won or lost, 0 to 1; null with neither. */
export function winRate(t: Tally): number | null {
  const decided = t.wins + t.losses;
  return decided === 0 ? null : t.wins / decided;
}

/** `55%`; `-` with nothing won or lost. */
export function rateWords(t: Tally): string {
  const r = winRate(t);
  return r === null ? '-' : `${Math.round(r * 100)}%`;
}

// ---- which games count ----

/** The modes counted until the reader says otherwise (check A7): practice and Brawl games would mislead a deck's figure. */
export const COUNTED_MODES: readonly string[] = ['RANKED', 'CASUAL'];

export function modeOf(m: Pick<SavedMatch, 'gameType'>): string {
  return m.gameType ? gameMode(m.gameType).mode : 'UNKNOWN MODE';
}

/** The modes there are games of, RANKED and CASUAL always first, then the rest by how many. */
export function modesIn(matches: readonly Pick<SavedMatch, 'gameType'>[]): { mode: string; games: number }[] {
  const counts = new Map<string, number>(COUNTED_MODES.map((mode) => [mode, 0]));
  for (const m of matches) counts.set(modeOf(m), (counts.get(modeOf(m)) ?? 0) + 1);
  const all = [...counts].map(([mode, games]) => ({ mode, games }));
  const rest = all.slice(COUNTED_MODES.length).sort((a, b) => b.games - a.games || a.mode.localeCompare(b.mode));
  return [...all.slice(0, COUNTED_MODES.length), ...rest];
}

export function inModes<M extends Pick<SavedMatch, 'gameType'>>(matches: readonly M[], modes: ReadonlySet<string>): M[] {
  return matches.filter((m) => modes.has(modeOf(m)));
}

// ---- (a) each deck ----

/** Which deck a match counts under: its saved deck, or the one row for matches played with none. */
export const NO_DECK = 'none';
export const ALL_DECKS = 'all';
export const deckKey = (m: Pick<SavedMatch, 'deckId'>): string => m.deckId ?? NO_DECK;

export type DeckRow = { key: string; name: string; all: Tally; last: Tally };

type Dated = Pick<SavedMatch, 'startedAt' | 'result'>;

function newest<M extends Dated>(matches: readonly M[]): M[] {
  return [...matches].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, LAST_GAMES);
}

const deckRow = (key: string, name: string, matches: readonly Dated[]): DeckRow => ({ key, name, all: tally(matches), last: tally(newest(matches)) });

/** ALL DECKS, then each deck by games played; matches with no saved deck last. */
export function deckRows(matches: readonly SavedMatch[]): DeckRow[] {
  const groups = new Map<string, SavedMatch[]>();
  for (const m of matches) {
    const group = groups.get(deckKey(m));
    if (group) group.push(m);
    else groups.set(deckKey(m), [m]);
  }
  const rows = [...groups].map(([key, of]) => deckRow(key, key === NO_DECK ? 'NO SAVED DECK' : (of.find((m) => m.deckName)?.deckName ?? 'A DECK').toUpperCase(), of));
  rows.sort((a, b) => Number(a.key === NO_DECK) - Number(b.key === NO_DECK) || b.all.games - a.all.games || a.name.localeCompare(b.name));
  return [deckRow(ALL_DECKS, 'ALL DECKS', matches), ...rows];
}

export function ofDeck<M extends Pick<SavedMatch, 'deckId'>>(matches: readonly M[], key: string): M[] {
  return key === ALL_DECKS ? [...matches] : matches.filter((m) => deckKey(m) === key);
}

// ---- (b) against each class, (c) first against the coin ----

export type StatRow = { key: string; name: string; all: Tally };

export function classRows(matches: readonly Pick<SavedMatch, 'opponentClass' | 'result'>[]): StatRow[] {
  const groups = new Map<string, { result: MatchResult }[]>();
  for (const m of matches) groups.set(m.opponentClass ?? '', [...(groups.get(m.opponentClass ?? '') ?? []), m]);
  return [...groups]
    .map(([key, of]) => ({ key, name: key === '' ? 'UNKNOWN CLASS' : (CLASS_WORDS[key] ?? key.replace(/_/g, ' ')), all: tally(of) }))
    .sort((a, b) => Number(a.key === '') - Number(b.key === '') || b.all.games - a.all.games || a.name.localeCompare(b.name));
}

/** Both orders always, so the two stand side by side; a match whose order the log didn't say only when there is one. */
export function orderRows(matches: readonly Pick<SavedMatch, 'playOrder' | 'result'>[]): StatRow[] {
  const of = (order: SavedMatch['playOrder']) => tally(matches.filter((m) => m.playOrder === order));
  const unknown = of(null);
  return [
    { key: 'first', name: 'GOING FIRST', all: of('first') },
    { key: 'coin', name: 'WITH THE COIN', all: of('coin') },
    ...(unknown.games > 0 ? [{ key: 'unknown', name: 'ORDER UNKNOWN', all: unknown }] : []),
  ];
}

// ---- (d) best and worst cards ----

export type CardRow = {
  card: string;
  /** Games this card was drawn or played in, and the deck's other games. */
  with: Tally;
  without: Tally;
  /** The win rate with it less the one without it, -1 to 1; null when either side has nothing won or lost. */
  difference: number | null;
};

/** The deck's own cards you drew or played in a match, each once: not made during the game, and one a deck can hold. */
export function ownCards(cardLog: readonly CardLogEntry[], deckable: (card: string) => boolean): Set<string> {
  const cards = new Set<string>();
  for (const e of cardLog) if (e.side === 'you' && !e.created && e.card !== null && deckable(e.card)) cards.add(e.card);
  return cards;
}

/**
 * Each card's win rate in the games it was drawn or played in, against the games it wasn't: `ranked` best first, worst
 * last (both sides at least CARD_SIDE_FLOOR games), `few` the cards with too few games on one side to say.
 */
export function cardRows(matches: readonly { result: MatchResult; cardLog: readonly CardLogEntry[] }[], deckable: (card: string) => boolean): { ranked: CardRow[]; few: CardRow[] } {
  const played = matches.map((m) => ({ result: m.result, cards: ownCards(m.cardLog, deckable) }));
  const names = new Set(played.flatMap((m) => [...m.cards]));
  const rows = [...names].map((card): CardRow => {
    const withIt = tally(played.filter((m) => m.cards.has(card)));
    const without = tally(played.filter((m) => !m.cards.has(card)));
    const a = winRate(withIt);
    const b = winRate(without);
    return { card, with: withIt, without, difference: a === null || b === null ? null : a - b };
  });
  const enough = (r: CardRow) => r.difference !== null && r.with.games >= CARD_SIDE_FLOOR && r.without.games >= CARD_SIDE_FLOOR;
  return {
    ranked: rows.filter(enough).sort((a, b) => (b.difference ?? 0) - (a.difference ?? 0) || b.with.games - a.with.games || a.card.localeCompare(b.card)),
    few: rows.filter((r) => !enough(r)).sort((a, b) => b.with.games - a.with.games || a.card.localeCompare(b.card)),
  };
}

/** `+12`, `-8`, `0`: points of win rate, from the two whole percents shown beside it, so the sum adds up on screen. */
export function differenceWords(r: Pick<CardRow, 'with' | 'without'>): string {
  const a = winRate(r.with);
  const b = winRate(r.without);
  if (a === null || b === null) return '-';
  const points = Math.round(a * 100) - Math.round(b * 100);
  return points > 0 ? `+${points}` : String(points);
}
