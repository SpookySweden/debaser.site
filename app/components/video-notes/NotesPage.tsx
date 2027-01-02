'use client';

import { useState, type Ref } from 'react';
import { WINDOW_TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { notePlace, orderFloating, playFloating, takesOrders, type FloatingEntry } from '../../lib/ui/floating-player';
import { askFrom, notesOf, type Book, type Note, type Watched } from '../../lib/video-notes/book';
import { keepNote, takeNote } from '../../lib/video-notes/store';
import { formatMediaTime } from '../../lib/watch/rules';
import { NOTE_KEY, NOTE_KEY_MAIN } from './keys';
import NoteField, { type Draft } from './NoteField';
import WatchedList from './WatchedList';

export type View = 'video' | 'watched';

/** THIS VIDEO: its notes in the order they come in it. WATCHED: everything that was on, newest first. */
export default function NotesPage({
  ref,
  view,
  onView,
  onShut,
  onNew,
  entry,
  videoOn,
  book,
  keeps,
  draft,
  onDraft,
  taken,
  onTaken,
}: {
  ref: Ref<HTMLElement>;
  view: View;
  onView: (next: View) => void;
  onShut: () => void;
  onNew: (() => void) | null;
  entry: FloatingEntry | null;
  /** The key of the video that is on. */
  videoOn: string | null;
  book: Book;
  keeps: boolean;
  draft: Draft | null;
  onDraft: (next: Draft | null) => void;
  taken: Note | null;
  onTaken: (next: Note | null) => void;
}) {
  /** Where to go by hand, in a player that takes no orders. */
  const [byHand, setByHand] = useState<string | null>(null);
  const notes = notesOf(book, videoOn);

  const goTo = (seconds: number) => {
    if (entry === null) return;
    if (!takesOrders(entry)) {
      setByHand(`THIS PLAYER CANNOT BE MOVED FROM HERE. GO TO ${formatMediaTime(seconds)} IN IT.`);
      return;
    }
    orderFloating({ seek: seconds });
    orderFloating('play');
  };
  const putOn = (watched: Watched, seconds: number) => {
    setByHand(null);
    if (watched.key === videoOn && entry !== null && takesOrders(entry)) goTo(seconds);
    else if (watched.ask !== null) {
      // (One of our own files starts at the place its row had.)
      notePlace(watched.ask.id, seconds);
      playFloating(askFrom(watched.ask, seconds, window.location.origin));
    }
  };
  const tab = (to: View, words: string, why: string) => (
    <button type="button" aria-pressed={view === to} onClick={() => onView(to)} className={`${NOTE_KEY} aria-pressed:bg-ink! aria-pressed:text-paper!`} {...explain(why)}>
      {words}
    </button>
  );

  return (
    <section
      ref={ref}
      aria-label="Notes on videos"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation();
        onShut();
      }}
      className="frame fixed z-float flex flex-col bg-paper font-mono text-ink"
      data-video-notes-page={view}
    >
      <div className={`${WINDOW_TITLE_BAR} shrink-0`}>
        <span>NOTES</span>
        <button type="button" onClick={onShut} aria-label="Close the notes" className={NOTE_KEY} {...explain('Closes this page of notes. Nothing typed is lost.')}>
          [ × ]
        </button>
      </div>
      <p role="group" aria-label="What to show" className="flex shrink-0 flex-wrap gap-2 px-3">
        {tab('video', '[ THIS VIDEO ]', 'Shows your notes on the video that is on.')}
        {tab('watched', '[ WATCHED ]', 'Shows everything you watched here, newest first.')}
      </p>
      <div data-scroll-pane="video-notes" className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 pb-3 text-title">
        {keeps ? null : <p className="my-2 w-fit bg-bubble-pale px-1 text-ink-bar">THIS BROWSER KEEPS NOTHING: YOUR NOTES GO WHEN THIS PAGE DOES.</p>}
        {view === 'watched' ? (
          <WatchedList
            book={book}
            onPut={(watched, seconds) => {
              putOn(watched, seconds);
              onShut();
            }}
          />
        ) : (
          <>
            <h2 className="my-2 font-strong text-heading break-words">{entry?.title ?? 'NO VIDEO IS ON.'}</h2>
            {draft === null ? null : (
              <>
                {draft.video === videoOn ? null : <p>FOR: {draft.title}</p>}
                <NoteField draft={draft} onDraft={onDraft} />
              </>
            )}
            {draft === null && onNew !== null ? (
              <button type="button" onClick={onNew} className={NOTE_KEY_MAIN} {...explain('Opens a field for a note at this moment of the video.')}>
                [ + NOTE ]
              </button>
            ) : null}
            <PlayerSays entry={entry} />
            <p role="status" className={byHand === null ? '' : 'my-2 font-strong text-heading'} data-video-notes-by-hand>
              {byHand}
            </p>
            {taken === null ? null : (
              <p className="my-2 flex flex-wrap items-center gap-2" data-video-note-taken>
                TAKEN AWAY.
                <button
                  type="button"
                  onClick={() => {
                    keepNote(taken);
                    onTaken(null);
                  }}
                  className={NOTE_KEY}
                  {...explain('Puts the note you took away back where it was.')}
                >
                  [ UNDO ]
                </button>
              </p>
            )}
            <ul>
              {notes.map((note) => (
                <li key={note.id} className="rule-pixel py-2" data-video-note={note.id}>
                  <div className="flex flex-wrap items-center gap-x-2">
                    {note.seconds === null ? null : (
                      <button type="button" onClick={() => goTo(note.seconds ?? 0)} aria-label={`Go to ${formatMediaTime(note.seconds)}`} className={NOTE_KEY} data-video-note-jump {...explain('Takes the video to the moment of this note and plays from there.')}>
                        [ ▶ {formatMediaTime(note.seconds)} ]
                      </button>
                    )}
                    <button
                      type="button"
                      // (A draft with words in it is not thrown away for another.)
                      disabled={draft !== null && draft.text.trim() !== ''}
                      onClick={() => onDraft({ id: note.id, video: note.video, title: entry?.title ?? '', pressed: note.seconds, text: note.text, old: note, goOn: null })}
                      aria-label={`Change the note: ${note.text.slice(0, 40)}`}
                      className={NOTE_KEY}
                      {...explain('Opens this note in the field, to write it anew.', 'Its moment in the video stays.')}
                    >
                      [ EDIT ]
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        takeNote(note.id);
                        onTaken(note);
                      }}
                      aria-label={`Take away the note: ${note.text.slice(0, 40)}`}
                      className={NOTE_KEY}
                      data-video-note-take
                      {...explain('Takes this note away. UNDO then puts it back.')}
                    >
                      [ TAKE AWAY ]
                    </button>
                  </div>
                  <p className="text-heading break-words whitespace-pre-wrap select-text">{note.text}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** What this video's player cannot do for notes, in plain words; nothing where it can do all. */
function PlayerSays({ entry }: { entry: FloatingEntry | null }) {
  if (entry === null || takesOrders(entry)) return null;
  const silent = entry.player.kind === 'frame' && entry.player.timeFrom === null;
  return <p className="my-2">{silent ? 'THIS PLAYER DOES NOT SAY WHERE IT IS: NOTES ON IT HAVE NO TIME.' : 'THIS PLAYER CANNOT BE PAUSED FROM HERE: PAUSE IT YOURSELF.'}</p>;
}
