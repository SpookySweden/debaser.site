/**
 * CURATING THE MEDIA FEED (Luke, 2026-12-20: "a tool for me to help curate the media feed, where im shown 50 results and i click the
 * ones that i think need to be investigasted, ones i think should not show up, and ones that i think are positive"): what one of his marks
 * is, and the one reader every mark goes through, from the page and from the file alike. Pure: `Temp/check-media-curation.cjs` holds it.
 */

/** GOOD: more like this. INVESTIGATE: something is wrong with it, look into it. HIDE: it should not be in the feed at all. */
export const MARKS = ['good', 'investigate', 'hide'] as const;
export type Mark = (typeof MARKS)[number];

/** How many results one round shows. */
export const ROUND = 50;

/** One marked result: enough of it to look into later without finding it in the feed again. */
export type MarkedRow = {
  /** The same video or page however it came: `sameKeyOf` (feed-rank.ts). */
  key: string;
  id: string;
  platform: string;
  kind: string;
  title: string;
  creator: string;
  url: string;
  /** Which of the feed's sources it came from, and the words the feed gave for showing it. */
  lane: string;
  why: string;
  mark: Mark;
  /** What he says is wrong, in his own words; '' for none. */
  note: string;
  /** When it was marked, by the server's clock. */
  at: string;
};

/** What the page sends: a mark, or null to take one back. */
export type MarkAsked = Omit<MarkedRow, 'mark' | 'at'> & { mark: Mark | null };

const MOST: Record<'key' | 'id' | 'platform' | 'kind' | 'title' | 'creator' | 'url' | 'lane' | 'why' | 'note', number> = {
  key: 2000,
  id: 500,
  platform: 40,
  kind: 40,
  title: 400,
  creator: 200,
  url: 2000,
  lane: 40,
  why: 300,
  note: 300,
};
const FIELDS = Object.keys(MOST) as (keyof typeof MOST)[];

const isMark = (value: unknown): value is Mark => MARKS.some((mark) => mark === value);

/** What the page sent, or null when it is anything else. Long words are cut; a key or an id too long is refused, since a cut one would name something else. */
export function readAsked(sent: unknown): MarkAsked | null {
  if (typeof sent !== 'object' || sent === null || Array.isArray(sent)) return null;
  const from = sent as Record<string, unknown>;
  if (from.mark !== null && !isMark(from.mark)) return null;
  const words = {} as Record<keyof typeof MOST, string>;
  for (const field of FIELDS) {
    const value = from[field];
    if (typeof value !== 'string') return null;
    if ((field === 'key' || field === 'id') && (value === '' || value.length > MOST[field])) return null;
    words[field] = value.slice(0, MOST[field]);
  }
  return { ...words, mark: from.mark };
}

/** A line of the file, or null when it is not a mark. */
export function readMarked(line: unknown): MarkedRow | null {
  const asked = readAsked(line);
  const at = (line as { at?: unknown } | null)?.at;
  if (asked === null || asked.mark === null || typeof at !== 'string') return null;
  return { ...asked, mark: asked.mark, at };
}

/** The keys that stay out of everybody's feed. */
export const hiddenKeysOf = (rows: readonly MarkedRow[]): string[] => rows.filter((row) => row.mark === 'hide').map((row) => row.key);

export function countMarks(rows: Iterable<{ mark: Mark }>): Record<Mark, number> {
  const counts: Record<Mark, number> = { good: 0, investigate: 0, hide: 0 };
  for (const { mark } of rows) counts[mark] += 1;
  return counts;
}
