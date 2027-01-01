'use client';

import { useEffect, useRef, useState } from 'react';

/** What is typed, and, a moment after the last letter, the words to look for (none until there are two letters). */
export function useTyped(had = '') {
  const [typed, setTyped] = useState(had);
  const [words, setWords] = useState(had.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setWords(typed.trim().length < 2 ? '' : typed.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [typed]);
  return { typed, setTyped, words, coming: words !== typed.trim() && typed.trim().length > 1 };
}

/** FIND's line: one large field, the same behind every door. */
export default function FindLine({ asked, typed, onTyped }: { /** What can be looked for here. */ asked: string; typed: string; onTyped: (typed: string) => void }) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  return (
    <div className="way-find-line">
      <input ref={field} value={typed} onChange={(event) => onTyped(event.target.value)} placeholder={asked} aria-label={asked} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onKeyDown={(event) => (event.key === 'Enter' ? field.current?.blur() : undefined)} />
      {typed !== '' ? (
        <button
          type="button"
          onClick={() => {
            onTyped('');
            field.current?.focus();
          }}
          data-explain="Takes away what you typed, to look for something else."
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}
