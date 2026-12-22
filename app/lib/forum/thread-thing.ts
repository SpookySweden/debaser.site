import { WORK_REF } from '../books/copies';
import { QUOTE_MAX, isCfi, isReadable, readHref } from '../books/types';
import { hrefOf } from '../letters/things';
import { recommendationHref } from '../recommendations/address';
import { webAnchorItemId } from '../web/bridges';
import type { ForumThread } from './types';

/**
 * What a thread is about, said from what the thread itself stores, for the card in the open post
 * (`app/components/ThreadThing.tsx`) and the small word on its closed row. Nothing is asked of anywhere here: a thread
 * whose anchor names no thing the card draws, or names one badly, is about nothing, and the post stays as it was.
 *
 * Pure, so `Temp/check-thread-thing.cjs` holds it against every shape of address and the near misses.
 */
export type ThreadThing =
  | { kind: 'book'; ref: string; title: string; href: string; readable: boolean }
  | { kind: 'recommendation'; id: string; href: string }
  | { kind: 'doc'; id: string }
  | { kind: 'media'; id: string; title: string; href: string };

/** The kind in one word: the closed row's chip and the card's first line. */
export const THING_WORDS: Record<ThreadThing['kind'], string> = { book: 'BOOK', recommendation: 'RECOMMENDED', doc: 'DOC', media: 'MEDIA' };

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

/** A public recommendation's thread, `recommendation:<id>` (`recommendationAnchor`). */
function recommendationOf(anchorId: string): ThreadThing | null {
  const id = /^recommendation:([A-Za-z0-9-]{1,64})$/.exec(anchorId)?.[1];
  return id === undefined ? null : { kind: 'recommendation', id, href: recommendationHref(id) };
}

/** Whether the catalogue can be asked about a book: a copy on IPFS and a shadow copy are in none. */
export function bookIsListed(ref: string): boolean {
  return !/^(ipfs|shadow):/.test(ref);
}

export function threadThing(thread: Pick<ForumThread, 'anchor'>): ThreadThing | null {
  const { kind, id, label } = thread.anchor;
  if (kind === 'board') return bookOf(id, label) ?? recommendationOf(id);
  // A lore page is a document too; which of the two it is, only the document says.
  if (kind === 'doc' && id !== '') return { kind: 'doc', id };
  if (kind === 'web') {
    const item = webAnchorItemId(thread.anchor);
    // Its page on MEDIA, as a letter's card finds it: a book's own page, or MEDIA searched for its title.
    return item === null ? null : { kind: 'media', id: item, title: label, href: hrefOf({ kind: 'web', ref: item, title: label }) };
  }
  return null;
}

/** A highlight's post, read back: the quote, the reader's own words under it, and the spot in the book (null: a copy only they hold). */
export type HighlightReply = { quote: string; comment: string; href: string | null };

const READ_IT_THERE = /\n\nREAD IT THERE: (\S+)$/;

/**
 * Where a highlight's own address goes, or undefined for an address that is not one `highlightPost` writes. Matched whole and
 * built again from its checked parts: only the site's reader and a book's page, never another site, never anything after.
 */
function spotOf(address: string): string | null | undefined {
  // A reader's own file with no book matched to it: `/read` is each reader's own shelf, so there is no "there" to open.
  if (address === '/read') return null;
  const page = /^\/media\/book\/([^/?#]+)$/.exec(address);
  if (page !== null) return WORK_REF.test(page[1]) ? address : undefined;
  const read = /^\/read\/([^/?#]+)(?:\?at=([^&#]+))?$/.exec(address);
  if (read === null || !isReadable(read[1])) return undefined;
  if (read[2] === undefined) return readHref(read[1]);
  try {
    const cfi = decodeURIComponent(read[2]);
    return isCfi(cfi) ? readHref(read[1], { cfi }) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * A reply `highlightPost` made (`app/lib/books/types.ts`), or null: anything that only looks a little like one stays words.
 *
 * The quote ends at a quotation mark followed by a blank line, and both the quote and the comment may hold marks of their
 * own. The first such place that leaves the marks inside the quote in pairs is taken, else the first.
 */
export function highlightIn(body: string): HighlightReply | null {
  const last = READ_IT_THERE.exec(body);
  if (last === null || !body.startsWith('"')) return null;
  const href = spotOf(last[1]);
  if (href === undefined) return null;
  const said = body.slice(0, last.index);
  const ends: number[] = [];
  for (let at = said.indexOf('"', 1); at > 0; at = said.indexOf('"', at + 1)) {
    if (at - 1 > QUOTE_MAX) break;
    if (at === said.length - 1 || said.startsWith('\n\n', at + 1)) ends.push(at);
  }
  const paired = ends.find((at) => (said.slice(1, at).match(/"/g) ?? []).length % 2 === 0);
  const end = paired ?? ends[0];
  if (end === undefined) return null;
  const quote = said.slice(1, end);
  return quote.trim() === '' ? null : { quote, comment: said.slice(end + 1).trim(), href };
}
