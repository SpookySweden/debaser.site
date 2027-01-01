'use client';

import { useState } from 'react';
import { personOf, type Person } from '../../lib/door/try-people';
import { dyeFor, useSketch } from '../../lib/door/try-store';
import { DEFAULT_AVATAR_SRC } from '../../lib/profile/avatar-catalogue';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import { currentAvatarVersion, currentSongVersion } from '../../lib/profile/visibility';
import PersonA from './PersonA';
import PersonB from './PersonB';
import './door.css';

const MINE: Pick<Person, 'id' | 'lately' | 'about' | 'posts' | 'said'> = { id: 'me', lately: '', about: '', posts: [], said: [{ who: 'SOL', words: 'Hello! Good to have you here.' }] };

/** A person's page in the door's sketches: somebody's (`userId`), or one's own (`null`). */
export default function PersonTry({ userId }: { userId: string | null }) {
  const { which, me } = useSketch();
  const [others, setOthers] = useState(false);
  if (which === null) return null;
  const own: Person | null = me === null ? null : { ...MINE, ...me };
  const made = userId === null ? own : personOf(userId);
  if (userId !== null && made === null) return <RealPerson key={userId} userId={userId} which={which} />;
  if (made === null) return <p className="door-read door-nobody">Choose a name first.</p>;
  const mine = userId === null;
  return (
    <>
      {mine ? (
        <div className="door-eyes">
          <span>{others ? 'AS OTHERS SEE IT' : 'YOUR PAGE'}</span>
          <button type="button" className="door-word" aria-pressed={others} onClick={() => setOthers(!others)} data-door-eyes data-explain="Shows your page as everybody else sees it, or as you change it.">
            {others ? 'BACK TO MINE' : 'SEE IT AS OTHERS DO'}
          </button>
        </div>
      ) : null}
      {which === 'a' ? <PersonA key={`${made.id}${others}`} person={made} own={mine && !others} /> : <PersonB key={`${made.id}${others}`} person={made} mine={own} others={others} />}
    </>
  );
}

/** Somebody who is really here, with what their own page shows everybody: face, name, line, song and a word about them. */
function RealPerson({ userId, which }: { userId: string; which: 'a' | 'b' }) {
  const { profile, ready, read } = usePublicProfile(userId);
  if (!ready) return <p className="door-read door-nobody" role="status">One moment.</p>;
  if (!read || profile.banned === true) return <p className="door-read door-nobody">There is nothing to see of this person now.</p>;
  const face = currentAvatarVersion(profile)?.src;
  const song = currentSongVersion(profile);
  const person: Person = {
    id: userId,
    name: profile.displayName,
    dye: dyeFor(profile.displayName),
    picture: face === undefined || face === DEFAULT_AVATAR_SRC ? null : { src: face, small: face, moves: /\.gif$/i.test(face), title: '', by: '' },
    words: profile.status,
    song: song === undefined ? null : { title: song.title || 'A song', credit: song.credit, cover: null, hear: song.src },
    lately: '',
    about: profile.bio,
    posts: [],
    said: [],
    real: true,
  };
  return which === 'a' ? <PersonA person={person} own={false} /> : <PersonB person={person} mine={null} />;
}
