/**
 * MEDIA's ORIGIN keys (MEDIA-DESIGN 0.9 and Q19; Luke's recommended answer, taken 2026-12-18): ALL / FROM YOUR BROWSING / KEPT IN
 * BROWSER / MEDIA SOURCES. They show only while the reader is signed in AND their "browser suggestions" switch is on.
 * Today a search or a filter folds NO browsed card in (feed-fold.ts); an ORIGIN key is how the reader asks for them on purpose,
 * and a search then also reads their own browsing by title (only their own rows, only because they pressed it).
 * Pure: `scripts/check-media-origin.cjs` holds it. Kept in the address as `origin=` (nothing for ALL).
 */

import { ANNAS_HOSTS } from './annas-hosts';
import { ARXIV_PAGE_HOST, articleHosts, EUROPE_PMC_PAGE_HOST, WIKIPEDIA_HOST } from './brief/feeds';
import { PLATFORM_HOSTS } from './hosts';

export type Origin = 'all' | 'browsing' | 'kept' | 'media';

export const ORIGINS: readonly { value: Origin; label: string; says: string }[] = [
  { value: 'all', label: 'ALL', says: 'Everything MEDIA finds. In your own feed a few cards from your browsing are laid among the rest, as before.' },
  { value: 'browsing', label: 'FROM YOUR BROWSING', says: 'Only videos and songs you opened in BROWSER, and pages you kept. Yours alone. A search reads their titles.' },
  { value: 'kept', label: 'KEPT IN BROWSER', says: 'Only pages people kept in BROWSER. A search reads their titles.' },
  { value: 'media', label: 'MEDIA SOURCES', says: "Only what MEDIA's own sources hand over: nothing from your browsing, even in your feed." },
];

/** `origin=` in an address; anything else (or nothing) is ALL. */
export function originFrom(word: string | null | undefined): Origin {
  return ORIGINS.some((origin) => origin.value === word) ? (word as Origin) : 'all';
}

/** An address with `origin=` set, or taken out for ALL; every other part untouched. */
export function withOrigin(address: string, origin: Origin): string {
  const [path, query = ''] = address.split('?');
  const params = new URLSearchParams(query);
  if (origin === 'all') params.delete('origin');
  else params.set('origin', origin);
  const rest = params.toString();
  return rest === '' ? path : `${path}?${rest}`;
}

/** The ORIGIN keys are drawn only for a signed-in reader whose switch is on. `on`: null while it is still read. */
export function originShown(signedIn: boolean, on: boolean | null): boolean {
  return signedIn && on === true;
}

/** What to say, in place of the keys, when the reader is signed in but the switch is off (null: say nothing). */
export function originOffLine(signedIn: boolean, on: boolean | null): string | null {
  return signedIn && on === false ? 'BROWSER SUGGESTIONS ARE OFF' : null;
}

