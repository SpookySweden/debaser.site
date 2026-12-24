/**
 * MEDIA's LENGTH, DATE and LICENCE filters (Luke, 2026-12-16: "Plan a backend search for them"). Pure and client-safe:
 * the server's fan-out (search/run.ts) and the page (web-filters.ts `matchesFilters`) hold rows to these same rules, so
 * every source behaves the same. `scripts/check-media-attributes.cjs` holds them.
 *
 * A row that says and does not match goes. A row that does not say is KEPT and named UNKNOWN (`unknownFacts`).
 *
 * How a date is compared: the day the row shows (UTC), against whole days, both ends included. `since:2001` starts on
 * 1 January 2001 and `until:2001` ends on 31 December 2001.
 * - A year-only date (books, audiobooks, IPFS, Anna's Archive and KINO store it as 1 January) covers its whole year, and
 *   is kept when any day of that year is in the range.
 * - An estimated date (YouTube's "3 years ago", read as 365-day years) is compared as the day the row shows, so the
 *   filter never disagrees with what is on screen. Near an end of the range it can be out by up to the estimate's step.
 * - A row dated only with the moment it was read (no date from KINO, Vimeo or Anna's Archive) has an unknown date.
 */
import type { WebItem } from './types';

export type DurPick = 'short' | 'medium' | 'long';
export type LicPick = 'pd' | 'cc' | 'open';
export const DUR_PICKS: readonly DurPick[] = ['short', 'medium', 'long'];
export const LIC_PICKS: readonly LicPick[] = ['pd', 'cc', 'open'];

/** `since` / `until` keep the precision typed: `2001`, `2001-05` or `2001-05-03`. */
export type Attributes = { dur?: DurPick; since?: string; until?: string; lic?: LicPick };

export const DUR_LABELS: Readonly<Record<DurPick, string>> = { short: 'SHORT', medium: 'MEDIUM', long: 'LONG' };
export const DUR_SAYS: Readonly<Record<DurPick, string>> = { short: 'UNDER 4 MIN', medium: '4 TO 20 MIN', long: 'OVER 20 MIN' };
export const LIC_LABELS: Readonly<Record<LicPick, string>> = { pd: 'PUBLIC DOMAIN', cc: 'CREATIVE COMMONS', open: 'OPEN' };

/** YouTube's own buckets: under 4 minutes, 4 to 20, over 20. */
const SHORT_UNDER = 4 * 60;
const LONG_OVER = 20 * 60;

const CLEARS = new Set(['any', 'all', 'off']);

export function readDur(word: unknown): DurPick | 'any' | null {
  if (typeof word !== 'string') return null;
  const wanted = word.trim().toLowerCase();
  return CLEARS.has(wanted) ? 'any' : (DUR_PICKS.find((value) => value === wanted) ?? null);
}

export function readLic(word: unknown): LicPick | 'any' | null {
  if (typeof word !== 'string') return null;
  const wanted = word.trim().toLowerCase();
  return CLEARS.has(wanted) ? 'any' : (LIC_PICKS.find((value) => value === wanted) ?? null);
}

export function readDay(word: unknown): string | 'any' | null {
  if (typeof word !== 'string') return null;
  const wanted = word.trim().toLowerCase();
  if (CLEARS.has(wanted)) return 'any';
  const parts = /^([0-9]{4})(?:-([0-9]{2})(?:-([0-9]{2}))?)?$/.exec(wanted);
  if (parts === null || Number(parts[1]) < 1000) return null;
  const month = Number(parts[2] ?? '01');
  const day = Number(parts[3] ?? '01');
  const date = new Date(Date.UTC(Number(parts[1]), month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? wanted : null;
}

/** The first day a typed date covers, `YYYY-MM-DD`. */
export function firstDay(value: string): string {
  return value.length === 4 ? `${value}-01-01` : value.length === 7 ? `${value}-01` : value;
}

/** The last day a typed date covers. */
export function lastDay(value: string): string {
  if (value.length === 4) return `${value}-12-31`;
  if (value.length === 7) return new Date(Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5, 7)), 0)).toISOString().slice(0, 10);
  return value;
}

export function hasAttributes(wanted: Attributes): boolean {
  return wanted.dur !== undefined || wanted.since !== undefined || wanted.until !== undefined || wanted.lic !== undefined;
}

/** Only the four, for handing on. */
export function attributesOf(search: Attributes): Attributes {
  return {
    ...(search.dur ? { dur: search.dur } : {}),
    ...(search.since ? { since: search.since } : {}),
    ...(search.until ? { until: search.until } : {}),
    ...(search.lic ? { lic: search.lic } : {}),
  };
}

export type AttributeRow = Partial<Pick<WebItem, 'platform' | 'durationSeconds' | 'licenseUrl' | 'publishedAt' | 'fetchedAt' | 'live'>>;

/** Null: it does not say (no length, a length of zero, or a live stream, which has none yet). */
export function lengthOf(item: AttributeRow): DurPick | null {
  const seconds = item.durationSeconds;
  if (item.live === true || seconds === undefined || !Number.isFinite(seconds) || seconds <= 0) return null;
  return seconds < SHORT_UNDER ? 'short' : seconds > LONG_OVER ? 'long' : 'medium';
}

