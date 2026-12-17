/**
 * MEDIA's DENSITY (Luke, 2026-12-16: "both a maximalist and minimalist layout and the things inbetween"; MEDIA-DESIGN 5d): five
 * stops from one search box and big pictures to everything at once. Inside a stop every card is the same size with its keys on
 * the same line; moving the stop changes all cards together. The rules alone, with no browser and no imports; what is
 * remembered is `media-density-store.ts`.
 */
export type MediaDensity = 'minimal' | 'calm' | 'standard' | 'rich' | 'maximal';

export const DENSITIES: readonly { value: MediaDensity; label: string; line: string }[] = [
  { value: 'minimal', label: 'MINIMAL', line: 'THE SEARCH BOX, BIG PICTURES AND TITLES' },
  { value: 'calm', label: 'CALM', line: 'FEWER PARTS, MORE ROOM' },
  { value: 'standard', label: 'STANDARD', line: 'THE USUAL PAGE' },
  { value: 'rich', label: 'RICH', line: 'SMALLER CARDS, WITH DESCRIPTIONS AND TAGS' },
  { value: 'maximal', label: 'MAXIMAL', line: 'SMALLEST CARDS, FILTERS OPEN, COUNTS' },
];

/** A browser that never chose, in a theme that says nothing. */
export const DEFAULT_DENSITY: MediaDensity = 'standard';

/** The stop a theme opens at until the reader picks one (Luke, 2026-12-16, Q11). Any theme not named opens at STANDARD; EDITORIAL and ARCHIVE are built later. */
const THEME_OPENS: ReadonlyMap<string, MediaDensity> = new Map([['signal', 'rich'], ['editorial', 'calm'], ['archive', 'rich']]);

export function openingDensity(theme: string): MediaDensity {
  return THEME_OPENS.get(theme) ?? DEFAULT_DENSITY;
}

const at = (stop: MediaDensity) => DENSITIES.findIndex((one) => one.value === stop);

/** A `density=` from an address or storage, or null: anything else is ignored, never an error. */
export function densityFrom(value: unknown): MediaDensity | null {
  return DENSITIES.find((stop) => stop.value === value)?.value ?? null;
}

/** The stop beside this one, staying at the ends. */
export function densityBeside(stop: MediaDensity, by: -1 | 1): MediaDensity {
  return DENSITIES[Math.max(0, Math.min(DENSITIES.length - 1, at(stop) + by))].value;
}

/** Under this many pixels the results are a narrow window (Q14). */
export const NARROW_PX = 520;

/** What is drawn: in a narrow window anything fuller than CALM steps down to CALM by itself, unless the reader pressed a stop there. */
export function densityDrawn(chosen: MediaDensity, narrow: boolean, pressedHere: boolean): MediaDensity {
  return narrow && !pressedHere && at(chosen) > at('calm') ? 'calm' : chosen;
}

/** What storage holds: a stop per theme. Anything else in it is dropped. */
export function parseDensities(raw: string | null): Record<string, MediaDensity> {
  if (raw === null) return {};
  try {
    const kept: unknown = JSON.parse(raw);
    if (typeof kept !== 'object' || kept === null || Array.isArray(kept)) return {};
    return Object.fromEntries(Object.entries(kept).flatMap(([theme, stop]) => (densityFrom(stop) === null ? [] : [[theme, stop as MediaDensity]])));
  } catch {
    return {};
  }
}

/** MAXIMAL's line of counts: only what the page's own rows say (kind, place, date). No likes, views or ratings. */
export function pageStats(items: readonly { kind: string; platform: string; publishedAt: string; live?: boolean }[]): string[] {
  if (items.length === 0) return [];
  const kinds = new Map<string, number>();
  for (const item of items) kinds.set(item.kind, (kinds.get(item.kind) ?? 0) + 1);
  const places = new Set(items.map((item) => item.platform)).size;
  const live = items.filter((item) => item.live === true).length;
  const newest = items.filter((item) => item.live !== true).map((item) => item.publishedAt.slice(0, 10)).sort().at(-1);
  return [
    `${items.length} SHOWN`,
    ...[...kinds].sort((a, b) => b[1] - a[1]).map(([kind, count]) => `${count} ${kind.toUpperCase()}`),
    ...(live > 0 ? [`${live} LIVE`] : []),
    `${places} ${places === 1 ? 'PLACE' : 'PLACES'}`,
    ...(newest === undefined ? [] : [`NEWEST ${newest}`]),
  ];
}
