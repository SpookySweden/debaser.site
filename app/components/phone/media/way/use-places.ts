'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { getBooksRepository } from '../../../../lib/books/repository';
import { browserPlaces, shelves } from '../../../../lib/books/reading-places';
import type { BookPlace } from '../../../../lib/books/types';
import { useAuth } from '../../../AuthProvider';
import { keptNow, keptOnServer, subscribeKept } from './kept';
import { ofPlace } from './readings';

/** What one is in the middle of reading, last read first: the account's places, or this browser's for who is not signed in. */
export function useBegunReading() {
  const { user } = useAuth();
  const id = user?.id ?? null;
  const { opened } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [places, setPlaces] = useState<BookPlace[]>([]);
  useEffect(() => {
    let live = true;
    void Promise.resolve()
      .then(() => (id === null ? browserPlaces(window.localStorage) : getBooksRepository().places(id)))
      .then((found) => live && setPlaces(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [id]);
  return useMemo(() => {
    const begun = shelves(places).reading.map((place) => ({ ...ofPlace(place, opened.map((each) => each.thing)), when: Date.parse(place.updatedAt) || 0 }));
    // (A browser keeps no place in a scanned paper: it stands here because it was opened.)
    const papers = opened.filter((each) => each.thing.kind === 'paper' && !places.some((place) => place.bookRef === each.thing.id)).map((each) => ({ ...each.thing, when: each.when, done: null }));
    return [...begun, ...papers].sort((a, b) => b.when - a.when);
  }, [places, opened]);
}
