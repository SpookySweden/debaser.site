'use client';

import { useEffect, useReducer, useRef } from 'react';
import { explain } from '../../lib/ui/explain';
import { momentOf, type Note } from '../../lib/video-notes/book';
import { keepNote } from '../../lib/video-notes/store';
import { formatMediaTime } from '../../lib/watch/rules';
import { NOTE_FIELD, NOTE_KEY, NOTE_KEY_MAIN } from './keys';
import type { OnNow } from './use-on-now';

/** A note being written. */
export type Draft = {
  id: string;
  video: string;
  title: string;
  /** Where the video was when one pressed; null where its player does not say. */
  pressed: number | null;
  text: string;
  /** The note as it was, when it is one being changed: its second stays. */
  old: Note | null;
  /** What goes on once this is done, because it ran when one began to write (`OnNow.mark`). */
  goOn: string | null;
};

/** Where the draft stands in its video now. A pause lands a little after the press, and the player says where about once a second. */
function secondOf(draft: Draft, waiting: OnNow | null): number | null {
  const clock = waiting?.clock() ?? null;
  return draft.old === null ? momentOf(draft.pressed, clock) : draft.old.seconds;
}

export default function NoteField({ draft, on, onDraft }: { draft: Draft; on: OnNow | null; onDraft: (next: Draft | null) => void }) {
  /** The video that waits for this note, while it is still the one that is on. */
  const waiting = on !== null && on.mark === draft.goOn ? on : null;
  // (Drawn again when its player speaks, and not read as a store: a room's player moves on between two looks.)
  const [, hear] = useReducer((times: number) => times + 1, 0);
  useEffect(() => waiting?.listen(hear), [waiting]);
  const second = secondOf(draft, waiting);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), [draft.id]);

  const done = () => {
    onDraft(null);
    waiting?.order('play');
  };
  // (A drawing may stand without words.)
  const empty = draft.text.trim() === '' && draft.old?.drawing === undefined;
  const keep = () => {
    if (empty) return;
    keepNote({ id: draft.id, video: draft.video, seconds: secondOf(draft, waiting), text: draft.text.trim(), at: draft.old?.at ?? Date.now(), ...(draft.old?.drawing === undefined ? {} : { drawing: draft.old.drawing }) });
    done();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        keep();
      }}
      data-video-note-field
    >
      <label className="block text-heading">
        {second === null ? 'NOTE' : `NOTE AT ${formatMediaTime(second)}`}
        <textarea
          ref={field}
          value={draft.text}
          onChange={(event) => onDraft({ ...draft, text: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) keep();
          }}
          rows={2}
          className={NOTE_FIELD}
        />
      </label>
      {/* (Always in sight, in the little a phone's keyboard leaves too.) */}
      <p className="sticky bottom-0 mt-1 flex flex-wrap gap-2 bg-paper">
        <button type="submit" disabled={empty} className={NOTE_KEY_MAIN} data-video-note-keep {...explain('Keeps this note at its moment of the video.', 'In this browser only. If the video ran before, it goes on.')}>
          [ KEEP ]
        </button>
        <button type="button" onClick={done} className={NOTE_KEY} {...explain('Closes the field and throws away what is typed in it.', 'If the video ran before, it goes on.')}>
          [ CANCEL ]
        </button>
      </p>
    </form>
  );
}
