/** The counted games in CARDBOT's words (SPEC-cardbot.md, "The counted games"). Pure. */
import { classWord } from '../hearthstone/enums';
import type { MatchView, Seen } from '../hearthstone/events';
import { rate, type CountedTable, type DeckGuess, type HandRow, type Nearest, type Pair } from './table';

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

/** The cards offered (and, after the swap, held) in your opening hand now, by id, a second copy twice; empty once you have chosen. */
export function openingHand(match: Pick<MatchView, 'choosing' | 'you'>): string[] {
  if (!match.choosing) return [];
  return match.you.mine.flatMap((mine) => (mine.how === 'drawn' && mine.turn === 0 && !mine.created && mine.card !== null ? [mine.card] : []));
}

/** The names of the opponent's own deck's cards the log has shown: none they made, took or copied. */
export function theirOwn(seen: readonly Seen[], nameOf: (id: string) => string | null): Set<string> {
  const out = new Set<string>();
  for (const each of seen) {
    if (each.created || each.card === null || each.how === 'took' || each.how === 'copied' || each.how === 'summoned') continue;
    const name = nameOf(each.card);
    if (name !== null) out.add(name);
  }
  return out;
}

export const percent = (part: number | null): string => (part === null ? '?' : `${(100 * part).toFixed(1)} %`);

/** `+4.2` and `-5.3`: points won more or less often. */
export const pointsWords = (row: HandRow): string => (row.points === null ? '' : `${row.points >= 0 ? '+' : '-'}${Math.abs(row.points).toFixed(1)}`);

export const WORD: Record<HandRow['word'], string> = { KEEP: 'KEEP', THROW: 'THROW', EITHER: 'EITHER WAY', UNKNOWN: 'NOT KNOWN' };

/** `READ AS CTHUN DRUID (28 OF YOUR 30 CARDS).` */
export const likeWords = (near: Nearest): string => `READ AS ${near.deck.name} (${near.shared} OF YOUR ${near.size} CARDS).`;

/** A guess in whole per cent, and never a certainty. */
export const guessPercent = (chance: number): string => `${Math.min(99, Math.max(1, Math.round(100 * chance)))} %`;

/** `PROBABLY CTHUN DRUID: 84 %, OR CHEF DRUID: 12 %`. */
export function guessLine([first, second]: readonly DeckGuess[]): string {
  const called = (guess: DeckGuess) => guess.deck?.name ?? 'NO KNOWN DECK';
  const also = second && second.chance >= 0.1 ? `, OR ${called(second)}: ${guessPercent(second.chance)}` : '';
  return `${first.chance < 0.5 ? 'PERHAPS' : 'PROBABLY'} ${called(first)}: ${guessPercent(first.chance)}${also}`;
}

const enough = (pair: Pair | undefined): pair is Pair => pair !== undefined && pair[0] >= 200;

/** How this deck does in a game like this one, where there are games enough. */
export function chanceLine(table: CountedTable, near: Nearest, game: { against: string | null; first: boolean | null }): string {
  const { deck } = near;
  const parts = [`THIS DECK WINS ${percent(rate(deck.all))} OF ITS GAMES`];
  const against = game.against === null ? undefined : deck.against[table.classes.indexOf(game.against)];
  if (enough(against)) parts.push(`${percent(rate(against))} AGAINST ${classWord(game.against)}`);
  const order = game.first === null ? undefined : game.first ? deck.first : deck.coin;
  if (enough(order)) parts.push(`${percent(rate(order))} ${game.first ? 'GOING FIRST' : 'WITH THE COIN'}`);
  return `${parts.join(', ')}.`;
}

/** Whose games, which and when: beside every figure. */
export function sourceWords(table: CountedTable): string {
  const [year, month, day] = table.asOf.split('-').map(Number);
  return `COUNTED BY FIRESTONE, ALL RANKS, PATCH ${table.patch}, ${day} ${MONTHS[month - 1]} ${year}.`;
}
