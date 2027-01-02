'use client';

import { useEffect, useState } from 'react';
import { bookOf, browserPlaces, finishedWhen, placeKey, storedPlace } from '../../lib/books/reading-places';
import { getBooksRepository } from '../../lib/books/repository';
import type { BookPlace } from '../../lib/books/types';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { useAuth } from '../AuthProvider';

/** Every place this person has in any copy of the book: the account's, or a visitor's in this browser. */
async function placesIn(person: string | null, work: string): Promise<BookPlace[]> {
  if (person) return getBooksRepository().placesOfWork(person, work);
  try {
    return browserPlaces(window.localStorage).filter((place) => bookOf(place) === work);
  } catch {
    return [];
  }
}

/**
 * `[ MARK AS READ ]` on a book's page (SPEC-book-editions.md, "marked as read"): for a book read on paper or elsewhere, or not
 * to its last page here. It is the same FINISHED the reader writes at the last page, so the book moves to READ on /read, in
 * every copy of it this person has; `[ NOT READ ]` takes it off again. Only this person sees it.
 */
export default function MarkRead({ work, title }: { work: string; title: string }) {
  const { user, status } = useAuth();
  const person = user !== null && status === 'signed-in' ? user.id : null;
  const waiting = status === 'loading';
  const [finishedAt, setFinishedAt] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState(false);

  useEffect(() => {
    if (waiting) return;
    let live = true;
    placesIn(person, work)
      .then((places) => live && setFinishedAt(places.map((place) => place.finishedAt).filter((when) => when !== null).sort().at(-1) ?? null))
      .catch(() => live && setFinishedAt(null));
    return () => {
      live = false;
    };
  }, [person, work, waiting]);

  async function mark(read: boolean) {
    setBusy(true);
    setFault(false);
    const when = read ? new Date().toISOString() : null;
    try {
      const places = await placesIn(person, work);
      const copies = places.length > 0 ? places.map((place) => place.bookRef) : [work];
      for (const copy of copies) {
        const held = places.find((place) => place.bookRef === copy) ?? null;
        if (person) await (read ? getBooksRepository().finish(person, copy, held ? '' : title) : getBooksRepository().unfinish(person, copy));
        else window.localStorage.setItem(placeKey(copy), storedPlace({ cfi: held?.cfi ?? null, page: held?.page ?? 0, title: held?.title || title, progress: held?.progress ?? 0, finishedAt: when, workRef: held?.workRef ?? undefined }, held));
      }
      setFinishedAt(when);
    } catch {
      setFault(true);
    }
    setBusy(false);
  }

  const read = typeof finishedAt === 'string';
  return (
    <p className="flex flex-wrap items-center gap-2 px-3 py-1 text-label text-ink" data-mark-read={finishedAt === undefined ? 'asking' : read ? 'read' : 'unread'}>
      <button
        type="button"
        disabled={busy || finishedAt === undefined}
        onClick={() => void mark(!read)}
        className={PLATE}
        {...(read
          ? explain('Takes the FINISHED mark off this book.', 'It leaves READ on the READ page. Your place and highlights in it stay.')
          : explain('Marks this book as read, wherever you read it.', 'It is listed under READ on the READ page. Only you see it.'))}
      >
        {read ? '[ NOT READ ]' : '[ MARK AS READ ]'}
      </button>
      <span role="status">{fault ? 'THAT COULD NOT BE SAVED. TRY AGAIN.' : read ? `FINISHED ${finishedWhen(finishedAt)}` : ''}</span>
    </p>
  );
}
