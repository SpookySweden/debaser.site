'use client';

import { useEffect, useRef, useState } from 'react';
import { TEXT_BOX_TITLE_MAX, TEXT_BOX_WORDS_MAX, plainWords, type TextBoxWords } from '../../../lib/profile/layout';
import { MAX_BIO_LENGTH } from '../../../lib/profile/types';

/** Lines written where they stand, as large as they are read. Leaving them keeps them; Escape puts back what was there. */
function Lines({ value, label, empty, most, rows, onKeep, first = false }: { value: string; label: string; empty: string; most: number; rows: number; onKeep: (words: string) => void; /** The cursor is put here. */ first?: boolean }) {
  const [words, setWords] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setWords(value);
  }
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const on = field.current;
    if (on === null) return;
    on.style.height = '0';
    on.style.height = `${on.scrollHeight}px`;
  }, [words]);
  // (With a mouse only: on a phone the keyboard would jump up over a page somebody merely wants to move a block on.)
  useEffect(() => {
    if (first && window.matchMedia('(pointer: fine)').matches) field.current?.focus({ preventScroll: true });
  }, [first]);
  // What was being written when the block was left by another way (DONE, another block) is kept too.
  const last = useRef({ words, value, onKeep });
  useEffect(() => {
    last.current = { words, value, onKeep };
  });
  useEffect(
    () => () => {
      const at = last.current;
      if (at.words !== at.value) at.onKeep(at.words);
    },
    [],
  );
  return (
    <textarea
      ref={field}
      className="door-block-write"
      aria-label={label}
      placeholder={empty}
      rows={rows}
      maxLength={most}
      value={words}
      onChange={(event) => setWords(plainWords(rows === 1 ? event.target.value.replace(/\n/g, ' ') : event.target.value))}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setWords(value);
        } else if (event.key === 'Enter' && rows === 1) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
      onBlur={() => (words === value ? undefined : onKeep(words))}
      data-block-write={label}
    />
  );
}

export function WriteBio({ value, onKeep }: { value: string; onKeep: (words: string) => void }) {
  return <Lines value={value} label="About you" empty="Write a few lines about you." most={MAX_BIO_LENGTH} rows={3} onKeep={(words) => onKeep(words.trim())} first />;
}

export function WriteBox({ value, onKeep }: { value: TextBoxWords; onKeep: (next: Partial<TextBoxWords>) => void }) {
  return (
    <div className="door-block-box">
      <Lines value={value.title} label="Title" empty="A TITLE" most={TEXT_BOX_TITLE_MAX} rows={1} onKeep={(title) => onKeep({ title })} first />
      <Lines value={value.words} label="Words" empty="Write something." most={TEXT_BOX_WORDS_MAX} rows={3} onKeep={(words) => onKeep({ words })} />
    </div>
  );
}
