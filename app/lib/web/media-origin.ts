/**
 * MEDIA's ORIGIN keys (MEDIA-DESIGN 0.9 and Q19; Luke's recommended answer, taken 2026-12-18): ALL / FROM YOUR BROWSING / KEPT IN
 * BROWSER / MEDIA SOURCES. They show only while the reader is signed in AND their "browser suggestions" switch is on.
 * Today a search or a filter folds NO browsed card in (feed-fold.ts); an ORIGIN key is how the reader asks for them on purpose,
 * and a search then also reads their own browsing by title (only their own rows, only because they pressed it).
 * Pure: `scripts/check-media-origin.cjs` holds it. Kept in the address as `origin=` (nothing for ALL).
 */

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

/**
 * Which MEDIA source a page's site belongs to, by the hosts each source is allowed (hosts.ts PLATFORM_HOSTS), not by a word in the host:
 * `archive.org` is INTERNET ARCHIVE, `commons.wikimedia.org` WIKIMEDIA COMMONS. A site no source claims (a blog, KINO's TMDB, a reading feed) is null,
 * so a WHERE FROM key keeps only the cards that really are from that source.
 */
export function sourceOfSite(site: string): string | null {
  const host = site.toLowerCase().replace(/^(www|m|music)\./, '');
  for (const [platform, addresses] of Object.entries(PLATFORM_HOSTS)) {
    const hosts = [...addresses.hosts, ...(addresses.pageHosts ?? [])].map((one) => one.toLowerCase().replace(/^(www|m|music)\./, ''));
    if (hosts.some((one) => host === one || host.endsWith('.' + one))) return platform;
  }
  return null;
}

/** KEPT IN BROWSER's pages: anyone's that are not private, and the reader's own whether private or not (private only hides a page from OTHER people). */
export function keptVisible<T extends { private: boolean; ownerId: string }>(pages: readonly T[], me: string | null): T[] {
  return pages.filter((page) => !page.private || (me !== null && page.ownerId === me));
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
      (ask.source === 'all' || sourceOfSite(item.site) === ask.source),
  );
}
