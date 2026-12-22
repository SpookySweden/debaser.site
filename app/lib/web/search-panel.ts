/*
 * MEDIA redesign phase 2 (SEARCH): the pure parts the shared search pieces draw from (app/components/media-search/). Nothing here
 * knows a screen, so the MEDIA page, the QUEUE window, the dock's MEDIA window and later the phone all read a box the same way.
 *
 * The box stays the one truth (web-filters.ts). Every chip and every ADVANCED picker only returns a new box text, built from the
 * same `withFilter` / `withoutAuthor` the keys already use, so typing the syntax and pressing a key can never disagree.
 */

import { looksLikeLink } from './link-shape';
import { PLATFORM_LABELS } from './types';
import { DUR_LABELS, LIC_LABELS, attributeWords, hasAttributes, impossibleWords } from './attribute-filters';
import { SOURCE_OPTIONS, TYPE_OPTIONS, authorWord, authorsOf, formatWebSearch, languageLabel, parseWebSearch, sortOf, withFilter, withoutAuthor, type SortWord } from './web-filters';

/** One active filter as a removable chip: its words, and the box with just this filter taken out. */
export type SearchChip = { id: string; label: string; removed: string };

/** The orders a SORT picker offers, in the words typed after `sort:` (BEST MATCH has no word, it is the default). */
export const SORT_PICKS: readonly { word: SortWord | 'best'; label: string }[] = [
  { word: 'best', label: 'BEST MATCH' },
  { word: 'popular', label: 'POPULAR' },
  { word: 'newest', label: 'NEWEST FIRST' },
  { word: 'oldest', label: 'OLDEST FIRST' },
];

function sourceLabel(box: string): string {
  const { source } = parseWebSearch(box);
  return SOURCE_OPTIONS.find((option) => option.value === source)?.label ?? source.toUpperCase();
}

function typeLabel(box: string): string {
  const { type } = parseWebSearch(box);
  return TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type.toUpperCase();
}

function sortLabel(search: ReturnType<typeof parseWebSearch>): string {
  const choice = sortOf(search);
  if (choice.sort === 'popular') return 'POPULAR';
  if (choice.sort === 'date') return choice.dir === 'asc' ? 'OLDEST FIRST' : 'NEWEST FIRST';
  return 'BEST MATCH';
}

/**
 * Every filter the box sets, one chip each (the words are the box itself, not a chip). One press removes one filter and nothing
 * else: `removed` is the box without it, the words and the other filters untouched.
 */
export function chipsOf(box: string): SearchChip[] {
  const search = parseWebSearch(box);
  const chips: SearchChip[] = [];
  if (search.source !== 'all') chips.push({ id: 'in', label: `FROM ${sourceLabel(box)}`, removed: withFilter(box, 'in', 'all') });
  if (search.type !== 'all') chips.push({ id: 'type', label: `KIND ${typeLabel(box)}`, removed: withFilter(box, 'type', 'all') });
  for (const name of authorsOf(search)) chips.push({ id: `from:${name}`, label: `BY ${name.toUpperCase()}`, removed: withoutAuthor(box, name) });
  if (search.lang !== undefined) chips.push({ id: 'lang', label: `IN ${languageLabel(search.lang)}`, removed: withFilter(box, 'lang', 'all') });
  if (search.dur) chips.push({ id: 'dur', label: `LENGTH ${DUR_LABELS[search.dur]}`, removed: withFilter(box, 'dur', 'any') });
  if (search.since) chips.push({ id: 'since', label: `SINCE ${search.since}`, removed: withFilter(box, 'since', 'any') });
  if (search.until) chips.push({ id: 'until', label: `UNTIL ${search.until}`, removed: withFilter(box, 'until', 'any') });
  if (search.lic) chips.push({ id: 'lic', label: `LICENCE ${LIC_LABELS[search.lic]}`, removed: withFilter(box, 'lic', 'any') });
  if (search.sort !== undefined) chips.push({ id: 'sort', label: `ORDER ${sortLabel(search)}`, removed: withFilter(box, 'sort', 'best') });
  if (search.vibe) chips.push({ id: 'vibe', label: 'MOOD SEARCH', removed: withFilter(box, 'vibe', 'off') });
  if (search.live) chips.push({ id: 'live', label: 'ON NOW', removed: withFilter(box, 'is', 'all') });
  return chips;
}

