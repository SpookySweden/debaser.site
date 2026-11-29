'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { KEY_FOCUS } from '../lib/ui/controls';
import { BLANK_KEYS, type BlankKey } from '../lib/watch/blank-screen';
import { explain } from '../lib/ui/explain';

/** Each key's lit dye (tokens.css: `--color-blank-*`), as the `--blank-lit` the `.blank-key` rules read. */
const LIT: Record<BlankKey, string> = {
  video: '[--blank-lit:var(--color-blank-video)]',
  music: '[--blank-lit:var(--color-blank-music)]',
  books: '[--blank-lit:var(--color-blank-books)]',
};

/** If the press animation never reports its end (animations off some other way), the window opens anyway. */
const PRESS_FALLBACK_MS = 1000;

/** EXPLAIN's words for each key. */
const WORDS: Record<BlankKey, string> = {
  video: 'Opens the queue window with a search for videos already filled in.',
  music: 'Opens the queue window with a search for music already filled in.',
  books: 'Opens the queue window with a search for books already filled in.',
};

const TIPS: Record<BlankKey, string> = {
  video: 'Find a video to queue',
  music: 'Find music to queue',
  books: 'Find a book to queue',
};

/**
 * A room's screen with nothing playing (SPEC-cytube.md): black, with three keys in the middle - VIDEO, MUSIC,
 * BOOKS - each opening the queue window with its search filled in. Yellow at rest; under the pointer or keyboard
 * focus BOOKS lights green, VIDEO red, MUSIC pink. Pressed, the key flashes and squishes, then the window opens;
 * with reduced motion only the colour changes and it opens at once. They stack on a narrow screen.
 *
 * Whether they add straight to the queue or to your own list is the queue window's crown rule, unchanged.
 *
 * The canvas (SPEC-stream-art.md): the room's canvas key sits in the screen's corner (WatchRoom's stage) and stays
 * while the screen is black; while the canvas is shown (`hidden`) these keys are gone, keeping their place, and come
 * back when the viewer switches back to the screen.
 *
 * UP NEXT (SPEC-up-next.md): once the queue has ended its cards (`above`) sit over the keys, which stay, smaller, at the
 * bottom of the screen. The cards have the room above to themselves, so their arriving or closing never moves a key.
 */
export default function BlankScreen({ fit, onPick, hidden = false, above }: { fit: string; onPick: (key: BlankKey) => void; hidden?: boolean; above?: ReactNode }) {
  const [pressed, setPressed] = useState<BlankKey | null>(null);

  function press(key: BlankKey) {
    if (pressed !== null) return;
    const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      onPick(key);
      return;
    }
    setPressed(key);
  }

  useEffect(() => {
    if (pressed === null) return;
    const key = pressed;
    const timer = window.setTimeout(() => {
      setPressed(null);
      onPick(key);
    }, PRESS_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [pressed, onPick]);

  const keys = BLANK_KEYS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => press(key)}
          // The window opens once the flash has played (the press animation's own end).
          onAnimationEnd={() => {
            if (pressed !== key) return;
            setPressed(null);
            onPick(key);
          }}
          data-pressed={pressed === key}
          aria-haspopup="dialog"
          title={TIPS[key]}
          {...explain(WORDS[key], 'Nothing is playing in this room: pick something to put on its screen. You can change the search before adding anything.')}
          className={`blank-key ${LIT[key]} cursor-pointer ${above ? 'px-2 py-1 text-key' : 'px-3 py-2 text-display'} font-bold ${KEY_FOCUS} data-[pressed=true]:animate-blank-press max-sm:min-h-tap`}
          data-blank-key={key}
        >
          [ {label} ]
        </button>
  ));
  const state = { 'aria-hidden': hidden, 'data-watch-blank': hidden ? 'hidden' : 'shown' };

  if (!above) {
    return (
      <div className={`relative flex flex-col items-center justify-center gap-3 bg-hardware p-4 sm:flex-row sm:gap-6 ${fit} ${hidden ? 'invisible' : ''}`} {...state}>
        {keys}
      </div>
    );
  }
  // A small picture scrolls the cards rather than cutting them: `m-auto` centres without losing the top.
  return (
    <div className={`relative flex flex-col gap-3 overflow-hidden bg-hardware p-3 ${fit} ${hidden ? 'invisible' : ''}`} {...state}>
      <div className="flex min-h-0 flex-1 overflow-y-auto" data-up-next-place>
        <div className="m-auto w-full">{above}</div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">{keys}</div>
    </div>
  );
}
