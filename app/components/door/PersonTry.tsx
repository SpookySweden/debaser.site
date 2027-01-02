'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { personOf, type Person } from '../../lib/door/try-people';
import { dyeFor, tryAgain, useSketch } from '../../lib/door/try-store';
import { DEFAULT_AVATAR_SRC } from '../../lib/profile/avatar-catalogue';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import { currentAvatarVersion, currentSongVersion } from '../../lib/profile/visibility';
import { useOptionalAuth } from '../AuthProvider';
import PersonPage from './Person';
import './door.css';

/** The blocks under the head, the look and the song that begins by itself: a piece of its own, fetched with the page. */
const PersonBlocks = dynamic(() => import('./blocks/PersonBlocks'), { ssr: false });

const MINE: Pick<Person, 'id' | 'lately' | 'about' | 'posts' | 'said'> = { id: 'me', lately: '', about: '', posts: [], said: [{ who: 'SOL', words: 'Hello! Good to have you here.' }] };

/** A person's page in the door's sketches: somebody's (`userId`), or one's own (`null`). */
export default function PersonTry({ userId }: { userId: string | null }) {
  const { which, me, stuck = null } = useSketch();
  const user = useOptionalAuth()?.user ?? null;
  const phone = usePathname().startsWith('/m');
  const [others, setOthers] = useState(false);
  if (which === null) return null;
  const real = which === 'real';
  const own: Person | null = me === null ? null : { ...MINE, ...me, ...(real ? { said: [], real: true } : {}) };
  const made = userId === null ? own : personOf(userId);
  if (userId !== null && made === null) return <RealPerson key={userId} userId={userId} />;
  if (made === null) return <p className="door-read door-nobody">Choose a name first.</p>;
  const mine = userId === null;
  return (
    <>
      {mine && real ? (
        <div className="door-eyes">
          <Link className="door-word" href={`${phone ? '/m/disc' : ''}/profile/${user?.id ?? ''}`} data-door-whole data-explain="Opens your page as it is on the site, with everything else that is on it.">
            YOUR WHOLE PAGE
          </Link>
        </div>
      ) : mine ? (
        <div className="door-eyes">
          {others ? <span>OTHERS SEE THIS</span> : null}
          <button type="button" className="door-word" aria-pressed={others} onClick={() => setOthers(!others)} data-door-eyes data-explain="Shows your page as everybody else sees it, or as you change it.">
            {others ? 'MINE AGAIN' : 'SEE IT AS OTHERS DO'}
          </button>
        </div>
      ) : null}
      {mine && real && stuck !== null ? (
        <div className="door-waits" role="status">
          <p>{stuck}</p>
          <button type="button" className="door-go" onClick={tryAgain} data-door-again-now data-explain="Tries once more to put what you chose on your page.">
            TRY AGAIN
          </button>
        </div>
      ) : null}
      {/* (What one wrote and the lines about one stand in blocks.) */}
      <PersonPage key={`${made.id}${others}`} person={{ ...made, about: '', posts: [] }} own={mine && !others} />
      <PersonBlocks key={`blocks ${made.id}${others}`} person={made} own={mine && !others} />
    </>
  );
}

/** Somebody who is really here, with what their own page shows everybody: face, name, line, song and a word about them. */
function RealPerson({ userId }: { userId: string }) {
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
  return (
    <>
      <PersonPage person={{ ...person, about: '' }} own={false} />
      <PersonBlocks person={person} own={false} />
    </>
  );
}