/** The words of a search, split the way the page's own search reads them: lower case, no marks, quotes dropped. */
export function wordsOf(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[\s"]+/)
    .filter((word) => word.length > 0);
}

/** A thing matches a search when every word is somewhere in its title or site; no words matches everything. */
export function matchesWords(parts: readonly string[], words: readonly string[]): boolean {
  if (words.length === 0) return true;
  const hay = wordsOf(parts.join(' ')).join(' ');
  return words.every((word) => hay.includes(word));
}

/** What the box asks that a browsed card can be tested against: the kind and the source; the rest a card cannot answer. */
export type OriginAsk = {
  /** The words the reader typed (never a seed the page picked). */
  words: readonly string[];
  /** WHAT KIND: 'all', 'video', 'audio', 'image' or 'text'. */
  type: string;
  /** WHERE FROM as MEDIA's source value (`youtube`, `internet_archive`...), 'all' for none. */
  source: string;
  /** How many creators (from:) the box names, whether it asks a language, whether it asks ON NOW. */
  creators: number;
  lang: boolean;
  live: boolean;
};

/** The filters a browsed card carries nothing to answer (no creator, language or on-now mark): said in words when one is set. */
export function originUnfit(ask: Pick<OriginAsk, 'creators' | 'lang' | 'live'>): string[] {
  return [...(ask.creators > 0 ? ['A CREATOR'] : []), ...(ask.lang ? ['A LANGUAGE'] : []), ...(ask.live ? ['ON NOW'] : [])];
}

/** A browsed card's kind as MEDIA's WHAT KIND words it: a video, a song (audio), or a page (text). */
export function kindOfCard(kind: string): 'video' | 'audio' | 'text' {
  return kind === 'video' ? 'video' : kind === 'music' ? 'audio' : 'text';
}

const bare = (host: string) => host.toLowerCase().replace(/^(www|m|music)\./, '');
const on = (host: string, hosts: readonly string[]) => hosts.some((one) => host === bare(one) || host.endsWith('.' + bare(one)));

/**
 * Which MEDIA sources a page's site belongs to (a site may belong to more than one), by the hosts each source is allowed, never by a word in the
 * host: `archive.org` is INTERNET ARCHIVE, `commons.wikimedia.org` WIKIMEDIA COMMONS, `www.themoviedb.org` KINO. The platforms come from hosts.ts; the READING sources
 * (PAPERS, NEWS, LONG READS, TECH) from the pages their feeds link to (brief/feeds.ts, the same lists brief/addresses.ts checks rows against, kept out of
 * hosts.ts on purpose: adding them there broke the layout's prerender); ANNA'S ARCHIVE from its mirrors (annas-hosts.ts); BOOKS also takes Standard Ebooks and
 * IPFS pages, as MEDIA's own in:books keeps those rows. A site no source claims (a blog) is in none, so a WHERE FROM key never shows it.
 */
export function sourcesOfSite(site: string): string[] {
  const host = bare(site);
  const found = new Set<string>();
  for (const [platform, addresses] of Object.entries(PLATFORM_HOSTS)) {
    // The FIRST platform that lists the host owns it: AUDIOBOOKS lists archive.org only as its picture host, so a match-every-platform loop made every archive.org page an audiobook.
    if (on(host, [...addresses.hosts, ...(addresses.pageHosts ?? [])])) {
      found.add(platform);
      break;
    }
  }
  if (found.has('standard_ebooks') || found.has('ipfs')) found.add('books');
  if (on(host, [ARXIV_PAGE_HOST, EUROPE_PMC_PAGE_HOST])) found.add('paper');
  if (on(host, [...articleHosts('news').pages, WIKIPEDIA_HOST])) found.add('news');
  if (on(host, [...articleHosts('longread').pages, WIKIPEDIA_HOST])) found.add('longread');
  if (on(host, articleHosts('tech').pages)) found.add('tech');
  if (on(host, ANNAS_HOSTS)) found.add('anna');
  return [...found];
}

/** The tag OWN WEB's automatic keeps carry (the same word as own-web.ts \`OWN_WEB_TAG\`, copied: that file reads the store). */
export const OWN_WEB_WORD = 'OWN WEB';

/**
 * KEPT IN BROWSER's pages: anyone's that are not private, and the reader's own KEEP PAGE pages whether private or not (private only hides a page from OTHER
 * people). OWN WEB's automatic pages (every page the owner opens, once a day, always private) are their own list, as in BROWSER's own KEPT: left out.
 */
export function keptVisible<T extends { private: boolean; ownerId: string; tags: readonly string[] }>(pages: readonly T[], me: string | null): T[] {
  return pages.filter((page) => !page.tags.includes(OWN_WEB_WORD) && (!page.private || (me !== null && page.ownerId === me)));
}

/**
 * Whether the result area waits for the browsing read: an ORIGIN page (a link, a reload, the return to MEDIA) must not draw ALL first and
 * then jump to the list when the switch read answers. Held while the account is still being read, or while a signed-in reader's switch is.
 */
export function originHeld(origin: Origin, authLoading: boolean, signedIn: boolean, on: boolean | null): boolean {
  return origin !== 'all' && (authLoading || (signedIn && on === null));
}

/**
 * The reader's own cards that answer the box: every typed word in the title or site, the WHAT KIND chosen, the WHERE FROM chosen (the site
 * names it), and none at all while a filter is set that a card cannot answer (creator, language, ON NOW), so the list never claims
 * a filter it ignored.
 */
export function cardsFor<T extends { title: string; site: string }>(items: readonly T[], ask: OriginAsk, kindOf: (item: T) => 'video' | 'audio' | 'text'): T[] {
  if (originUnfit(ask).length > 0) return [];
  return items.filter(
    (item) =>
      matchesWords([item.title, item.site], ask.words) &&
      (ask.type === 'all' || kindOf(item) === ask.type) &&
      (ask.source === 'all' || sourcesOfSite(item.site).includes(ask.source)),
  );
}
