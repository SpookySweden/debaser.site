import { isReadingKind } from './brief/feeds';
import { cardKind, type CardKind } from './card-kind';
import { ageWords } from './media-age';
import { PLATFORM_LABELS, type WebItem } from './types';

/**
 * The words line of a media card, one rule for MEDIA's page card (media-card/card-sections.tsx `CardWords`, kind-bodies.tsx) and the dock
 * MEDIA WINDOW's card (MediaGridCard.tsx), so a book, a video or a song reads the same in both (MEDIA redesign phase 6):
 * `[KIND ·] creator · source · age`, the kind said only where the picture does not (a book, a paper, any other document), the age as "2 yr",
 * LIVE in its place for a live thing. Only what the item carries: no creator, no date, nothing is made up. Pure:
 * `scripts/check-card-words.cjs` holds it.
 */

/** The kind in a word, where the picture does not say it: BOOK; a reading result its platform's name (PAPER, NEWS, LONG READ, TECH); else ARTICLE. */
export function kindWordFor(kind: CardKind, item: WebItem): string | null {
  if (kind === 'book') return 'BOOK';
  if (kind === 'article') return isReadingKind(item.platform) ? PLATFORM_LABELS[item.platform] : 'ARTICLE';
  return null;
}

export const cardKindWord = (item: WebItem): string | null => kindWordFor(cardKind(item), item);

/** The pieces of the words line, in order. */
export function cardWordsLine(item: WebItem, now: number = Date.now()): string[] {
  const kindWord = cardKindWord(item);
  const parts: string[] = [];
  if (kindWord !== null) parts.push(kindWord);
  const creator = item.creator?.trim() ?? '';
  if (creator !== '') parts.push(creator);
  const from = (isReadingKind(item.platform) ? (item.outlet ?? PLATFORM_LABELS[item.platform]) : PLATFORM_LABELS[item.platform]).trim();
  if (from !== '' && from.toUpperCase() !== (kindWord ?? '').toUpperCase()) parts.push(from);
  if (item.live) parts.push('● LIVE');
  else {
    const age = ageWords(item.publishedAt, now);
    if (age !== null) parts.push(age);
  }
  return parts;
}
