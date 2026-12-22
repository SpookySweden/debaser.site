import type { WebItem } from './types';

/**
 * What a result IS, from what it really is (its platform and kind, nothing guessed): the one rule MEDIA's card (media-card/card-parts.tsx) and the
 * QUEUE window's result rows (queue-row-facts.ts) both read, moved here from MediaKindMark.tsx and card-parts.tsx so neither forks it.
 */
const BOOK_PLATFORMS: readonly WebItem['platform'][] = ['books', 'ipfs', 'standard_ebooks', 'anna'];

/** Whether a result is a book, from its platform and kind: nothing guessed. The card's shape asks the same (`cardKind`). */
export function isBookItem(item: Partial<Pick<WebItem, 'kind' | 'platform' | 'book'>>): boolean {
  return item.book !== undefined || (item.platform !== undefined && BOOK_PLATFORMS.includes(item.platform)) || (item.platform === 'internet_archive' && item.kind === 'text');
}

/** What a card is, for its shape: a publication, a recording, a preview, a document or a picture (MEDIA redesign phase 1). */
export type CardKind = 'book' | 'audio' | 'video' | 'article' | 'image';

/** The card's kind from what the item really is: its platform and kind, nothing guessed. */
export function cardKind(item: WebItem): CardKind {
  if (isBookItem(item)) return 'book';
  if (item.kind === 'audio') return 'audio';
  if (item.kind === 'image') return 'image';
  if (item.kind === 'video' || item.media !== undefined) return 'video';
  return 'article';
}
