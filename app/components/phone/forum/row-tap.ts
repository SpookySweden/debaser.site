'use client';

import { useCallback } from 'react';

const THREAD_PREFIX = 'thread-';

/**
 * A tap on a post's title row (`<summary>` inside the desktop's `<article id="thread-<id>">`), taken before the row folds
 * open in place: the phone opens the post at its own address instead (`then(threadId)`), or, on the post's own screen,
 * keeps it open (`then` null). A tap on a link, key or field inside the row is left to it (`PhoneLinks` takes a link).
 */
export function useRowTap(then: ((threadId: string) => void) | null) {
  return useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest('summary');
      if (row === null || !event.currentTarget.contains(row)) return;
      if (event.target.closest('a, button, input, select, textarea, label') !== null) return;
      const article = row.closest(`article[id^="${THREAD_PREFIX}"]`);
      // Only the card's own title row (article > details > summary): a fold inside the post (the reply box's
      // [ + ATTACH ]) opens as it does on the desktop.
      if (article === null || row.parentElement?.parentElement !== article) return;
      event.preventDefault();
      then?.(article.id.slice(THREAD_PREFIX.length));
    },
    [then],
  );
}
