/**
 * SEARCH's SORT and quick filters (SPEC-search-everything.md: BEST MATCH, NEWEST, MOST VIEWED; video, film, show, book,
 * site, live). Pure. A row without the fact a sort needs keeps its place after those that have it; views are never compared
 * with downloads or with who is watching: MOST VIEWED takes turns between sources, as MEDIA's POPULAR does.
 */
export type Sort = 'best' | 'newest' | 'viewed';
export type Only = 'video' | 'film' | 'show' | 'book' | 'site' | 'live';

export const SORTS: readonly { id: Sort; label: string; does: string }[] = [
  { id: 'best', label: 'BEST MATCH', does: "each source's own order, best first" },
  { id: 'newest', label: 'NEWEST', does: 'the newest first within each section; things with no date after' },
  { id: 'viewed', label: 'MOST VIEWED', does: 'the most seen or taken first, sources taking turns; things with no count after' },
];
export const ONLIES: readonly { id: Only; label: string }[] = [
  { id: 'video', label: 'VIDEO' },
  { id: 'film', label: 'FILM' },
  { id: 'show', label: 'SHOW' },
  { id: 'book', label: 'BOOK' },
  { id: 'site', label: 'SITE' },
  { id: 'live', label: 'LIVE' },
];

/** What a row can be sorted and filtered by; absent fields are unknown. */
export type Ranks = { at?: number; count?: { n: number; of: string }; source?: string; is?: readonly Only[] };

export function arrange<Row extends { ranks?: Ranks }>(rows: readonly Row[], sort: Sort, only: Only | null): Row[] {
  const kept = only === null ? [...rows] : rows.filter((row) => row.ranks?.is?.includes(only));
  if (sort === 'newest') {
    // Stable: rows with the same date, or none, keep their order.
    return kept.sort((a, b) => (b.ranks?.at ?? -Infinity) - (a.ranks?.at ?? -Infinity) || 0);
  }
  if (sort === 'viewed') {
    const bySource = new Map<string, Row[]>();
    const unknown: Row[] = [];
    for (const row of kept) {
      const count = row.ranks?.count;
      if (count === undefined) unknown.push(row);
      else {
        const key = `${row.ranks?.source ?? ''} ${count.of}`;
        bySource.set(key, [...(bySource.get(key) ?? []), row]);
      }
    }
    const lists = [...bySource.values()].map((list) => list.sort((a, b) => (b.ranks?.count?.n ?? 0) - (a.ranks?.count?.n ?? 0)));
    const turns: Row[] = [];
    for (let at = 0; lists.some((list) => at < list.length); at += 1) for (const list of lists) if (at < list.length) turns.push(list[at]);
    return [...turns, ...unknown];
  }
  return kept;
}
