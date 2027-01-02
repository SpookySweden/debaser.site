'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { keptAccountOf } from '../../lib/kept/kept';
import { explain } from '../../lib/ui/explain';
import { floatingClock, floatingState, orderFloating, placeOf, subscribeToFloating, takesOrders } from '../../lib/ui/floating-player';
import { notesOf, videoKey, worthKeeping, type Note } from '../../lib/video-notes/book';
import { notebook, openNotebook, readAgain, subscribeToNotebook } from '../../lib/video-notes/store';
import { useAuth } from '../AuthProvider';
import { NOTE_KEY } from './keys';
import NotesPage, { type View } from './NotesPage';
import type { Draft } from './NoteField';
import { useKeeping } from './use-keeping';
import { usePlaces } from './use-places';

/**
 * NOTES ON VIDEOS: what one watched in the site's one player, and what one wrote at which second of it. Beside the player stand
 * two keys: + NOTE (the video waits while one writes) and NOTES, which opens the page of this video's notes and of all one watched.
 * With nothing on, one key in the corner opens what one watched.
 *
 * It only listens to the player and gives it the orders any other key of the site gives (`app/lib/ui/floating-player.ts`).
 */
export default function VideoNotes() {
  const { user, status } = useAuth();
  const account = status === 'loading' ? null : keptAccountOf(user?.id);
  const { book, keeps } = useSyncExternalStore(subscribeToNotebook, notebook, notebook);
  const playing = useSyncExternalStore(subscribeToFloating, () => floatingState().entry, () => null);
  const entry = worthKeeping(playing) ? playing : null;
  const key = entry === null ? null : videoKey(entry);
  const [view, setView] = useState<View | null>(null);
  // Kept while the page is shut, so that closing it loses nothing one typed.
  const [draft, setDraft] = useState<Draft | null>(null);
  /** The note last taken away, for UNDO. */
  const [taken, setTaken] = useState<Note | null>(null);

  useEffect(() => openNotebook(account), [account]);
  // (Another account: what was being written or taken away here was somebody else's.)
  const [whose, setWhose] = useState(account);
  if (whose !== account) {
    setWhose(account);
    setDraft(null);
    setTaken(null);
  }
  useKeeping(account);

  const keys = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  usePlaces(keys, page, entry?.id ?? null, view !== null);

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
    if (entry === null || key === null || (draft !== null && draft.text.trim() !== '')) return;
    const clock = floatingClock();
    const orders = takesOrders(entry);
    if (orders) orderFloating('pause');
    setDraft({ id: crypto.randomUUID(), video: key, title: entry.title, pressed: clock?.seconds ?? placeOf(entry.id), text: '', old: null, goOn: orders && clock !== null && !clock.paused ? entry.play : null });
  };
  const count = notesOf(book, key).length;

  return (
    <>
      <div ref={keys} role="group" aria-label="Notes on this video" className="frame fixed z-float flex w-max items-center bg-paper px-1 font-mono text-ink" data-video-notes-keys>
        {entry === null ? null : (
          <button type="button" onClick={write} className={NOTE_KEY} data-video-note-new {...explain('Opens a field for a note at this moment of the video.', 'The video waits while you write, where its player can be paused from here.')}>
            [ + NOTE ]
          </button>
        )}
        <button
          ref={opener}
          type="button"
          onClick={() => (view === null ? open(entry === null ? 'watched' : 'video') : shut())}
          aria-expanded={view !== null}
          className={NOTE_KEY}
          data-video-notes-open
          {...explain('Opens your notes on this video, and everything you watched here.', 'Only in this browser: nothing of it is sent anywhere.')}
        >
          {entry === null ? '[ WATCHED ]' : count === 0 ? '[ NOTES ]' : `[ NOTES (${count}) ]`}
        </button>
      </div>
      {view === null ? null : (
        <NotesPage ref={page} view={view} onView={setView} onShut={shut} onNew={entry === null ? null : write} entry={entry} videoOn={key} book={book} keeps={keeps} draft={draft} onDraft={setDraft} taken={taken} onTaken={setTaken} />
      )}
    </>
  );
}
