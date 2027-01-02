'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { keptAccountOf } from '../../lib/kept/kept';
import { explain } from '../../lib/ui/explain';
import { notesOf, type Taken } from '../../lib/video-notes/book';
import { keepPutOn, notebook, openNotebook, readAgain, subscribeToNotebook } from '../../lib/video-notes/store';
import { useAuth } from '../AuthProvider';
import { NOTE_KEY } from './keys';
import NotesPage, { type View } from './NotesPage';
import type { Draft } from './NoteField';
import { useBegun } from './use-begun';
import { useKeeping } from './use-keeping';
import { useOnNow } from './use-on-now';
import { usePlaces } from './use-places';

/**
 * NOTES ON VIDEOS: what one watched here, and what one wrote at which second of it. Beside the player stand
 * two keys: + NOTE (the video waits while one writes) and NOTES, which opens the page of this video's notes and of all one watched.
 * With nothing on, or before it has begun, one key in the corner opens what one watched.
 *
 * It only listens to what plays and gives it the orders any other key of the site gives (`use-on-now.ts`).
 */
export default function VideoNotes() {
  const { user, status } = useAuth();
  const account = status === 'loading' ? null : keptAccountOf(user?.id);
  const { book, keeps } = useSyncExternalStore(subscribeToNotebook, notebook, notebook);
  const on = useOnNow();
  /** The same once it has begun: before that the keys are as with nothing on. */
  const begun = useBegun(on) ? on : null;
  const [view, setView] = useState<View | null>(null);
  // Kept while the page is shut, so that closing it loses nothing one typed.
  const [draft, setDraft] = useState<Draft | null>(null);
  /** What was last taken away, for UNDO. */
  const [taken, setTaken] = useState<Taken | null>(null);

  useEffect(() => openNotebook(account), [account]);
  // (Another account: what was being written or taken away here was somebody else's.)
  const [whose, setWhose] = useState(account);
  if (whose !== account) {
    setWhose(account);
    setDraft(null);
    setTaken(null);
  }
  useKeeping(account, on);

  const keys = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  usePlaces(keys, page, on?.entry.id ?? null, on?.inRoom === true, begun !== null, view !== null);

  const open = (next: View) => {
    readAgain();
    setView(next);
  };
  const shut = () => {
    setView(null);
    opener.current?.focus();
  };
  const write = () => {
    open('video');
    if (on === null || (draft !== null && draft.text.trim() !== '')) return;
    // (Taken off the list and written on all the same: it is on the list again.)
    if (!book.watched.some((each) => each.key === on.key)) keepPutOn(on.entry);
    const clock = on.clock();
    if (on.orders) on.order('pause');
    setDraft({ id: crypto.randomUUID(), video: on.key, title: on.entry.title, pressed: clock?.seconds ?? null, text: '', old: null, goOn: on.orders && clock !== null && !clock.paused ? on.mark : null });
  };
  const count = notesOf(book, on?.key ?? null).length;

  return (
    <>
      <div ref={keys} role="group" aria-label="Notes on this video" className="frame fixed z-float flex w-max items-center gap-2 bg-paper px-1 font-mono text-ink" data-video-notes-keys>
        {begun === null ? null : (
          <button type="button" onClick={write} className={NOTE_KEY} data-video-note-new {...explain('Opens a field for a note at this moment of the video.', 'The video waits while you write, where its player can be paused from here.')}>
            [ + NOTE ]
          </button>
        )}
        <button
          ref={opener}
          type="button"
          onClick={() => (view === null ? open(begun === null ? 'watched' : 'video') : shut())}
          aria-expanded={view !== null}
          className={NOTE_KEY}
          data-video-notes-open
          {...explain('Opens your notes on this video, and everything you watched here.', 'Only in this browser: nothing of it is sent anywhere.')}
        >
          {begun === null ? '[ WATCHED ]' : count === 0 ? '[ NOTES ]' : `[ NOTES (${count}) ]`}
        </button>
      </div>
      {view === null ? null : (
        <NotesPage ref={page} view={view} onView={setView} onShut={shut} on={on} book={book} keeps={keeps} draft={draft} onDraft={setDraft} taken={taken} onTaken={setTaken} />
      )}
    </>
  );
}
