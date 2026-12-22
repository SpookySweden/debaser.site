import { isReadable, readHref } from '../books/types';
import type { ForumThread } from './types';

/**
 * What a thread is about, said from what the thread itself stores, for the card in the open post
 * (`app/components/ThreadThing.tsx`) and the small word on its closed row. Nothing is asked of anywhere here: a thread
 * whose anchor names no thing the card draws, or names one badly, is about nothing, and the post stays as it was.
 *
 * Pure, so `Temp/check-thread-thing.cjs` holds it against every shape of address and the near misses.
 */
export type ThreadThing = { kind: 'book'; ref: string; title: string; href: string; readable: boolean };

/** The kind in one word: the closed row's chip and the card's first line. */
export const THING_WORDS: Record<ThreadThing['kind'], string> = { book: 'BOOK' };

/** A book the reader doesn't open but which has a page on MEDIA: an audiobook, or one edition of a book. */
const PAGE_ONLY_BOOK = /^(audiobooks:[1-9][0-9]{0,8}|edition:OL[1-9][0-9]{0,11}M)$/;

/**
 * A reader's thread for a book, `book:<person>:<bookRef>` (`bookThreadAnchor`). Null for a reader's own file
 * (`own:<fingerprint>`): it has no address anybody else can open, so nothing of it is shown.
 */
function bookOf(anchorId: string, label: string): ThreadThing | null {
  const found = /^book:([^:]+):(.+)$/.exec(anchorId);
  if (found === null) return null;
  const ref = found[2];
  const readable = isReadable(ref);
  if (!readable && !PAGE_ONLY_BOOK.test(ref)) return null;
  return { kind: 'book', ref, title: label.trim() || 'A BOOK', href: readable ? readHref(ref) : `/media/book/${ref}`, readable };
}

/** Whether the catalogue can be asked about a book: a copy on IPFS and a shadow copy are in none. */
export function bookIsListed(ref: string): boolean {
  return !/^(ipfs|shadow):/.test(ref);
}

export function threadThing(thread: Pick<ForumThread, 'anchor'>): ThreadThing | null {
  const { kind, id, label } = thread.anchor;
  if (kind === 'board') return bookOf(id, label);
  return null;
}
