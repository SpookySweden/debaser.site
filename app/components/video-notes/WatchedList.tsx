'use client';

import { useState } from 'react';
import { explain } from '../../lib/ui/explain';
import { findIn, notesOf, startOf, type Book, type Watched } from '../../lib/video-notes/book';
import { formatMediaTime } from '../../lib/watch/rules';
import { NOTE_FIELD, NOTE_KEY } from './keys';

/** So many at once; MORE adds as many again. */
const SHOWN = 30;

const dayOf = (at: number) => new Date(at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function howFar(watched: Watched): string {
  const { seconds, duration } = watched;
  if (seconds === null) return 'HOW FAR IS NOT KNOWN';
  if (startOf(watched) === 0) return duration !== null && seconds > 1 ? 'SEEN TO THE END' : 'JUST BEGUN';
  return duration === null ? `AT ${formatMediaTime(seconds)}` : `AT ${formatMediaTime(seconds)} OF ${formatMediaTime(duration)}`;
}

/** Everything one watched in the site's player, newest first; a press puts it on again from where one was. */
export default function WatchedList({ book, onPut, onTake }: { book: Book; onPut: (watched: Watched, seconds: number) => void; onTake: (watched: Watched) => void }) {
  const [words, setWords] = useState('');
  const [shown, setShown] = useState(SHOWN);
  const found = findIn(book, words);

  return (
    <>
      <label className="my-2 block text-heading">
        FIND
        <input type="search" value={words} onChange={(event) => setWords(event.target.value)} className={NOTE_FIELD} data-video-notes-find />
      </label>
      {found.length === 0 ? <p className="my-2">{words.trim() === '' ? 'NOTHING YET.' : 'NOTHING FOUND.'}</p> : null}
      <ul>
        {found.slice(0, shown).map(({ watched, found: notes }) => {
          const many = notesOf(book, watched.key).length;
          return (
            <li key={watched.key} className="rule-pixel py-2" data-video-watched={watched.key}>
              <button
                type="button"
                disabled={watched.ask === null}
                onClick={() => onPut(watched, startOf(watched))}
                aria-label={`Play "${watched.title}" from where you were`}
                className="flex min-h-tap w-full cursor-pointer items-start gap-3 text-left hover:bg-pointed focus-visible:outline-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed"
                {...explain('Plays this again from where you were in it.', 'One seen to its end, or whose player never said how far, starts from the top.')}
              >
                {watched.picture === null ? (
                  <span aria-hidden="true" className="flex aspect-video w-32 shrink-0 items-center justify-center bg-ink-plate text-heading text-sun">
                    ▶
                  </span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- the video's own still, from where it lives
                  <img src={watched.picture} alt="" loading="lazy" referrerPolicy="no-referrer" className="aspect-video w-32 shrink-0 bg-ink-plate object-cover" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-3 font-strong text-heading break-words">{watched.title}</span>
                  <span className="block">{howFar(watched)}</span>
                  <span className="block">{dayOf(watched.at).toUpperCase()}</span>
                  {many === 0 ? null : <span className="block text-accent-ink">{many === 1 ? '1 NOTE' : `${many} NOTES`}</span>}
                </span>
              </button>
              {watched.ask === null ? <p>A COPY KEPT OFFLINE: PLAY IT FROM ITS OWN PAGE.</p> : null}
              {notes.map((note) => (
                <p key={note.id} className="flex items-start gap-2 text-heading">
                  {note.seconds === null || watched.ask === null ? null : (
                    <button type="button" onClick={() => onPut(watched, note.seconds ?? 0)} className={`${NOTE_KEY} shrink-0`} aria-label={`Play from ${formatMediaTime(note.seconds)}`} {...explain('Plays this video from the moment of this note.')}>
                      [ ▶ {formatMediaTime(note.seconds)} ]
                    </button>
                  )}
                  <span className="min-w-0 py-2 break-words whitespace-pre-wrap">{note.text}</span>
                </p>
              ))}
              <button
                type="button"
                onClick={() => onTake(watched)}
                aria-label={`Take "${watched.title}" off the list`}
                className={NOTE_KEY}
                data-video-watched-take
                {...explain('Takes this video off the list, and your notes on it with it.', 'UNDO then puts all of it back.')}
              >
                [ TAKE AWAY ]
              </button>
            </li>
          );
        })}
      </ul>
      {found.length > shown ? (
        <button type="button" onClick={() => setShown(shown + SHOWN)} className={NOTE_KEY} {...explain('Shows more of what you watched, further back.')}>
          [ MORE ]
        </button>
      ) : null}
    </>
  );
}
