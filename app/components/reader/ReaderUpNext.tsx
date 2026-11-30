'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '../AuthProvider';
import UpNextCards, { type UpNextWords } from '../UpNextCards';
import { useUpNextBooks, type FinishedBook } from '../../lib/watch/use-up-next-books';
import type { Candidate } from '../../lib/watch/up-next-pick';

/**
 * UP NEXT in the reader (SPEC-up-next.md step 5): a book has just been finished, so up to three free books stand under
 * the page. A key opens that book in the reader (nothing is downloaded by the cards); with AUTOPLAY on, the first card
 * counts down ten seconds and opens its book (up-next-auto.ts), and any press or key stops it. Closed with its own key.
 */

const WORDS: UpNextWords = {
  key: ['Opens this book in the reader.', 'Your place in this one stays kept.'],
  close: ['Closes the UP NEXT books under the page.', 'They come back the next time you finish a book.'],
  label: 'OPEN',
};

export default function ReaderUpNext({ finished }: { finished: FinishedBook | null }) {
  const { user } = useAuth();
  const router = useRouter();
  const state = useUpNextBooks(finished, user?.id ?? null);
  if (finished === null || state === null || (!state.looking && state.cards.length === 0)) return null;

  async function press(card: Candidate): Promise<string | null> {
    if (card.add.kind !== 'web') throw new Error('IT COULD NOT BE OPENED.');
    router.push(`/read/${card.add.item.id}`);
    return 'OPENING';
  }

  return (
    <div className="shrink-0 border-t border-ink bg-hardware p-2" data-reader-up-next>
      <div className="mx-auto max-h-[45dvh] w-[min(40rem,100%)] overflow-y-auto">
        {/* Finished while this page was here to see it: AUTOPLAY may run, as it is the reader's own device. */}
        <UpNextCards state={state} keyKind="play" onPress={press} words={WORDS} auto={{ leads: true, ranOutAt: finished.at }} />
      </div>
    </div>
  );
}
