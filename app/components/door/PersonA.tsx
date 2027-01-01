'use client';

import { useState } from 'react';
import { SONGS, type Person } from '../../lib/door/try-people';
import { Dyes } from './DoorB';
import DoorSheet from './DoorSheet';
import Face, { dyeOf } from './Face';
import KeepSheet from './KeepSheet';
import { InPlace, Lately, NAME_MAX, PictureKey, Song, useKept, WORDS_MAX } from './parts';

/**
 * Sketch A: a person is one page, their face first and as wide as the page. One's own page is that same page: whatever has a dotted
 * line under it is changed by touching it, where it stands, and is kept by itself.
 */
export default function PersonA({ person, own, kept }: { person: Person; own: boolean; kept: boolean }) {
  const { keep, note } = useKept();
  const [open, setOpen] = useState<'face' | 'song' | 'keep' | null>(null);
  const shut = () => setOpen(null);
  return (
    <article className="door-person door-person-a" style={dyeOf(person.dye)} data-own={own || undefined} data-door-person={person.id}>
      <div className="door-person-first">
        {own ? (
          <button type="button" className="door-person-face" onClick={() => setOpen('face')} aria-label="Your face: change it" data-door-change="face" data-explain="Changes your picture or your colour.">
            <Face of={person} />
            <span className="door-touch">{person.picture === null ? 'PUT YOUR PICTURE HERE' : 'CHANGE'}</span>
          </button>
        ) : (
          <div className="door-person-face">
            <Face of={person} />
          </div>
        )}
      </div>
      <div className="door-person-then">
        {own ? <InPlace value={person.name} empty="YOUR NAME" label="Your name" max={NAME_MAX} className="door-name" big onKeep={(name) => keep({ name })} /> : <h1 className="door-name">{person.name}</h1>}
        {own ? <InPlace value={person.words} empty="Say something" label="Your words" max={WORDS_MAX} className="door-words" onKeep={(words) => keep({ words })} /> : person.words === '' ? null : <p className="door-words">{person.words}</p>}
        {person.song !== null ? <Song song={person.song} /> : null}
        {own ? (
          <button type="button" className="door-dotted" onClick={() => setOpen('song')} data-door-change="song" data-explain="Puts a song on your page, or changes it.">
            {person.song === null ? 'PUT ON A SONG' : 'ANOTHER SONG'}
          </button>
        ) : null}
        {own && !kept ? (
          <button type="button" className="door-keep" onClick={() => setOpen('keep')} data-door-change="keep" data-explain="Gives you a way to be yourself on another phone or computer.">
            <strong>KEEP YOUR PLACE</strong>
            <span>Only this browser knows you so far.</span>
          </button>
        ) : null}
        <Lately person={person} own={own} />
      </div>
      {note}
      {open === 'face' ? (
        <DoorSheet title="YOUR FACE" onClose={shut}>
          <div className="door-sheet-face">
            <Face of={person} />
          </div>
          <Dyes value={person.dye} onPick={(dye) => keep({ dye })} />
          <PictureKey onPicture={(picture) => keep({ picture })}>{person.picture === null ? 'CHOOSE A PICTURE' : 'ANOTHER PICTURE'}</PictureKey>
          {person.picture === null ? null : (
            <button type="button" className="door-word" onClick={() => keep({ picture: null })} data-door-letter data-explain="Shows the first letter of your name instead of a picture.">
              MY LETTER INSTEAD
            </button>
          )}
        </DoorSheet>
      ) : null}
      {open === 'song' ? (
        <DoorSheet title="YOUR SONG" onClose={shut}>
          <ul className="door-songs">
            {SONGS.map((song, index) => (
              <li key={song.title}>
                <button type="button" aria-pressed={index === person.song} onClick={() => keep({ song: index })} data-door-song={index} data-explain="Puts this song on your page.">
                  <strong>{song.title}</strong>
                  <span>{song.credit}</span>
                </button>
              </li>
            ))}
          </ul>
          {person.song === null ? null : (
            <button type="button" className="door-word" onClick={() => keep({ song: null })} data-explain="Takes the song off your page.">
              NO SONG
            </button>
          )}
        </DoorSheet>
      ) : null}
      {open === 'keep' ? <KeepSheet way="keep" name={person.name} onClose={shut} onDone={() => { keep({ kept: true }); shut(); }} /> : null}
    </article>
  );
}