/** Null: no licence, or an address this does not recognise. */
export function licencesOf(url: string | undefined): readonly LicPick[] | null {
  if (url === undefined) return null;
  const path = /^https?:\/\/(?:www\.)?creativecommons\.org\/([^?#]*)/i.exec(url)?.[1]?.toLowerCase();
  if (path === undefined) return null;
  if (path.startsWith('publicdomain/zero/')) return ['pd', 'cc', 'open'];
  if (path.startsWith('publicdomain/mark/') || path.startsWith('licenses/publicdomain')) return ['pd', 'open'];
  const code = /^licenses\/(by(?:-nc)?(?:-sa|-nd)?|nc(?:-sa)?|nd|sa|sampling\+?|nc-sampling\+)\//.exec(path)?.[1];
  if (code === undefined) return null;
  return code === 'by' || code === 'by-sa' ? ['cc', 'open'] : ['cc'];
}

const YEAR_ONLY = new Set<string>(['books', 'audiobooks', 'ipfs', 'anna', 'kino']);
const MAY_BE_DATELESS = new Set<string>(['kino', 'vimeo', 'anna']);

/** The first and last day the row's date can mean, or null when it does not say. */
export function daysOf(item: AttributeRow): { from: string; to: string } | null {
  const stamp = item.publishedAt;
  if (stamp === undefined || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(stamp)) return null;
  const platform = item.platform ?? '';
  if (MAY_BE_DATELESS.has(platform) && stamp === item.fetchedAt) return null;
  const day = stamp.slice(0, 10);
  if (YEAR_ONLY.has(platform) && day.endsWith('-01-01') && /T00:00:00(\.000)?Z$/.test(stamp)) return { from: day, to: `${day.slice(0, 4)}-12-31` };
  return { from: day, to: day };
}

export type UnknownFact = 'LENGTH' | 'DATE' | 'LICENCE';

/** What an active filter asks about and the row does not say. */
export function unknownFacts(item: AttributeRow, wanted: Attributes): UnknownFact[] {
  return [
    ...(wanted.dur !== undefined && lengthOf(item) === null ? (['LENGTH'] as const) : []),
    ...((wanted.since !== undefined || wanted.until !== undefined) && daysOf(item) === null ? (['DATE'] as const) : []),
    ...(wanted.lic !== undefined && licencesOf(item.licenseUrl) === null ? (['LICENCE'] as const) : []),
  ];
}

export function matchesAttributes(item: AttributeRow, wanted: Attributes): boolean {
  if (wanted.dur !== undefined) {
    const length = lengthOf(item);
    if (length !== null && length !== wanted.dur) return false;
  }
  if (wanted.since !== undefined || wanted.until !== undefined) {
    const days = daysOf(item);
    if (days !== null) {
      if (wanted.since !== undefined && days.to < firstDay(wanted.since)) return false;
      if (wanted.until !== undefined && days.from > lastDay(wanted.until)) return false;
    }
    // Dates that contradict each other can match nothing, a row with no date included.
    if (impossibleRange(wanted)) return false;
  }
  if (wanted.lic !== undefined) {
    const licences = licencesOf(item.licenseUrl);
    if (licences !== null && !licences.includes(wanted.lic)) return false;
  }
  return true;
}

function impossibleRange(wanted: Attributes): boolean {
  return wanted.since !== undefined && wanted.until !== undefined && firstDay(wanted.since) > lastDay(wanted.until);
}

/** Why the dates asked for can match nothing, or null. */
export function impossibleWords(wanted: Attributes, now: Date = new Date()): string | null {
  if (impossibleRange(wanted)) return 'NOTHING CAN MATCH: SINCE IS AFTER UNTIL.';
  if (wanted.since !== undefined && firstDay(wanted.since) > now.toISOString().slice(0, 10)) return 'NOTHING CAN MATCH: SINCE IS LATER THAN TODAY.';
  return null;
}

/** How many further pages a screen reads by itself when these filters have emptied every page so far. */
export const SKIP_PAGES = 2;
export const READING_ON = 'NONE SO FAR FITS THOSE FILTERS. READING FURTHER...';
export const MORE_TO_READ = 'NONE ON THE PAGES READ SO FAR FITS THOSE FILTERS. THERE ARE MORE: PRESS LOAD MORE.';

/**
 * These filters have left the list with nothing although a source has more: the screen reads on (`SKIP_PAGES` pages at
 * most), then says so and offers LOAD MORE. It never says nothing matches, and never seeds a word meanwhile.
 */
export function emptiedByFilters(wanted: Attributes, rows: number, sourcesWithMore: number): boolean {
  return hasAttributes(wanted) && impossibleWords(wanted) === null && rows === 0 && sourcesWithMore > 0;
}

/** The filters in plain words, for READ AS and the SHOWING line. */
export function attributeWords(wanted: Attributes): string[] {
  return [
    ...(wanted.dur ? [`${DUR_LABELS[wanted.dur]} (${DUR_SAYS[wanted.dur]})`] : []),
    ...(wanted.since ? [`SINCE ${wanted.since}`] : []),
    ...(wanted.until ? [`UNTIL ${wanted.until}`] : []),
    ...(wanted.lic ? [LIC_LABELS[wanted.lic]] : []),
  ];
}

/** How many of the rows each LENGTH and LICENCE key would keep, counting only rows that say. */
export function countAttributes(rows: readonly AttributeRow[]): { dur: Partial<Record<DurPick, number>>; lic: Partial<Record<LicPick, number>> } {
  const dur: Partial<Record<DurPick, number>> = {};
  const lic: Partial<Record<LicPick, number>> = {};
  for (const row of rows) {
    const length = lengthOf(row);
    if (length !== null) dur[length] = (dur[length] ?? 0) + 1;
    for (const licence of licencesOf(row.licenseUrl) ?? []) lic[licence] = (lic[licence] ?? 0) + 1;
  }
  return { dur, lic };
}
