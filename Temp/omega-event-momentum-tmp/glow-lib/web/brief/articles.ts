/**
 * News, long reads and tech links from the hand-picked article feeds in `./feeds.ts` (SPEC-media-feed.md): RSS 2.0,
 * RSS 1.0 (RDF) or Atom, one GET per feed, parsed by the strict bounded reader in `../adapters/xml.ts`. Server-only.
 *
 * Kept: headline, the feed's own summary, author, date, the article's address rebuilt from its listed host and path
 * (query and fragment dropped), the entry's categories as words where the feed is marked for it, and a picture only
 * where the feed's picture host and path rule pass. Never the article's text. Hacker News and Lobsters entries keep only
 * the title, the date, the story's own address (`openLink`, decision 2A) and, for Lobsters, its tags: no points, no
 * comment counts, no comments link, no usernames.
 */
import { createHash } from 'node:crypto';
import { safeFetchText, type FetchLike } from '../safe-fetch';
import { isAllowedUrl } from '../urls';
import { MAX_TEXT_LENGTH, plausibleIsoDate, sanitiseText } from '../sanitise';
import type { WebItem } from '../types';
import { child, childText, children, parseXml, type XmlElement } from '../adapters/xml';
import { creatorName } from '../adapters/podcast';
import { openLink, openLinkSite, thumbOn, thumbRulesOf, type ArticleFeed, type ThumbShape } from './feeds';

export const ARTICLES_PER_FEED = 40;

/** The entries of an RSS 2.0, RSS 1.0 (RDF) or Atom document, or a thrown error when it is none of them. */
export function entriesOf(root: XmlElement): XmlElement[] {
  if (root.name === 'rss') {
    const channel = child(root, 'channel');
    if (!channel) throw new Error('RSS without a channel');
    return children(channel, 'item');
  }
  if (root.name === 'rdf:RDF') return children(root, 'item');
  if (root.name === 'feed') return children(root, 'entry');
  throw new Error('not an RSS or Atom feed');
}

/** The entry's link as the feed gives it: RSS `<link>`, or Atom's alternate `<link href>`. */
function rawLink(entry: XmlElement): string | undefined {
  if (entry.name === 'entry') {
    const links = children(entry, 'link');
    const alternate = links.find((link) => (link.attrs.rel ?? 'alternate') === 'alternate') ?? links[0];
    return alternate?.attrs.href;
  }
  return childText(entry, 'link');
}

/** The article's address for this feed (see the top of this file), or null when it is off the feed's list. */
export function articleLink(value: string | undefined, feed: ArticleFeed): string | null {
  const text = value?.trim();
  if (!text) return null;
  if (feed.open) return openLink(text);
  if (!isAllowedUrl(text, feed.linkHosts)) return null;
  const url = new URL(text);
  if (!new RegExp(`^(?:${feed.linkPath})$`).test(url.pathname)) return null;
  return `https://${url.hostname.toLowerCase()}${url.pathname}`;
}

/** The width a card is happiest with: a picture nearest to it is taken, never the largest blindly. */
const WANTED_WIDTH = 700;

