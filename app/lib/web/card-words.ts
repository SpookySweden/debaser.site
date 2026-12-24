import { isReadingKind } from './brief/feeds';
import { cardKind, type CardKind } from './card-kind';
import { ageFor } from './media-age';
import { PLATFORM_LABELS, type WebItem } from './types';

/**
 * The words line of a media card, one rule for MEDIA's page card (media-card/card-sections.tsx `CardWords`, which draws the creator as a key and adds
 * its own marks) and the dock MEDIA WINDOW's card (MediaGridCard.tsx), so a book, a video or a song reads the same in both:
 * `[KIND ·] creator · source · age`, the kind said only where the picture does not (a book, a paper, any other document), the age as "2 yr",
 * LIVE in its place for a live thing. Only what the item carries: no creator, no date, nothing is made up. Pure:
 * `scripts/check-card-words.cjs` holds it.
 */

/** The kind in a word, where the picture does not say it: BOOK; a reading result its platform's name (PAPER, NEWS, LONG READ, TECH); else ARTICLE. */
export function kindWordFor(kind: CardKind, item: WebItem): string | null {
  if (kind === 'book') return 'BOOK';
  if (kind === 'article') return isReadingKind(item.platform) ? (PLATFORM_LABELS[item.platform] ?? 'ARTICLE') : 'ARTICLE';
  return null;
}

export const cardKindWord = (item: WebItem): string | null => kindWordFor(cardKind(item), item);

const same = (a: string, b: string) => a.toUpperCase() === b.toUpperCase();

/**
 * The names a words line says, decided once for both cards: the creator (trimmed, none when blank) and where it is from (a reading result's
 * outlet, else the platform), which is left out when it is only the kind word again (PAPER · PAPER) or the creator again (YOUTUBE · YOUTUBE).
 */
export function cardNames(item: WebItem): { kindWord: string | null; creator: string | null; from: string | null } {
  const kindWord = cardKindWord(item);
  const creator = item.creator?.trim() ?? '';
  const label = PLATFORM_LABELS[item.platform] ?? '';
  const from = (isReadingKind(item.platform) ? (item.outlet ?? label) : label).trim();
  return {
    kindWord,
    creator: creator === '' ? null : creator,
    from: from === '' || (kindWord !== null && same(from, kindWord)) || (creator !== '' && same(from, creator)) ? null : from,
  };
}

/** One piece of the line; `whole` pieces keep their full width when the card is narrow (the long ones give way with an ellipsis instead). */
export type WordsPiece = { text: string; whole: boolean };

/** The pieces of the words line, in order: kind word (whole), creator, source, then the age or LIVE (whole). */
export function cardWordsParts(item: WebItem, now: number = Date.now()): WordsPiece[] {
  const { kindWord, creator, from } = cardNames(item);
  const parts: WordsPiece[] = [];
  if (kindWord !== null) parts.push({ text: kindWord, whole: true });
  if (creator !== null) parts.push({ text: creator, whole: false });
  if (from !== null) parts.push({ text: from, whole: false });
  if (item.live) parts.push({ text: '● LIVE', whole: true });
  else {
    const age = ageFor(item.platform, item.publishedAt, now);
    if (age !== null) parts.push({ text: age, whole: true });
  }
  return parts;
}

/** The pieces' words alone. */
export const cardWordsLine = (item: WebItem, now: number = Date.now()): string[] => cardWordsParts(item, now).map((part) => part.text);
