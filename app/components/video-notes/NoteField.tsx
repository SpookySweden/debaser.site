'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { explain } from '../../lib/ui/explain';
import { floatingClock, floatingState, orderFloating, subscribeToFloatingClock } from '../../lib/ui/floating-player';
import { momentOf, type Note } from '../../lib/video-notes/book';
import { keepNote } from '../../lib/video-notes/store';
import { formatMediaTime } from '../../lib/watch/rules';
import { NOTE_FIELD, NOTE_KEY, NOTE_KEY_MAIN } from './keys';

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
  /** The PLAY that goes on once this is done, because it ran when one began to write. */
  goOn: number | null;
};

const noClock = () => null;

/** Where the draft stands in its video now. A pause lands a little after the press, and the player says where about once a second. */
function secondOf(draft: Draft): number | null {
  const clock = draft.goOn === null || floatingState().entry?.play !== draft.goOn ? null : floatingClock();
  return draft.old === null ? momentOf(draft.pressed, clock) : draft.old.seconds;
}

export default function NoteField({ draft, onDraft }: { draft: Draft; onDraft: (next: Draft | null) => void }) {
  useSyncExternalStore(subscribeToFloatingClock, floatingClock, noClock);
  const second = secondOf(draft);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), [draft.id]);

  const done = () => {
    onDraft(null);
    if (draft.goOn !== null && floatingState().entry?.play === draft.goOn) orderFloating('play');
  };
  const empty = draft.text.trim() === '';
  const keep = () => {
    if (empty) return;
    keepNote({ id: draft.id, video: draft.video, seconds: secondOf(draft), text: draft.text.trim(), at: draft.old?.at ?? Date.now() });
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
      <p className="mt-1 flex flex-wrap gap-2">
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
