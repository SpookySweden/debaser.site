/**
 * Lines brought in from elsewhere (SPEC-bring-your-history.md): `user_visits`, `user_site_rules`, `watch_later`.
 * Metadata only, like the rest of HISTORY: an address, a title and maker as given, a time. Owner only.
 */
import type { VisitSource } from './takeout-visits';

export type BroughtSource = VisitSource | 'browser';

export type Visit = {
  id: string;
  source: BroughtSource;
  browser: string;
  address: string;
  site: string;
  title: string;
  maker: string;
  /** ISO time. */
  visitedAt: string;
  dayOnly: boolean;
};

/** What goes to the database: `user_visits_add`'s line. */
export type VisitIn = { source: BroughtSource; browser?: string; address: string; title: string; maker: string; at: number; dayOnly?: boolean };

export type SiteRule = { site: string; rule: 'forget' | 'dont-learn' };

export type AddResult = { added: number; had: number; refused: number };

/** One name per source, in the words the log shows. */
export const SOURCE_WORDS: Record<BroughtSource | 'site', string> = {
  site: 'DEBASER',
  youtube: 'YOUTUBE',
  'youtube-music': 'YOUTUBE MUSIC',
  browser: 'BROWSER PAGE',
};

/** History is paused: nothing more is taken. */
export class HistoryPaused extends Error {}

/** Lines sent in one request: the database takes at most 1000. */
export const CHUNK = 500;
/** The most lines read for the log at once. */
export const MOST_LINES = 5000;
