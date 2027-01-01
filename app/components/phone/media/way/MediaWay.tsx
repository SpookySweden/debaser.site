'use client';

import { useState, useSyncExternalStore } from 'react';
import { keepKind, keptNow, keptOnServer, subscribeKept, type Kind } from './kept';
import ListenView from './ListenView';
import type { Reading } from './readings';
import ReadView from './ReadView';
import { askFilms, askShelf, askSounds, useList } from './use-lists';
import Pic from './Pic';
import type { Sound } from './sounds';
import WatchView from './WatchView';
import './way.css';

const DOORS: readonly { kind: Kind; label: string; holds: string}[] = [
  { kind: 'watch', label: 'WATCH', holds: 'Films, series, YouTube' },
  { kind: 'read', label: 'READ', holds: 'News, essays, books, old papers' },
  { kind: 'listen', label: 'LISTEN', holds: 'Music, radio, books read aloud' },
];

/**
 * MEDIA on the phone: first what one wants to do, then a view made for it. It opens where one was last; the foot names it, and a
 * touch there, or the phone's back, brings the three again.
 */
export default function MediaWay() {
  const kept = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [doors, setDoors] = useState(false);
  const [chosen, setChosen] = useState(false);
  const kind = doors ? null : kept.kind;
  // (What WATCH shows first is on its way while one still chooses.)
  const films = useList('kino:movies', (page, signal) => askFilms('movies', '', page, signal), true);
  const books = useList<Reading>(kind === null ? 'books:loved' : null, (page, signal) => askShelf({ of: 'books', sort: 'loved' }, 'book', page, signal), true);
  const shows = useList<Sound>(kind === null ? 'radio:loved' : null, (page, signal) => askSounds({ of: 'radio', sort: 'loved' }, page, signal), true);
  const pics = { watch: films.things, read: books.things, listen: shows.things };

  const choose = (door: (typeof DOORS)[number]) => {
    keepKind(door.kind);
    setChosen(true);
    setDoors(false);
  };
  const again = () => {
    setDoors(true);
    setChosen(false);
  };

  if (kind === 'watch') return <WatchView chosen={chosen} onDoors={again} />;
  if (kind === 'read') return <ReadView chosen={chosen} onDoors={again} />;
  if (kind === 'listen') return <ListenView chosen={chosen} onDoors={again} />;
  return (
    <div className="way way-doors" role="group" aria-label="What would you like to do?">
      {DOORS.map((door) => (
        <button key={door.kind} type="button" onClick={() => choose(door)} data-explain={`Opens what there is to ${door.label.toLowerCase()}: ${door.holds.toLowerCase()}.`}>
          <b>{door.label}</b>
          <i>{door.holds}</i>
          <span className="way-door-pics" aria-hidden="true">
            {pics[door.kind].slice(0, 5).map((thing) => (
              <Pic key={thing.id} thing={thing} first />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
