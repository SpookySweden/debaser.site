import { createStore, update, type UseStore } from 'idb-keyval';
import type { FloatingEntry } from '../ui/floating-player';
import { EMPTY_BOOK, giveBack, gotTo, putOn, readBook, takeOff, type Book, type Note, type Taken } from './book';

/**
 * Where what one watched and wrote is kept: in this browser, per account, and sent nowhere.
 *
 * A store of its own and not KEPT (`app/lib/kept/kept.ts`): KEPT forgets an account's copies when it signs out, which is right
 * for a copy of something the site has and wrong for what somebody wrote, which is nowhere else.
 *
 * Every change is made on what the browser holds at that moment, so two tabs never write over each other.
 */
export type Notebook = {
  /** Whose it is; null until the page knows who is here. */
  account: string | null;
  book: Book;
  /** False once the browser refused: what is written then goes with the page, and the view says so. */
  keeps: boolean;
};

let state: Notebook = { account: null, book: EMPTY_BOOK, keeps: true };
const listeners = new Set<() => void>();

export const notebook = () => state;
export function subscribeToNotebook(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function set(next: Notebook): void {
  state = next;
  for (const listener of listeners) listener();
}

let database: UseStore | null = null;

/** One after the other, so that what was asked first is done first. */
let line: Promise<void> = Promise.resolve();

function change(make: (book: Book) => Book): void {
  const { account } = state;
  if (account === null) return;
  line = line.then(async () => {
    let book = EMPTY_BOOK;
    let keeps = true;
    try {
      database ??= createStore('debaser-video-notes', 'books');
      await update(account, (held) => (book = make(readBook(held))), database);
    } catch {
      book = make(state.account === account ? state.book : EMPTY_BOOK);
      keeps = false;
    }
    if (state.account === account) set({ account, book, keeps });
  });
}

/** Opens somebody's notebook: on arriving, and when another account signs in. */
export function openNotebook(account: string | null): void {
  if (state.account === account) return;
  set({ account, book: EMPTY_BOOK, keeps: true });
  change((book) => book);
}

/** Reads it again, for what another tab wrote meanwhile. */
export const readAgain = () => change((book) => book);

export function keepPutOn(entry: FloatingEntry): void {
  const now = Date.now();
  change((book) => putOn(book, entry, now));
}

export function keepPlace(key: string, seconds: number, duration: number | null): void {
  change((book) => gotTo(book, key, seconds, duration));
}

/** A new note, or the same one written anew. */
export function keepNote(note: Note): void {
  change((book) => ({ ...book, notes: [...book.notes.filter((each) => each.id !== note.id), note] }));
}

export function takeNote(id: string): void {
  change((book) => ({ ...book, notes: book.notes.filter((each) => each.id !== id) }));
}

export function takeWatched(key: string): void {
  change((book) => takeOff(book, key));
}

export function undoTake(taken: Taken): void {
  change((book) => giveBack(book, taken));
}
