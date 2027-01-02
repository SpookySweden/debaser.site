'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Playable } from '../../../../lib/watch/playable';
import { momentWords } from '../../../../lib/watch/remarks';
import { MESSAGE_MAX_LENGTH } from '../../../../lib/watch/rules';

/**
 * Where one writes: at the foot, over the keyboard. SEND says it to who is here. Beside it, as soon as there is a word, stands the
 * moment of what is on at which one began: touched, the same words are left there as a comment, for whoever watches that moment later.
 * Nothing stands there while nothing is written.
 */
export default function Writer({
  words,
  onWords,
  clock,
  busy,
  fault,
  onSend,
  onDone,
}: {
  words: string;
  onWords: (words: string) => void;
  /** What is on, if it says where it is; null and there is only SEND. */
  clock: RefObject<Playable | null> | null;
  busy: boolean;
  fault: string | null;
  /** `at`: as a comment at that second. */
  onSend: (at: number | null) => void;
  onDone: () => void;
}) {
  const now = () => {
    const at = clock?.current?.currentTime;
    return at === undefined || !Number.isFinite(at) ? null : Math.floor(at);
  };
  const [began, setBegan] = useState<number | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus({ preventScroll: true });
  }, []);
  const written = words.trim() !== '';
  return (
    <form
      className="rt-writer"
      onSubmit={(event) => {
        event.preventDefault();
        if (written && !busy) onSend(null);
      }}
      data-rt-writer
    >
      {fault === null ? null : <p role="alert">{fault}</p>}
      <div>
        <input
          ref={field}
          id="watch-chat"
          value={words}
          maxLength={MESSAGE_MAX_LENGTH}
          autoComplete="off"
          onChange={(event) => {
            const next = event.target.value;
            if (next.trim() === '') setBegan(null);
            else if (began === null) setBegan(now());
            onWords(next);
          }}
          placeholder="Say something"
          aria-label="Say something"
          enterKeyHint="send"
          data-rt-field
        />
        <div className="rt-keys">
          <button type="button" className="rt-word" onClick={onDone} data-rt-back data-explain="Puts the keyboard away. What you wrote stays.">
            BACK
          </button>
          {written && began !== null ? (
            <button type="button" className="rt-pin" disabled={busy} onClick={() => onSend(began)} data-rt-pin data-explain="Leaves these words at this moment of what is on, for whoever watches it later.">
              COMMENT AT {momentWords(began)}
            </button>
          ) : null}
          {written ? (
            <button type="submit" className="rt-send" disabled={busy} data-rt-send data-watch-send data-explain="Says it to everybody in the room.">
              SEND
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
