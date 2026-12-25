import type { Lane } from './types';

/**
 * Where a card sits on a project's BOARD (which column, and how far down) and where an event sits on its TIMELINE.
 * Pure, so the order can be checked without a page. A place is a number and a smaller one comes first; a row put between
 * two others takes the number half way between them, so one move writes one row and two people moving different rows
 * both land.
 */

export const LANES: { id: Lane; label: string }[] = [
  { id: 'todo', label: 'TO DO' },
  { id: 'doing', label: 'DOING' },
  { id: 'done', label: 'DONE' },
];

export const isLane = (value: unknown): value is Lane => LANES.some((lane) => lane.id === value);

export type Placed = { id: string; position: number };
export type Card = Placed & { lane: Lane | null };
/** A real day as `2026-12-25`, or null where the event's time is in its maker's own words. */
export type Dated = Placed & { date: string | null };

export type Move = Placed & { lane?: Lane };

/** A card nobody has put in a column is still to do. */
export const laneOf = (card: Card): Lane => card.lane ?? 'todo';

/** One column's cards, top first. */
export function inLane<T extends Card>(cards: T[], lane: Lane): T[] {
  return cards.filter((card) => laneOf(card) === lane).sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

/**
 * The writes that put row `id` `index` places from the top of `column` (the rows there, in order; `id` may be among
 * them or not), counting the others. Nothing where it is there already. Usually one write; where two neighbours have no
 * number left between them, the whole column is numbered again.
 */
function slot(column: Placed[], id: string, index: number): Placed[] {
  const others = column.filter((row) => row.id !== id);
  const at = Math.max(0, Math.min(others.length, index));
  if (column.findIndex((row) => row.id === id) === at) return [];

  const above = others[at - 1]?.position;
  const below = others[at]?.position;
  let position = 1;
  if (above !== undefined && below !== undefined) position = (above + below) / 2;
  else if (above !== undefined) position = above + 1;
  else if (below !== undefined) position = below - 1;

  if ((above === undefined || position > above) && (below === undefined || position < below)) return [{ id, position }];
  return [...others.slice(0, at), { id }, ...others.slice(at)].map((row, n) => ({ id: row.id, position: n + 1 }));
}

/** The writes that put card `id` in `lane`, `index` places from the top (counting the other cards there). */
export function placeCard(cards: Card[], id: string, lane: Lane, index: number): Move[] {
  if (!cards.some((row) => row.id === id)) return [];
  return slot(inLane(cards, lane), id, index).map((move) => ({ ...move, lane }));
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

/* --- the timeline ---------------------------------------------------------------------------------------------- */

/** The events, first at the top. Two that two people filed in the same place at once go by their dates. */
export function inTime<T extends Dated>(events: T[]): T[] {
  return [...events].sort((a, b) => a.position - b.position || (a.date ?? '').localeCompare(b.date ?? '') || a.id.localeCompare(b.id));
}

/** The writes that put event `id` `index` places from the top. */
export function placeEvent(events: Dated[], id: string, index: number): Move[] {
  if (!events.some((row) => row.id === id)) return [];
  return slot(inTime(events), id, index);
}

/**
 * Where UP or DOWN sends an event, or null where it may not go: nowhere to go, or it would put two real dates the wrong
 * way round. An event in its maker's own words goes anywhere.
 */
export function stepEvent(events: Dated[], id: string, step: 'up' | 'down'): number | null {
  const sorted = inTime(events);
  const at = sorted.findIndex((row) => row.id === id);
  const to = step === 'up' ? at - 1 : at + 1;
  if (at < 0 || to < 0 || to >= sorted.length) return null;
  const mine = sorted[at].date;
  const theirs = sorted[to].date;
  if (mine !== null && theirs !== null && (step === 'up' ? theirs < mine : theirs > mine)) return null;
  return to;
}

/**
 * The writes that file a dated event where its date belongs: just before the first later date. Nothing where its date is
 * already in order with the others, or where it has no real date (it stays where its maker put it).
 */
export function fileByDate(events: Dated[], id: string): Move[] {
  const sorted = inTime(events);
  const at = sorted.findIndex((row) => row.id === id);
  const date = sorted[at]?.date ?? null;
  if (date === null) return [];
  const inOrder = sorted.every((row, n) => row.date === null || n === at || (n < at ? row.date <= date : row.date >= date));
  if (inOrder) return [];
  const others = sorted.filter((row) => row.id !== id);
  const later = others.findIndex((row) => row.date !== null && row.date > date);
  return slot(sorted, id, later < 0 ? others.length : later);
}

/** The rows as they will be once the writes are in. */
export function applyMoves<T extends Placed>(rows: T[], moves: Move[]): T[] {
  return rows.map((row) => {
    const move = moves.find((one) => one.id === row.id);
    return move === undefined ? row : { ...row, ...move };
  });
}
