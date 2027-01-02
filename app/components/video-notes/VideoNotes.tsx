'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { keptAccountOf } from '../../lib/kept/kept';
import { explain } from '../../lib/ui/explain';
import { momentOf, notesOf, type Taken } from '../../lib/video-notes/book';
import { INKS, type Drawing, type Stroke } from '../../lib/video-notes/drawing';
import { keepNote, keepPutOn, notebook, openNotebook, readAgain, subscribeToNotebook } from '../../lib/video-notes/store';
import { useAuth } from '../AuthProvider';
import { atLift } from './at-lift';
import { NOTE_KEY, NOTE_KEY_MAIN } from './keys';
import NotesPage, { DrawingKeys, type View } from './NotesPage';
import type { Draft } from './NoteField';
import Sheet, { type Line } from './Sheet';
import { useBegun } from './use-begun';
import { useKeeping } from './use-keeping';
import { useOnNow, type OnNow } from './use-on-now';
import { usePassing } from './use-passing';
import { usePlaces } from './use-places';

/** Longer than a press takes. */
const READY_MS = 1000;

/** A drawing being made, on the video it was begun on. */
type Pen = { mark: string; pressed: number | null; goOn: boolean; ink: number; strokes: Stroke[]; shape: number };

/**
 * NOTES ON VIDEOS: what one watched here, and what one wrote or drew at which second of it. Beside the player
 * stand WRITE and DRAW (the video waits meanwhile) and NOTES, which opens the page of this video's notes and of all one watched.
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

  const [penHeld, setPen] = useState<Pen | null>(null);
  /** (Another video on: what was being drawn was on a picture that is gone.) */
  const pen = penHeld !== null && penHeld.mark === begun?.mark ? penHeld : null;
  const passing = usePassing(on, pen !== null);
  const shown = useMemo(() => (passing.shown ?? []).flatMap((note): Drawing[] => (note.drawing === undefined ? [] : [note.drawing])), [passing.shown]);

  const keys = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLCanvasElement>(null);
  /** The line still under the hand. */
  const line = useRef<Line | null>(null);
  // While a video is on with its keys beside it, a swipe over its picture is not the browser's way back: it shut the film.
  const beside = begun !== null;
  useEffect(() => {
    if (!beside) return;
    const { style } = document.documentElement;
    const was = style.overscrollBehaviorX;
    style.overscrollBehaviorX = 'none';
    return () => {
      style.overscrollBehaviorX = was;
    };
  }, [beside]);
  usePlaces(keys, more, page, on?.entry.id ?? null, on?.inRoom === true, begun !== null, view !== null);

  const open = (next: View) => {
    readAgain();
    setView(next);
  };
  const shut = () => {
    setView(null);
    opener.current?.focus();
  };
  /** The video waits; where it was, and whether it ran. */
  const stop = (video: OnNow) => {
    // (Taken off the list and written on all the same: it is on the list again.)
    if (!book.watched.some((each) => each.key === video.key)) keepPutOn(video.entry);
    const clock = video.clock();
    if (video.orders) video.order('pause');
    return { pressed: clock?.seconds ?? null, ran: video.orders && clock !== null && !clock.paused };
  };
  const write = () => {
    open('video');
    if (on === null || (draft !== null && draft.text.trim() !== '')) return;
    const { pressed, ran } = stop(on);
    setDraft({ id: crypto.randomUUID(), video: on.key, title: on.entry.title, pressed, text: '', old: null, goOn: ran ? on.mark : null });
  };
  /** The sheet takes touches from the moment DRAW is touched, before the finger has left it; for a moment, should it slide off. */
  const ready = () => {
    const element = sheet.current;
    if (element === null) return;
    element.style.pointerEvents = 'auto';
    window.setTimeout(() => (element.style.pointerEvents = ''), READY_MS);
  };
  const draw = () => {
    if (on === null || pen !== null) return;
    const { pressed, ran } = stop(on);
    line.current = null;
    // At once, and not when there is time: the hand may be on the picture already.
    flushSync(() => {
      setView(null);
      setPen({ mark: on.mark, pressed, goOn: ran, ink: 0, strokes: [], shape: 1 });
    });
  };
  const undo = () => setPen((held) => (held === null ? null : { ...held, strokes: held.strokes.slice(0, -1) }));
  const lay = (keep: boolean) => {
    if (on === null || pen === null) return;
    // (A line the hand has not left yet is a line.)
    const open = line.current;
    line.current = null;
    const strokes = open === null || open.stroke.points.length === 0 ? pen.strokes : [...pen.strokes, open.stroke];
    if (keep && strokes.length > 0) {
      const seconds = momentOf(pen.pressed, pen.goOn ? on.clock() : null);
      if (seconds !== null) passing.drawnAt(on.mark, seconds);
      keepNote({ id: crypto.randomUUID(), video: on.key, seconds, text: '', at: Date.now(), drawing: { shape: open?.shape ?? pen.shape, strokes } });
    }
    setPen(null);
    if (pen.goOn) on.order('play');
  };
  const count = notesOf(book, on?.key ?? null).length;

  return (
    <>
      {begun === null || on === null ? null : (
        <Sheet
          canvasRef={sheet}
          lineRef={line}
          id={on.entry.id}
          inRoom={on.inRoom}
          shown={shown}
          strokes={pen?.strokes ?? null}
          ink={pen?.ink ?? 0}
          onStroke={(stroke, shape) => setPen((held) => (held === null ? null : { ...held, shape, strokes: [...held.strokes, stroke] }))}
          onUndo={undo}
          onCancel={() => lay(false)}
        />
      )}
      <div ref={keys} role="group" aria-label="Notes on this video" className="frame fixed z-float flex w-max max-w-full flex-wrap items-center gap-1 bg-paper px-1 font-mono text-ink" data-video-notes-keys>
        {pen === null ? null : (
          <>
            <button type="button" {...atLift(() => lay(true))} className={NOTE_KEY_MAIN} data-video-drawing-done {...explain('Keeps this drawing at its moment of the video; with nothing drawn it only closes the sheet.', 'In this browser only. If the video ran before, it goes on.')}>
              [ DONE ]
            </button>
            <button type="button" disabled={pen.strokes.length === 0} {...atLift(undo)} className={NOTE_KEY} data-video-drawing-undo {...explain('Takes away the last line you drew.')}>
              [ UNDO ]
            </button>
            <button type="button" {...atLift(() => lay(false))} className={NOTE_KEY} data-video-drawing-cancel {...explain('Throws this drawing away and closes the sheet.', 'If the video ran before, it goes on.')}>
              [ CANCEL ]
            </button>
          </>
        )}
        {begun === null || pen !== null ? null : (
          <>
            <button type="button" onClick={write} className={NOTE_KEY} data-video-note-new {...explain('Opens a field for a note at this moment of the video.', 'The video waits while you write, where its player can be paused from here.')}>
              [ WRITE ]
            </button>
            <button type="button" onPointerDown={ready} {...atLift(draw)} className={NOTE_KEY} data-video-draw {...explain('Lays a clear sheet over the picture, to draw on with a finger, a pen or the mouse.', 'The video waits meanwhile. The drawing comes back when the video runs over this moment again.')}>
              [ DRAW ]
            </button>
          </>
        )}
        <button
          hidden={pen !== null}
          ref={opener}
          type="button"
          onClick={() => (view === null ? open(begun === null ? 'watched' : 'video') : shut())}
          aria-expanded={view !== null}
          className={NOTE_KEY}
          data-video-notes-open
          {...explain('Opens your notes on this video, and everything you watched here.', 'Only in this browser: nothing of it is sent anywhere.')}
        >
          {begun === null ? '[ WATCHED ]' : count === 0 ? '[ NOTES ]' : `[ NOTES ${count} ]`}
        </button>
      </div>
      {pen !== null || (shown.length > 0 && view === null) ? (
        <div ref={more} role="group" aria-label={pen !== null ? 'Ink' : 'The drawing over the picture'} className="frame fixed z-float flex w-max max-w-full flex-wrap items-center gap-1 bg-paper px-1 font-mono text-ink" data-video-notes-more>
          {pen !== null ? (
            INKS.map(({ name, dye }, n) => (
              <button key={name} type="button" aria-pressed={pen.ink === n} {...atLift(() => setPen({ ...pen, ink: n }))} className={`${NOTE_KEY} flex items-center gap-1 aria-pressed:bg-ink! aria-pressed:text-paper!`} data-video-drawing-ink={n} {...explain(`Draws the next lines in ${name.toLowerCase()}.`)}>
                <span aria-hidden="true" className="h-6 w-6 border-line border-ink-plate" style={{ background: `var(${dye})` }} />
                {name}
              </button>
            ))
          ) : (
            <DrawingKeys onPutAway={passing.putAway} />
          )}
        </div>
      ) : null}
      {view === null ? null : (
        <NotesPage ref={page} view={view} onView={setView} onShut={shut} on={on} book={book} keeps={keeps} draft={draft} onDraft={setDraft} taken={taken} onTaken={setTaken} onShow={(note) => on !== null && passing.show(on.mark, note)} onPutAway={shown.length > 0 ? passing.putAway : null} />
      )}
    </>
  );
}
