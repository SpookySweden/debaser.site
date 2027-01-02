'use client';

import { useState, useSyncExternalStore, type Ref } from 'react';
import { explain } from '../../lib/ui/explain';
import { notePlace, playFloating } from '../../lib/ui/floating-player';
import { isPhonePath } from '../../lib/phone/paths';
import { askFrom, notesOf, type Book, type Note, type Taken, type Watched } from '../../lib/video-notes/book';
import { drawingsComeBack, setDrawingsComeBack, subscribeToComeBack } from '../../lib/video-notes/switch';
import { takeNote, takeWatched, undoTake } from '../../lib/video-notes/store';
import { playInMainRoom } from '../../lib/watch/main-room-play';
import { formatMediaTime } from '../../lib/watch/rules';
import { NOTE_KEY } from './keys';
import NoteField, { type Draft } from './NoteField';
import SmallDrawing from './SmallDrawing';
import type { OnNow } from './use-on-now';
import WatchedList from './WatchedList';

export type View = 'video' | 'watched';

/** NOTES: those of the video that is on, in the order they come in it, and first of all the field one writes in. WATCHED: everything that was on, newest first. */
export default function NotesPage({
  ref,
  view,
  onView,
  onShut,
  on,
  book,
  keeps,
  draft,
  onDraft,
  taken,
  onTaken,
  onShow,
  onPutAway,
}: {
  ref: Ref<HTMLElement>;
  view: View;
  onView: (next: View) => void;
  onShut: () => void;
  on: OnNow | null;
  book: Book;
  keeps: boolean;
  draft: Draft | null;
  onDraft: (next: Draft | null) => void;
  taken: Taken | null;
  onTaken: (next: Taken | null) => void;
  /** Puts a note's drawing over the picture. */
  onShow: (note: Note) => void;
  /** Takes away what stands over it; null while nothing does. */
  onPutAway: (() => void) | null;
}) {
  /** Where to go by hand, in a player that takes no orders. */
  const [byHand, setByHand] = useState<string | null>(null);
  const notes = notesOf(book, on?.key ?? null);

  const goTo = (seconds: number) => {
    if (on === null) return;
    if (!on.orders) {
      setByHand(`THIS PLAYER CANNOT BE MOVED FROM HERE. GO TO ${formatMediaTime(seconds)} IN IT.`);
      return;
    }
    on.order({ seek: seconds });
    on.order('play');
  };
  const putOn = (watched: Watched, seconds: number) => {
    setByHand(null);
    const { ask } = watched;
    if (watched.key === on?.key && on.orders) {
      goTo(seconds);
      return;
    }
    if (ask === null) return;
    // On a computer a video goes to one's own room, as PLAY on its row does; told here from which second.
    if (ask.room !== undefined && ask.bar !== 'personal' && !isPhonePath(window.location.pathname)) {
      const { link, mediaItemId } = ask.room;
      if (playInMainRoom(link !== undefined ? { link } : { mediaItemId }, ask.title, seconds) !== 'none') return;
    }
    // (One of our own files starts at the place its row had.)
    notePlace(ask.id, seconds);
    playFloating(askFrom(ask, seconds, window.location.origin));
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
      <div className="flex shrink-0 items-center gap-1 px-2">
        <p role="group" aria-label="What to show" className="flex min-w-0 flex-1 flex-wrap gap-1">
          {tab('video', '[ NOTES ]', 'Shows your notes on the video that is on.')}
          {tab('watched', '[ WATCHED ]', 'Shows everything you watched here, newest first.')}
        </p>
        <button type="button" onClick={onShut} aria-label="Close the notes" className={NOTE_KEY} {...explain('Closes this page of notes. Nothing typed is lost.')}>
          [ × ]
        </button>
      </div>
      <div data-scroll-pane="video-notes" className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 text-title">
        {keeps ? null : <p className="my-2 w-fit bg-bubble-pale px-1 text-ink-bar">THIS BROWSER KEEPS NOTHING: YOUR NOTES GO WHEN THIS PAGE DOES.</p>}
        {taken === null ? null : (
          <p className="my-2 flex flex-wrap items-center gap-2" data-video-note-taken>
            {taken.watched === null || taken.notes.length === 0 ? 'TAKEN AWAY.' : taken.notes.length === 1 ? 'TAKEN AWAY WITH ITS NOTE.' : `TAKEN AWAY WITH ITS ${taken.notes.length} NOTES.`}
            <button
              type="button"
              onClick={() => {
                undoTake(taken);
                onTaken(null);
              }}
              className={NOTE_KEY}
              {...explain('Puts what you took away back where it was.')}
            >
              [ UNDO ]
            </button>
          </p>
        )}
        {view === 'watched' ? (
          <WatchedList
            book={book}
            onPut={(watched, seconds) => {
              putOn(watched, seconds);
              onShut();
            }}
            onTake={(watched) => {
              takeWatched(watched.key);
              onTaken({ watched, notes: notesOf(book, watched.key) });
            }}
          />
        ) : (
          <>
            {draft === null ? null : (
              <>
                {draft.video === on?.key ? null : <p>FOR: {draft.title}</p>}
                <NoteField draft={draft} on={on} onDraft={onDraft} />
              </>
            )}
            <PlayerSays on={on} />
            <h2 className="my-2 font-strong text-heading break-words">{on?.entry.title ?? 'NO VIDEO IS ON.'}</h2>
            <p role="status" className={byHand === null ? '' : 'my-2 font-strong text-heading'} data-video-notes-by-hand>
              {byHand}
            </p>
            {notes.some((note) => note.drawing !== undefined) ? <DrawingKeys onPutAway={onPutAway} /> : null}
            <ul>
              {notes.map((note) => (
                <li key={note.id} className="rule-pixel py-2" data-video-note={note.id}>
                  <div className="flex items-start gap-2">
                    {note.seconds === null && note.drawing !== undefined ? (
                      <button type="button" onClick={() => onShow(note)} className={`${NOTE_KEY} shrink-0`} {...explain('Puts this drawing over the picture for a few seconds.')}>
                        [ SHOW ]
                      </button>
                    ) : null}
                    {note.seconds === null ? null : (
                      <button type="button" onClick={() => {
                          goTo(note.seconds ?? 0);
                          if (note.drawing !== undefined) onShow(note);
                        }} aria-label={`Go to ${formatMediaTime(note.seconds)}`} className={`${NOTE_KEY} shrink-0`} data-video-note-jump {...explain('Takes the video to the moment of this note and plays from there.')}>
                        [ ▶ {formatMediaTime(note.seconds)} ]
                      </button>
                    )}
                    {note.drawing === undefined ? null : <SmallDrawing drawing={note.drawing} />}
                    <p className="min-w-0 flex-1 py-2 text-heading break-words whitespace-pre-wrap select-text">{note.text}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      // (A draft with words in it is not thrown away for another.)
                      disabled={draft !== null && draft.text.trim() !== ''}
                      onClick={() => onDraft({ id: note.id, video: note.video, title: on?.entry.title ?? '', pressed: note.seconds, text: note.text, old: note, goOn: null })}
                      aria-label={`Change the note: ${note.text.slice(0, 40) || 'a drawing'}`}
                      className={NOTE_KEY}
                      {...explain('Opens this note in the field, to write it anew.', 'Its moment in the video stays.')}
                    >
                      [ EDIT ]
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        takeNote(note.id);
                        onTaken({ watched: null, notes: [note] });
                      }}
                      aria-label={`Take away the note: ${note.text.slice(0, 40) || 'a drawing'}`}
                      className={NOTE_KEY}
                      data-video-note-take
                      {...explain('Takes this note away. UNDO then puts it back.')}
                    >
                      [ TAKE AWAY ]
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** PUT AWAY, for what stands over the picture, and the one setting beside it. `min-h-12` at the least: both are for a quick hand. */
export function DrawingKeys({ onPutAway }: { onPutAway: (() => void) | null }) {
  const comeBack = useSyncExternalStore(subscribeToComeBack, drawingsComeBack, () => true);
  return (
    <p className="flex flex-wrap gap-1">
      <button type="button" disabled={onPutAway === null} onClick={() => onPutAway?.()} className={NOTE_KEY} data-video-drawing-away {...explain('Takes the drawing off the picture at once.', 'It stays in your notes.')}>
        [ PUT AWAY ]
      </button>
      <button type="button" aria-pressed={comeBack} onClick={() => setDrawingsComeBack(!comeBack)} className={NOTE_KEY} data-video-drawing-come-back {...explain(comeBack ? 'Keeps drawings from coming back by themselves.' : 'Lets each drawing come back by itself when the video runs over its moment.', 'A press on its note shows it either way. Kept in this browser.')}>
        {comeBack ? '[ COME BACK: YES ]' : '[ COME BACK: NO ]'}
      </button>
    </p>
  );
}

/** What this video's player cannot do for notes, in plain words; nothing where it can do all. */
function PlayerSays({ on }: { on: OnNow | null }) {
  if (on === null || on.orders) return null;
  return <p className="my-2">{on.tells ? 'THIS PLAYER CANNOT BE PAUSED FROM HERE: PAUSE IT YOURSELF.' : 'THIS PLAYER DOES NOT SAY WHERE IT IS: NOTES ON IT HAVE NO TIME.'}</p>;
}