/** The `<img>` pictures inside an entry's own text (its summary or content), with the width each names. */
function pictureTags(html: string | undefined): { url: string | undefined; width: number | undefined }[] {
  if (!html) return [];
  const found: { url: string | undefined; width: number | undefined }[] = [];
  for (const tag of html.match(/<img\b[^>]*>/gi)?.slice(0, 30) ?? []) {
    const src = tag.match(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const width = tag.match(/\swidth\s*=\s*["']?([0-9]{1,5})/i);
    found.push({ url: (src?.[1] ?? src?.[2])?.replace(/&amp;/g, '&'), width: width ? Number(width[1]) : undefined });
  }
  return found;
}

/**
 * The entry's picture on the feed's picture shapes, or undefined: the feed's own picture tags first in order, then the
 * pictures inside the entry's text. Of those that pass, the one nearest 700 wide wins (the first on a tie; one with no
 * width named comes last). A shape that names a query keeps it whole; otherwise the query is dropped.
 */
export function articlePicture(entry: XmlElement, feed: ArticleFeed): string | undefined {
  const rules = thumbRulesOf(feed);
  if (rules.length === 0) return undefined;
  const shapes: ThumbShape[] = rules.map((rule) => ({
    host: rule.host,
    path: new RegExp(`^(?:${rule.path})$`),
    query: new RegExp(`^(?:${rule.query ?? ''})$`),
    keep: rule.query !== undefined,
  }));
  const widthOf = (value: string | undefined) => (value && /^[0-9]{1,5}$/.test(value) ? Number(value) : undefined);
  const candidates: { url: string | undefined; width: number | undefined }[] = [
    ...children(entry, 'media:thumbnail').map((one) => ({ url: one.attrs.url, width: widthOf(one.attrs.width) })),
    ...children(entry, 'media:content')
      .filter((one) => one.attrs.medium === 'image' || (one.attrs.type ?? '').startsWith('image/') || (one.attrs.medium === undefined && one.attrs.type === undefined))
      .map((one) => ({ url: one.attrs.url, width: widthOf(one.attrs.width) })),
    ...children(entry, 'enclosure')
      .filter((one) => (one.attrs.type ?? '').startsWith('image/'))
      .map((one) => ({ url: one.attrs.url, width: undefined })),
    ...['content:encoded', 'content', 'description', 'summary'].flatMap((name) => pictureTags(childText(entry, name))),
  ];
  let best: { url: string; gap: number } | undefined;
  for (const candidate of candidates) {
    const url = thumbOn(candidate.url, shapes, 'read');
    if (!url) continue;
    const gap = candidate.width === undefined ? Number.MAX_SAFE_INTEGER : Math.abs(candidate.width - WANTED_WIDTH);
    if (!best || gap < best.gap) best = { url, gap };
  }
  return best?.url;
}

/** The entry's own words: RSS `<category>` text or Atom `<category term>`, when the feed is marked for them. */
function wordsOf(entry: XmlElement, feed: ArticleFeed): string[] {
  if (!feed.words) return [];
  const words = children(entry, 'category').map((one) => sanitiseText(one.attrs.term ?? one.text, 60).toLowerCase());
  return [...new Set(words.filter((word) => word.length > 1))].slice(0, 8);
}

function authorOf(entry: XmlElement): string | undefined {
  const atom = childText(child(entry, 'author'), 'name');
  return creatorName(childText(entry, 'dc:creator') ?? atom ?? childText(entry, 'author'));
}

export function toArticle(entry: XmlElement, feed: ArticleFeed, fetchedAt: string): WebItem | null {
  if (entry.name !== 'item' && entry.name !== 'entry') return null;
  const link = articleLink(rawLink(entry), feed);
  if (!link) return null;
  const publishedAt = plausibleIsoDate(
    childText(entry, 'pubDate') ?? childText(entry, 'dc:date') ?? childText(entry, 'published') ?? childText(entry, 'updated'),
    fetchedAt,
  );
  if (!publishedAt) return null;
  const title = sanitiseText(childText(entry, 'title'), 300);
  if (!title) return null;

  const basis = (childText(entry, 'guid') ?? childText(entry, 'id') ?? link).trim();
  const externalId = `${feed.key}-${createHash('sha256').update(basis).digest('hex').slice(0, 32)}`;
  // An open link's row names the story's site, not a person; its feed's summary is only a comments link.
  const creator = feed.open ? openLinkSite(link) : authorOf(entry);
  const description = feed.open
    ? undefined
    : sanitiseText(childText(entry, 'description') ?? childText(entry, 'summary') ?? childText(entry, 'content'), MAX_TEXT_LENGTH) || undefined;
  const thumbnailUrl = articlePicture(entry, feed);
  const tags = wordsOf(entry, feed);

  return {
    id: `${feed.kind}:${externalId}`,
    platform: feed.kind,
    externalId,
    kind: 'text',
    url: link,
    canonicalUrl: link,
    title,
    ...(creator ? { creator } : {}),
    ...(description ? { description } : {}),
    ...(thumbnailUrl ? { thumbnailUrl } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    outlet: feed.outlet,
    publishedAt,
    fetchedAt,
  };
}

/** One feed's articles, in the feed's own order (Hacker News's front page keeps its order this way). */
export function parseArticles(xml: string, feed: ArticleFeed, fetchedAt: string): WebItem[] {
  const seen = new Set<string>();
  const items: WebItem[] = [];
  for (const entry of entriesOf(parseXml(xml)).slice(0, ARTICLES_PER_FEED)) {
    const item = toArticle(entry, feed, fetchedAt);
    if (!item || seen.has(item.id) || seen.has(item.url)) continue;
    seen.add(item.id);
    seen.add(item.url);
    items.push(item);
  }
  return items;
}

export async function fetchArticles(feed: ArticleFeed, deps: { fetch?: FetchLike; now?: () => Date } = {}): Promise<WebItem[]> {
  const xml = await safeFetchText(feed.feedUrl, {
    allowedHosts: [new URL(feed.feedUrl).hostname],
    fetchImpl: deps.fetch,
    accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8',
  });
  return parseArticles(xml, feed, (deps.now?.() ?? new Date()).toISOString());
}
