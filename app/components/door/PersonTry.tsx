'use client';

import { PEOPLE, personOf, type Person } from '../../lib/door/try-people';
import { useSketch } from '../../lib/door/try-store';
import PersonA from './PersonA';
import PersonB from './PersonB';
import './door.css';

const MINE: Pick<Person, 'id' | 'lately' | 'about' | 'posts' | 'said'> = { id: 'me', lately: '', about: '', posts: [], said: [{ who: 'SOL', words: 'Hello! Good to have you here.' }] };

/** A person's page in the door's sketches: somebody's (`userId`), or one's own (`null`). */
export default function PersonTry({ userId }: { userId: string | null }) {
  const { which, me } = useSketch();
  if (which === null) return null;
  const own: Person | null = me === null ? null : { ...MINE, ...me };
  const person = userId === null ? own : (personOf(userId) ?? PEOPLE[0]);
  if (person === null) return <p className="door-read door-nobody">Choose a name first.</p>;
  return which === 'a' ? <PersonA key={person.id} person={person} own={userId === null} kept={me?.kept === true} /> : <PersonB key={person.id} person={person} mine={own} kept={me?.kept === true} />;
}