/** CLEAR ALL: every filter out of the box, the words kept (the same as RESET FILTERS). */
export function clearedChips(box: string): string {
  return formatWebSearch({ text: parseWebSearch(box).text, source: 'all', type: 'all' });
}

/** The box with one more `from:` creator (words and other filters kept); the same creator twice is one, and at most the usual few. */
export function withAddedAuthor(box: string, name: string): string {
  const plain = name.replace(/"/g, '').trim();
  if (!/[\p{L}\p{N}]/u.test(plain)) return box;
  return formatWebSearch(parseWebSearch(`${box} from:${authorWord(plain)}`));
}

/** What a pasted address is, in a plain word: the platform it names, or only that it is a link (the server decides the rest). */
export function linkNamed(text: string): string | null {
  if (!looksLikeLink(text)) return null;
  let host: string;
  try {
    host = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`).hostname.toLowerCase().replace(/^(www|m)\./, '');
  } catch {
    return null;
  }
  if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) return PLATFORM_LABELS.youtube;
  if (host.endsWith('vimeo.com')) return 'VIMEO';
  if (host === 'archive.org' || host.endsWith('.archive.org')) return PLATFORM_LABELS.internet_archive;
  if (host.endsWith('wikimedia.org')) return PLATFORM_LABELS.wikimedia_commons;
  return host.toUpperCase();
}

/**
 * The line under the box saying how the query is read ("WORDS "cats" · YOUTUBE ONLY · VIDEO ONLY · NEWEST FIRST"), built from
 * `parseWebSearch`. A pasted link says what it was recognised as instead. Null when the box is empty.
 */
export function readAsLine(box: string): string | null {
  const search = parseWebSearch(box);
  if (search.text !== '' && search.source === 'all' && search.type === 'all' && !hasAnyFilter(search)) {
    const named = linkNamed(search.text);
    if (named !== null) return `A LINK TO ${named}: MEDIA WILL FETCH THAT ONE ITEM.`;
  }
  const parts: string[] = [];
  if (search.text !== '') parts.push(`WORDS "${search.text.toUpperCase()}"`);
  parts.push(search.source === 'all' ? 'ALL SOURCES' : `${sourceLabel(box)} ONLY`);
  parts.push(search.type === 'all' ? 'ALL KINDS' : `${typeLabel(box)} ONLY`);
  const authors = authorsOf(search);
  if (authors.length > 0) parts.push(`BY ${authors.join(' OR ').toUpperCase()}`);
  if (search.lang !== undefined) parts.push(`IN ${languageLabel(search.lang)}`);
  if (search.vibe) parts.push('MOODS AND TAGS, NOT EXACT WORDS');
  if (search.live) parts.push('ON NOW ONLY');
  parts.push(...attributeWords(search));
  const impossible = impossibleWords(search);
  if (impossible !== null) parts.push(impossible.replace(/\.$/, ''));
  parts.push(sortLabel(search));
  if (search.text === '' && parts.length === 3) return null;
  return parts.join(' · ');
}

function hasAnyFilter(search: ReturnType<typeof parseWebSearch>): boolean {
  return authorsOf(search).length > 0 || search.vibe === true || search.sort !== undefined || search.lang !== undefined || search.live === true || hasAttributes(search);
}

/* ------------------------------------------------------------------------------------------ recent searches */

/** How many recent searches are kept. */
export const RECENT_MAX = 8;

/** A search just made, put first; the same box (any case) is one entry; the words alone, never empty; at most RECENT_MAX. */
export function withRecent(list: readonly string[], box: string, max: number = RECENT_MAX): string[] {
  const text = box.replace(/\s+/g, ' ').trim();
  if (text === '' || text.length > 200) return [...list];
  const key = text.toLowerCase();
  return [text, ...list.filter((entry) => entry.toLowerCase() !== key)].slice(0, max);
}

/** One recent search taken out of the list. */
export function withoutRecent(list: readonly string[], box: string): string[] {
  return list.filter((entry) => entry !== box);
}
