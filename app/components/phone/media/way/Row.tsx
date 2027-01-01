'use client';

import Pic from './Pic';
import { factsOf, type Watch } from './things';

/**
 * One thing in a list, told apart at a glance: a film or series by its standing cover, its name and what it is about; a video by its
 * wide picture, who made it, how long and how new. A touch plays it.
 */
export default function Row({ thing, today, told, onPlay, first = false }: { thing: Watch; today: number; /** With the place it comes from, where several lie in one list. */ told: boolean; onPlay: () => void; first?: boolean }) {
  if (thing.kind !== 'video')
    return (
      <li className="way-film">
        <button type="button" onClick={onPlay} data-explain="Plays this at once, at the top of the screen.">
          <Pic thing={thing} first={first} />
          <span>
            <b>{thing.title}</b>
            <i>{factsOf(thing, today, told)}</i>
            {thing.about ? <small>{thing.about}</small> : null}
          </span>
        </button>
      </li>
    );
  return (
    <li className="way-tube">
      <button type="button" onClick={onPlay} data-explain="Plays this at once, at the top of the screen.">
        <Pic thing={thing} first={first} />
        <b>{thing.title}</b>
        <i>
          {thing.music ? <em>Music video</em> : null}
          {factsOf(thing, today, told)}
        </i>
      </button>
    </li>
  );
}
