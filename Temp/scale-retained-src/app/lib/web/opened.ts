import { noteHistory } from '../recommender/history';
import type { WebStreamItem } from './dedupe';
import { noteOpenedRow } from './passed-over';
import { recordOpened } from './save-opened';
import { noteOpened } from './taste-store';

/**
 * What a MEDIA row teaches when it is played or opened: the reader's taste, their history (played for a video or a sound,
 * opened for the rest), the saved copy of a search result (`found`), and that it was not passed over. WebStream.tsx WebRow
 * `opened`, word for word (PhoneMediaCard.tsx keeps the same lines); lifted here for the MEDIA window's cards (R1205-10), so
 * a card there teaches exactly what the page's row does.
 */
export function noteRowOpened(item: WebStreamItem, found: boolean): void {
  const floats = item.kind === 'video' || item.kind === 'audio';
  noteOpened(item, item.pickWords ?? []);
  noteHistory({ kind: 'media', ref: item.id, title: item.title, maker: item.creator ?? '', words: [...(item.tags ?? []), ...(item.pickWords ?? [])], action: floats ? 'played' : 'opened' });
  if (found) void recordOpened(item);
  noteOpenedRow(item.id);
}
