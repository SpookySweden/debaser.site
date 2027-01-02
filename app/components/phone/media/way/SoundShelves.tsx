'use client';

import { useMemo } from 'react';
import { SOUND_SORTS } from '../../../../lib/web/shelf';
import type { Hearing } from './hear';
import { Waiting } from './Kino';
import SoundGoOn from './SoundGoOn';
import SoundRow from './SoundRow';
import { onceEach, type Sound } from './sounds';
import { askSounds, useList } from './use-lists';
import { useHeld } from './use-held';

/** RADIO and READ ALOUD: what one hears for hours, so "where was I" stands first. A touch plays it and shows its parts. */
export default function SoundShelves({ of, hearing, onPressed }: { of: 'radio' | 'aloud'; hearing: Hearing; onPressed: (sound: Sound) => void }) {
  const [sort, setSort] = useHeld(`sounds:${of}`, 'loved');
  const list = useList<Sound>(`${of}:${sort}`, (page, signal) => askSounds({ of, sort }, page, signal), true);
  const things = useMemo(() => onceEach(list.things), [list.things]);
  return (
    <>
      <SoundGoOn kinds={[of]} title="Go on listening" hearing={hearing} onPressed={onPressed} />
      <p className="way-words way-slide" role="group" aria-label={of === 'radio' ? 'What sort of radio' : 'What sort of book'}>
        {SOUND_SORTS[of].map((each) => (
          <button key={each.id} type="button" aria-pressed={sort === each.id} onClick={() => setSort(each.id)} data-explain={`Shows ${each.label.toLowerCase()}: what most people hear first.`}>
            {each.label}
          </button>
        ))}
      </p>
      {things.length === 0 ? (
        <Waiting busy={list.busy} failed={list.failed} again={list.again} tall />
      ) : (
        <ul className="way-list way-sounds" data-large>
          {things.map((each, n) => (
            <SoundRow key={each.id} sound={each} among={things} hearing={hearing} first={n < 4} onPressed={onPressed} />
          ))}
        </ul>
      )}
      {things.length > 0 && list.busy ? <Waiting busy failed={null} again={list.again} /> : null}
      {list.more !== null ? (
        <button type="button" className="way-key" onClick={list.more} data-explain="Brings more of them.">
          More
        </button>
      ) : null}
    </>
  );
}
