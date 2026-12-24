/**
 * What a QUEUE window result row says about itself, by KIND (QUEUE overhaul Q2; SPEC-media-redesign.md Phase Q): a book is not a track and not a video. The kind
 * is the one MEDIA's card reads (card-kind.ts); the words and the small facts are only what a result really carries (no made-up metadata):
 *   BOOK     author · N EDITIONS · FREE SCAN (when a free scan exists)
 *   SONG     artist · length      (AUDIOBOOK / PODCAST by where it is from)
 *   VIDEO    channel · length     (LIVE says LIVE)
 *   PICTURE  creator
 *   a reading result: its own kind word (PAPER, NEWS, LONG READ, TECH, else ARTICLE) · author or outlet
 * Pure: `scripts/check-queue-row-facts.cjs` holds it.
 */
import { cardKind } from './card-kind';
import { PLATFORM_LABELS, type WebItem } from './types';

export type QueueRowFacts = {
  /** The kind in a word: BOOK, SONG, AUDIOBOOK, PODCAST, VIDEO, PICTURE, PAPER, NEWS, LONG READ, TECH, ARTICLE. */
  kindWord: string;
  /** Who made it, with the word that fits the kind (BY for a book or an article, none for a channel or an artist: the name says it). */
  who: { name: string; by: boolean } | null;
  /** The small facts after it, in order. */
  facts: string[];
};

const READING_WORDS: Partial<Record<WebItem['platform'], string>> = { paper: 'PAPER', news: 'NEWS', longread: 'LONG READ', tech: 'TECH' };

/** A length in words: 1:02:03 or 4:05. */
export function lengthWords(seconds: number): string {
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

/** A length worth saying: a finite number of at least a second (Infinity, NaN and 0.4 are no length). */
function hasLength(seconds: number | undefined): seconds is number {
  return seconds !== undefined && Number.isFinite(seconds) && seconds >= 1;
}

/** The words under a failed search: a filter is mentioned only when one is on, and a reason that already ends in advice is not doubled. */
export function failedWords(reason: string, filtersOn: number): string {
  if (/\bTRY\b[^.]*\.?$/.test(reason.trim())) return reason.trim();
  return `${reason.trim()} TRY AGAIN${filtersOn > 0 ? ', OR TAKE A FILTER OFF.' : '.'}`;
}

/** The words when a search finds nothing. */
export function emptyWords(filtersOn: number): string {
  return filtersOn > 0 ? 'NOTHING FOUND. TRY OTHER WORDS, OR TAKE A FILTER OFF (THE CHIPS ABOVE).' : 'NOTHING FOUND. TRY OTHER WORDS.';
}

/** The platform's word beside the kind word, or null when it is the same word (PODCAST PODCAST says it once). */
export function platformWord(kindWord: string, label: string): string | null {
  return label.trim().toUpperCase() === kindWord.toUpperCase() ? null : label;
}

export function queueRowFacts(item: WebItem): QueueRowFacts {
  const kind = cardKind(item);
  const long = hasLength(item.durationSeconds) ? lengthWords(item.durationSeconds) : null;
  const creator = item.creator !== undefined && item.creator.trim() !== '' ? item.creator.trim() : null;
  if (kind === 'book') {
    const facts: string[] = [];
    const editions = item.book?.editions;
    if (editions !== undefined && editions > 0) facts.push(editions === 1 ? '1 EDITION' : `${editions} EDITIONS`);
    if (item.book?.scan === true) facts.push('FREE SCAN');
    return { kindWord: 'BOOK', who: creator === null ? null : { name: creator, by: true }, facts };
  }
  if (kind === 'audio') {
    const word = item.platform === 'audiobooks' ? 'AUDIOBOOK' : item.platform === 'podcast' ? 'PODCAST' : 'SONG';
    return { kindWord: word, who: creator === null ? null : { name: creator, by: false }, facts: long === null ? [] : [long] };
  }
  if (kind === 'video') {
    return { kindWord: 'VIDEO', who: creator === null ? null : { name: creator, by: false }, facts: item.live === true ? ['LIVE'] : long === null ? [] : [long] };
  }
  if (kind === 'image') return { kindWord: 'PICTURE', who: creator === null ? null : { name: creator, by: true }, facts: [] };
  return { kindWord: READING_WORDS[item.platform] ?? 'ARTICLE', who: creator === null ? null : { name: creator, by: true }, facts: [] };
}

/** The source in words, for the chip beside the kind. */
export function sourceWord(item: WebItem): string {
  return PLATFORM_LABELS[item.platform];
}
