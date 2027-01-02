'use client';

import { useState, useSyncExternalStore } from 'react';
import { keepKind, keepPart, keptNow, keptOnServer, subscribeKept, type Begun, type Kind } from './kept';
import AllGoOn from './AllGoOn';
import { useHearing } from './hear';
import ListenView from './ListenView';
import type { Reading } from './readings';
import ReadView from './ReadView';
import { stepAllOut } from './steps';
import { askFilms, askShelf, askSounds, useList } from './use-lists';
import Pic from './Pic';
import { PLAYERS, type Now } from './player';
import type { Heard, Sound } from './sounds';
import { letGo } from './use-held';
import WatchView from './WatchView';
import './way.css';

const DOORS: readonly { kind: Kind; label: string; holds: string}[] = [
  { kind: 'watch', label: 'WATCH', holds: 'Films, series, YouTube' },
  { kind: 'read', label: 'READ', holds: 'News, books, old papers' },
  { kind: 'listen', label: 'LISTEN', holds: 'Music, radio, read aloud' },
];

/**
 * MEDIA on the phone: first what one wants to do, then a view made for it. It opens where one was last; the foot names it, and a
 * touch there, or the phone's back, brings the three again.
 */
export default function MediaWay() {
  const kept = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [doors, setDoors] = useState(false);
  const [chosen, setChosen] = useState(false);
  /** What was touched to go on with, for the view that opens with it. */
  const [goes, setGoes] = useState<{ watch?: Now; hear?: Sound }>({});
  // (Here, so that the place in what one hears is kept behind every door.)
  const hearing = useHearing();
  const kind = doors ? null : kept.kind;
  // (What WATCH shows first is on its way while one still chooses.)
  const films = useList('kino:movies', (page, signal) => askFilms('movies', '', page, signal), true);
  const books = useList<Reading>(kind === null ? 'books:loved' : null, (page, signal) => askShelf({ of: 'books', sort: 'loved' }, 'book', page, signal), true);
  const shows = useList<Sound>(kind === null ? 'radio:loved' : null, (page, signal) => askSounds({ of: 'radio', sort: 'loved' }, page, signal), true);
  const pics = { watch: films.things, read: books.things, listen: shows.things };

  const choose = (door: (typeof DOORS)[number]) => {
    keepKind(door.kind);
    // (By a door one comes in anew: no FIND and no word from before.)
    letGo('watch:find', 'read:find', 'kino:word');
    setChosen(true);
    setDoors(false);
    setGoes({});
  };
  const watchOn = ({ thing, season, episode, at, player }: Begun) => {
    choose(DOORS[0]);
    setGoes({ watch: { thing, from: at, player: PLAYERS.find((each) => each.id === player)?.id ?? PLAYERS[0].id, ...(thing.kind === 'show' ? { season: season ?? 1, episode: episode ?? 1 } : {}) } });
  };
  const hearOn = ({ thing, index, at }: Heard) => {
    // (By the touch itself: a browser lets nothing sound that nobody touched.)
    if (hearing.onId !== thing.id || !hearing.playing) void hearing.press(thing, [], hearing.onId === thing.id ? undefined : { index, at });
    keepPart('listen', thing.kind === 'song' ? 'music' : thing.kind);
    choose(DOORS[2]);
    setGoes({ hear: thing });
  };
  const again = () => {
    stepAllOut();
    setDoors(true);
    setChosen(false);
  };

  if (kind === 'watch') return <WatchView chosen={chosen} onDoors={again} goes={goes.watch} />;
  if (kind === 'read') return <ReadView chosen={chosen} onDoors={again} />;
  if (kind === 'listen') return <ListenView chosen={chosen} onDoors={again} hearing={hearing} goes={goes.hear} />;
  return (
    <div className="way way-doors" role="group" aria-label="What would you like to do?">
      <AllGoOn onWatch={watchOn} onHear={hearOn} />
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
