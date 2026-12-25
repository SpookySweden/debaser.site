import type { Lane } from './types';

/**
 * Where a card sits on a project's BOARD: which column, and how far down. Pure, so the order can be checked without a
 * page. A card's place is a number and a smaller one comes first; a card put between two others takes the number half
 * way between them, so one move writes one row and two people moving different cards both land.
 */

export const LANES: { id: Lane; label: string }[] = [
  { id: 'todo', label: 'TO DO' },
  { id: 'doing', label: 'DOING' },
  { id: 'done', label: 'DONE' },
];

export const isLane = (value: unknown): value is Lane => LANES.some((lane) => lane.id === value);

export type Card = { id: string; lane: Lane | null; position: number };

/** A card nobody has put in a column is still to do. */
export const laneOf = (card: Card): Lane => card.lane ?? 'todo';

/** One column's cards, top first. */
export function inLane<T extends Card>(cards: T[], lane: Lane): T[] {
  return cards.filter((card) => laneOf(card) === lane).sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

export type Move = { id: string; lane: Lane; position: number };

/**
 * The writes that put card `id` in `lane`, `index` places from the top (counting the other cards there). Nothing where
 * it is there already. Usually one write; where two neighbours have no number left between them, the whole column is
 * numbered again.
 */
export function placeCard(cards: Card[], id: string, lane: Lane, index: number): Move[] {
  const card = cards.find((row) => row.id === id);
  if (card === undefined) return [];
  const others = inLane(cards, lane).filter((row) => row.id !== id);
  const at = Math.max(0, Math.min(others.length, index));
  if (laneOf(card) === lane && inLane(cards, lane).findIndex((row) => row.id === id) === at) return [];

  const above = others[at - 1]?.position;
  const below = others[at]?.position;
  let position = 1;
  if (above !== undefined && below !== undefined) position = (above + below) / 2;
  else if (above !== undefined) position = above + 1;
  else if (below !== undefined) position = below - 1;

  if ((above === undefined || position > above) && (below === undefined || position < below)) return [{ id, lane, position }];
  return [...others.slice(0, at), card, ...others.slice(at)].map((row, n) => ({ id: row.id, lane, position: n + 1 }));
}

export type Step = 'left' | 'right' | 'up' | 'down';

/** Where one press of a card's LEFT, RIGHT, UP or DOWN key sends it, or null where there is nowhere to go. */
export function stepFrom(cards: Card[], id: string, step: Step): { lane: Lane; index: number } | null {
  const card = cards.find((row) => row.id === id);
  if (card === undefined) return null;
  const lane = laneOf(card);
  const here = inLane(cards, lane);
  const at = here.findIndex((row) => row.id === id);
  if (step === 'up') return at > 0 ? { lane, index: at - 1 } : null;
  if (step === 'down') return at < here.length - 1 ? { lane, index: at + 1 } : null;
  const next = LANES[LANES.findIndex((row) => row.id === lane) + (step === 'left' ? -1 : 1)];
  // Across: to the bottom of the next column.
  return next === undefined ? null : { lane: next.id, index: inLane(cards, next.id).length };
}

/** The cards as they will be once the writes are in. */
export function applyMoves<T extends Card>(cards: T[], moves: Move[]): T[] {
  return cards.map((card) => {
    const move = moves.find((row) => row.id === card.id);
    return move === undefined ? card : { ...card, lane: move.lane, position: move.position };
  });
}
