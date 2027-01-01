'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import { keepKind, keptNow, keptOnServer, subscribeKept, type Kind } from './kept';
import type { Reading } from './readings';
import ReadView from './ReadView';
import { askFilms, askShelf, useList } from './use-lists';
import Pic from './Pic';
import WatchView from './WatchView';
import './way.css';

const DOORS: readonly { kind: Kind; label: string; holds: string; address?: string }[] = [
  { kind: 'watch', label: 'WATCH', holds: 'Films, series, YouTube' },
  { kind: 'read', label: 'READ', holds: 'News, essays, books, old papers' },
  { kind: 'listen', label: 'LISTEN', holds: 'Music, radio, books read aloud', address: '/m/media?type=audio' },
];

/**
 * MEDIA on the phone: first what one wants to do, then a view made for it. It opens where one was last; the foot names it, and a
 * touch there, or the phone's back, brings the three again. `children`: MEDIA as it was, for what has no view of its own yet.
 */
export default function MediaWay({ children }: { children: ReactNode }) {
  const router = useRouter();
  const kept = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [doors, setDoors] = useState(false);
  const [chosen, setChosen] = useState(false);
  const kind = doors ? null : kept.kind;
  // (What WATCH shows first is on its way while one still chooses.)
  const films = useList('kino:movies', (page, signal) => askFilms('movies', '', page, signal), true);
  const books = useList<Reading>(kind === null ? 'books:loved' : null, (page, signal) => askShelf({ of: 'books', sort: 'loved' }, 'book', page, signal), true);
  useEffect(() => {
    if (kind === 'listen') document.documentElement.scrollTop = 0;
  }, [kind]);

  const choose = (door: (typeof DOORS)[number]) => {
    keepKind(door.kind);
    setChosen(true);
    setDoors(false);
    if (door.address !== undefined) router.replace(door.address);
  };
  const again = () => {
    setDoors(true);
    setChosen(false);
  };

  if (kind === 'watch') return <WatchView chosen={chosen} onDoors={again} />;
  if (kind === 'read') return <ReadView chosen={chosen} onDoors={again} />;
  if (kind !== null)
    return (
      <>
        {children}
        <DiscFoot
          left={
            <button type="button" className="disc-foot-word disc-foot-line disc-foot-left" onClick={again} data-explain="Watch, read or listen: choose again.">
              LISTEN ▾
            </button>
          }
        />
      </>
    );
  return (
    <div className="way way-doors" role="group" aria-label="What would you like to do?">
      {DOORS.map((door) => (
        <button key={door.kind} type="button" onClick={() => choose(door)} data-explain={`Opens what there is to ${door.label.toLowerCase()}: ${door.holds.toLowerCase()}.`}>
          <b>{door.label}</b>
          <i>{door.holds}</i>
          {door.kind !== 'listen' ? (
            <span className="way-door-pics" aria-hidden="true">
              {(door.kind === 'watch' ? films.things : books.things).slice(0, 5).map((thing) => (
                <Pic key={thing.id} thing={thing} first />
              ))}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
