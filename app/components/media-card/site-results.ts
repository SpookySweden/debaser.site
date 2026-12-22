/**
 * WEB on MEDIA's search box: the parts with no screen in them (the server's half is lib/web/search/sites.ts). WEB is a scope kept
 * beside the box, as ORIGIN is, and not a word in it: the box is shared with screens that have no WEB (the queue, the dock's MEDIA
 * window, the phone), and RECENT keeps boxes, which must never switch WEB on by themselves. Off unless pressed; the address says `web=1`.
 */
import { looksLikeLink } from '../../lib/web/link-shape';
import type { Shown } from '../../lib/web/media-request';
import { chipsOf, clearedChips, type SearchChip } from '../../lib/web/search-panel';
import { authorsOf, parseWebSearch } from '../../lib/web/web-filters';
import { readAddress } from '../../lib/seeing/address';

/** One web page a search found: its address, its site's name, and what the source says of it. All plain text. */
export type SiteResult = { address: string; site: string; title: string; says: string };
/** `minute` / `day`: this site's own limits. `busy`: the source's. `refused`: the site would not take the search. */
export type SiteProblem = 'slow' | 'busy' | 'failed' | 'minute' | 'day' | 'refused';
export type SitesAnswer = { source: string; sites: SiteResult[] } | { problem: SiteProblem };

export const PROBLEM_WORDS: Readonly<Record<SiteProblem, string>> = {
  slow: 'THE WEB SEARCH TOOK TOO LONG. MEDIA’S OWN RESULTS ARE BELOW.',
  busy: 'THE WEB SEARCH IS BUSY. TRY AGAIN IN A MINUTE.',
  failed: 'THE WEB SEARCH DID NOT ANSWER.',
  minute: 'TOO MANY WEB SEARCHES. WAIT A MINUTE, THEN TRY AGAIN.',
  day: 'THAT IS EVERY WEB SEARCH FOR TODAY. MORE TOMORROW.',
  refused: 'THE WEB SEARCH WAS REFUSED.',
};
/** TRY AGAIN helps with these; the day's limit and a refusal it does not. */
export const canRetry = (problem: SiteProblem): boolean => problem !== 'day' && problem !== 'refused';

/** The route's answer, read back through one door: anything unexpected is a failed search, and an address BROWSER would not open is left out. */
export function readSites(answer: unknown): SitesAnswer {
  const { problem, source, sites } = (typeof answer === 'object' && answer !== null ? answer : {}) as Record<string, unknown>;
  if (typeof problem === 'string') return { problem: Object.prototype.hasOwnProperty.call(PROBLEM_WORDS, problem) ? (problem as SiteProblem) : 'failed' };
  if (typeof source !== 'string' || !Array.isArray(sites)) return { problem: 'failed' };
  const good = sites.filter((each): each is SiteResult => {
    const { address, site, title, says } = (typeof each === 'object' && each !== null ? each : {}) as Record<string, unknown>;
    return [address, site, title, says].every((part) => typeof part === 'string') && /^https?:\/\//.test(address as string) && readAddress(address as string).ok;
  });
  return { source, sites: good };
}

export const webFrom = (value: string | null): boolean => value === '1';

/** An address with `web=1` in it, or without. */
export function withWeb(address: string, on: boolean): string {
  const [path, query = ''] = address.split('?');
  const params = new URLSearchParams(query);
  if (on) params.set('web', '1');
  else params.delete('web');
  const rest = params.toString();
  return rest === '' ? path : `${path}?${rest}`;
}

/**
 * Whether some text holds an address, whole or part of one: `https://...`, `site.net/reset?token=...`, somebody's email. It may be private, so it is
 * never searched for on the web. Wider than `looksLikeLink`, which knows only the links MEDIA can play. A name alone (`node.js`) is words.
 */
export function holdsAddress(text: string): boolean {
  const link: boolean = looksLikeLink(text);
  return link || text.split(/\s+/).some((part) => /:\/\//.test(part) || /^[^/?#]*\.[^/?#.]{2,}[/?#]./.test(part) || /^[^@]+@[^@]+\.[^@]+$/.test(part) || /^[^/]*:\d{2,5}(?:\/|$)/.test(part));
}

/**
 * What WEB asks for the search on screen: the words, or (null) nothing, with the line that says why. Only words somebody searched for: never
 * a pasted link, a word the page picked by itself, or a search under a filter no web page can answer.
 * `box`: the box as it was searched, because `shown` holds only its words, where an address can no longer be told from any others.
 */
export function webAsk(shown: Shown, box: string): { words: string | null; line: string | null } {
  if (shown.kind === 'link' || holdsAddress(parseWebSearch(box).text)) return { words: null, line: 'WEB SEARCHES FOR WORDS, NOT AN ADDRESS. BROWSER OPENS AN ADDRESS.' };
  if (shown.kind !== 'search' || shown.picked === true) return { words: null, line: 'WEB IS ON. TYPE WORDS AND SEARCH TO FIND WEB PAGES.' };
  const { filters, query } = shown;
  const unfit = [
    ...(filters.source !== 'all' ? ['WHERE FROM'] : []),
    ...(filters.type !== 'all' && filters.type !== 'text' ? ['WHAT KIND'] : []),
    ...(authorsOf(filters).length > 0 ? ['CREATOR'] : []),
    ...(filters.lang !== undefined ? ['LANGUAGE'] : []),
    ...(filters.live === true ? ['LIVE'] : []),
  ];
  if (unfit.length > 0) return { words: null, line: `THE WEB WAS NOT ASKED: WEB PAGES CAN’T BE FILTERED BY ${unfit.join(' OR ')}.` };
  return query === '' ? { words: null, line: 'WEB IS ON. TYPE WORDS AND SEARCH TO FIND WEB PAGES.' } : { words: query, line: null };
}

/** WEB's chip among the box's own. A chip only hands back a box, so one that also turns WEB off says so in front of it. */
const WEB_OFF = 'web:off ';
export const webChips = (box: string): { chips: SearchChip[]; cleared: string } => ({
  chips: [...chipsOf(box), { id: 'web', label: 'WEB', removed: `${WEB_OFF}${box}` }],
  cleared: `${WEB_OFF}${clearedChips(box)}`,
});
export const readWebChip = (next: string): { box: string; off: boolean } => (next.startsWith(WEB_OFF) ? { box: next.slice(WEB_OFF.length), off: true } : { box: next, off: false });
