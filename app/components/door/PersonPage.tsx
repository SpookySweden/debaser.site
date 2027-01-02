'use client';

import { useState } from 'react';
import { isAppleSound } from '../../lib/audio/apple-song';
import type { Person } from '../../lib/door/try-people';
import SongName from '../SongName';
import Dyes from './Dyes';
import DoorSheet from './DoorSheet';
import Face, { dyeOf } from './Face';
import { FaceLookUp, SongLookUp } from './LookUp';
import { InPlace, Lately, NAME_MAX, SongOf, useKept, WORDS_MAX } from './parts';

/**
 * A person is one page, their face first and as wide as the page. One's own page is that same page: whatever has a dotted
 * line under it is changed by touching it, where it stands, and is kept by itself.
 */
export default function PersonPage({ person, own }: { person: Person; own: boolean }) {
  const { keep, note } = useKept();
  const [open, setOpen] = useState<'face' | 'song' | null>(null);
  const shut = () => setOpen(null);
  return (
    <article className="door-person door-person-a" style={dyeOf(person.dye)} data-own={own || undefined} data-door-person={person.id}>
      {note}
      {person.real || person.id === 'me' ? null : <p className="door-example">EXAMPLE. THIS IS NOBODY.</p>}
      <div className="door-person-first">
        {own ? (
          <button type="button" className="door-person-face" onClick={() => setOpen('face')} aria-label="Your face: change it" data-door-change="face" data-explain="Changes your picture or your colour.">
            <Face of={person} large />
            <span className="door-touch">ANOTHER FACE</span>
          </button>
        ) : (
          <div className="door-person-face">
            <Face of={person} large />
          </div>
        )}
      </div>
      <div className="door-person-then">
        {own ? <InPlace value={person.name} empty="YOUR NAME" label="Your name" max={NAME_MAX} className="door-name" big onKeep={(name) => keep({ name })} /> : <h1 className="door-name">{person.name}</h1>}
        {own ? <InPlace value={person.words} empty="Say something" label="Your words" max={WORDS_MAX} className="door-words" onKeep={(words) => keep({ words })} /> : person.words === '' ? null : <p className="door-words">{person.words}</p>}
        {person.song !== null ? <SongOf song={person.song} /> : null}
        {own ? (
          <button type="button" className="door-dotted" onClick={() => setOpen('song')} data-door-change="song" data-explain="Puts another song on your page.">
            ANOTHER SONG
          </button>
        ) : null}
        <Lately person={person} own={own} />
      </div>
      {open === 'face' ? (
        <DoorSheet title="YOUR FACE" onClose={shut}>
          <FaceLookUp taken={person.picture} onTake={(picture) => keep({ picture })} />
          <Dyes value={person.dye} onPick={(dye) => keep({ dye })} />
        </DoorSheet>
      ) : null}
      {open === 'song' ? (
        <DoorSheet title="YOUR SONG" onClose={shut}>
          {person.song !== null && isAppleSound(person.song.hear ?? '') ? (
            <p className="door-sheet-song">
              <SongName title={person.song.title} src={person.song.hear} cut />
            </p>
          ) : null}
          <SongLookUp taken={person.song} onTake={(song) => keep({ song })} />
        </DoorSheet>
      ) : null}
    </article>
  );
}
