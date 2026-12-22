/**
 * TV MODE's rules on MEDIA's SHELVES (Luke, 2026-12-16: "Real TV mode"): where a remote's arrows go, where the focus comes back to
 * when what held it has gone, how far to scroll so a card is whole on screen, and who is offered the mode. Pure, with no page in
 * it, so scripts/check-tv-mode.cjs holds every rule; use-tv-mode.ts reads the page and does what these say.
 *
 * The page is LINES, top to bottom: the keys above the feed (a line per row of keys), the big pick with NEXT PICK, each shelf's cards
 * with its SEE ALL, and what stands under them. A line's `tail` is the keys after its cards: RIGHT past the last card reaches them.
 */
export type TvLine = { cards: number; tail: number };
export type TvSpot = { line: number; at: number };

export const TV_ARROWS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

/**
 * Where an arrow goes. LEFT and RIGHT along the line, staying put at its ends. UP and DOWN to the next line that has anything on it (an
 * empty row is stepped over), to the stop standing nearest under this one: its cards first, its tail only when it has no cards.
 * `middle` is where a stop's middle stands across the screen.
 */
export function tvMove(lines: readonly TvLine[], from: TvSpot, key: string, middle: (spot: TvSpot) => number): TvSpot {
  const here = lines[from.line];
  if (here === undefined) return from;
  if (key === 'ArrowLeft') return { line: from.line, at: Math.max(0, from.at - 1) };
  if (key === 'ArrowRight') return { line: from.line, at: Math.min(here.cards + here.tail - 1, from.at + 1) };
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return from;
  const step = key === 'ArrowDown' ? 1 : -1;
  for (let line = from.line + step; line >= 0 && line < lines.length; line += step) {
    const count = lines[line].cards > 0 ? lines[line].cards : lines[line].tail;
    if (count === 0) continue;
    const under = middle(from);
    let best = 0;
    let least = Infinity;
    for (let at = 0; at < count; at += 1) {
      const away = Math.abs(middle({ line, at }) - under);
      if (away < least) [best, least] = [at, away];
    }
    return { line, at: best };
  }
  return from;
}

/** Things whose tops differ by less than this stand on one line. */
const SAME_LINE = 12;

/** Keys as the eye reads them: one line per row of keys, each left to right. Gives back the indexes. */
export function linesByTop(spots: readonly { left: number; top: number }[]): number[][] {
  const lines: { top: number; at: number[] }[] = [];
  const down = spots.map((_, at) => at).sort((a, b) => spots[a].top - spots[b].top || spots[a].left - spots[b].left);
  for (const at of down) {
    const last = lines.at(-1);
    if (last !== undefined && spots[at].top - last.top < SAME_LINE) last.at.push(at);
    else lines.push({ top: spots[at].top, at: [at] });
  }
  return lines.map((line) => line.at.sort((a, b) => spots[a].left - spots[b].left));
}

/** What is remembered of where the focus was: enough to find it, or the nearest thing to it, on a page drawn again. */
export type TvPlace = {
  /** 'shelves', 'grid' (a search's results) or 'keys' (nothing with cards). */
  layout: string;
  /** The row: a shelf's id, `pick`, or null. */
  row: string | null;
  /** The card's own id, null for one that has none or for a key. */
  card: string | null;
  /** Which of the lines with cards on it this was, and how far along. */
  nth: number;
  at: number;
};
/** A line that holds cards, as it stands now. */
export type TvRow = { line: number; row: string | null; cards: readonly (string | null)[]; tail: number };

/**
 * Where the focus comes back to. The same card, wherever it is now; else the same place in the same row (a shorter row: its last); else
 * the row now standing where that row stood. On another layout (SEE ALL ran a search), or with nothing remembered, the first card.
 * Null while there is no card at all: the rows are still being read, so the caller waits.
 */
export function tvReturn(rows: readonly TvRow[], layout: string, was: TvPlace | null): TvSpot | null {
  const full = rows.filter((row) => row.cards.length > 0);
  if (full.length === 0) return null;
  const first = { line: full[0].line, at: 0 };
  if (was === null) return first;
  if (was.card !== null) {
    for (const row of full) {
      const at = row.cards.indexOf(was.card);
      if (at >= 0) return { line: row.line, at };
    }
  }
  if (was.layout !== layout) return first;
  const same = was.row === null ? undefined : full.find((row) => row.row === was.row);
  if (same !== undefined) return { line: same.line, at: Math.min(was.at, same.cards.length + same.tail - 1) };
  const near = full[Math.max(0, Math.min(was.nth, full.length - 1))];
  return { line: near.line, at: Math.min(was.at, near.cards.length - 1) };
}

/**
 * How far to scroll so that `start`..`end` stands whole between `from` and `to`: nothing when it already does, the least that does it,
 * and its start when it is longer than the room.
 */
export function scrollToShow(start: number, end: number, from: number, to: number): number {
  if (end - start > to - from || start < from) return start - from;
  return end > to ? end - to : 0;
}

/** Browsers that say they are a television, or a box plugged into one. */
const TV_AGENT = /smart-?\s?tv|\bweb0s\b|webos\.tv|netcast|hbbtv|googletv|google tv|android tv|appletv|apple tv|\bcrkey\b|\baft[a-z0-9]{1,6}\b|bravia|\broku\b|\bvidaa\b|\bviera\b|aquos|tizen.*\btv\b/i;

export function isTvAgent(agent: string): boolean {
  return TV_AGENT.test(agent);
}

/** A screen this long with nothing finer than a finger to point with is a television or a wall; the biggest tablets are under 1400. */
export const TV_SCREEN_PX = 1600;

/** Whether TV MODE is offered: never switched on, only offered, and never again once turned down. */
export function offersTv({ agent, longSide, coarse, dismissed }: { agent: string; longSide: number; coarse: boolean; dismissed: boolean }): boolean {
  return !dismissed && (isTvAgent(agent) || (coarse && longSide >= TV_SCREEN_PX));
}
