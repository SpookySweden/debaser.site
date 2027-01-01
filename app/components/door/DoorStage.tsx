'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { startAgain, useSketch } from '../../lib/door/try-store';
import type { Way } from '../../lib/door/ways';
import DoorA from './DoorA';
import DoorB from './DoorB';
import Face from './Face';
import PersonTry from './PersonTry';
import './door.css';

/** The sketches, put together: the door, the small face that leads to one's own page, and on a desktop a person's page. */
export default function DoorStage({ pathname, way }: { pathname: string; way: Way }) {
  const { which, me } = useSketch();
  const router = useRouter();
  const phone = pathname.startsWith('/m');
  // The page somebody was sent, as they came: the door stays folded while they are on it.
  const [sent] = useState(way === 'peek' ? pathname : null);
  const [asked, setAsked] = useState(false);
  const stands = me === null && way !== 'open' && (asked || way === 'door' || pathname !== sent);
  const folded = me === null && !stands && way === 'peek';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.doorTry = me === null ? 'out' : 'in';
    return () => {
      delete root.dataset.doorTry;
    };
  }, [me]);

  // What lies behind the door cannot be pressed, tabbed to or read out.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!stands) return;
    const others = [...document.body.children].filter((each) => each instanceof HTMLElement && !each.contains(box.current) && !each.inert) as HTMLElement[];
    for (const each of others) each.inert = true;
    return () => {
      for (const each of others) each.inert = false;
    };
  }, [stands]);

  const person = /^\/profile\/([^/]+)/.exec(pathname)?.[1] ?? null;
  const own = phone ? '/m/disc/you' : '/profile/me';
  const onOwn = pathname === own;
  const deck = pathname === '/m/disc';

  return (
    <div ref={box} className="door-root" data-door-try={which ?? undefined} data-door-phone={phone || undefined}>
      {stands ? which === 'a' ? <DoorA phone={phone} /> : <DoorB phone={phone} /> : null}
      {folded ? (
        <button type="button" className="door-folded" onClick={() => setAsked(true)} data-door-folded data-explain="Opens the door of the site: choose a name and come in.">
          <strong>COME IN</strong>
          <span>All you need is a name.</span>
        </button>
      ) : null}
      {me !== null && !onOwn && (!phone || deck) ? (
        <button type="button" className="door-me" onClick={() => router.push(own)} data-door-me data-explain="Opens your own page.">
          <Face of={me} />
          <span>{me.name}</span>
        </button>
      ) : null}
      {me !== null && !phone && person !== null ? (
        <div className="door-desk" role="dialog" aria-modal="true" aria-label="A person's page">
          <div className="door-desk-head">
            <button type="button" className="door-word" onClick={() => router.back()} data-door-back data-explain="Goes back to where you came from.">
              BACK
            </button>
          </div>
          <div className="door-desk-page">
            <PersonTry userId={person === 'me' ? null : decodeURIComponent(person)} />
          </div>
        </div>
      ) : null}
      {me !== null && onOwn ? (
        <button
          type="button"
          className="door-again"
          onClick={() => {
            startAgain();
            router.push(phone ? '/m/disc' : '/forum');
          }}
          data-door-again
          data-explain="For this sketch only: forgets you and shows the door again."
        >
          SKETCH {which?.toUpperCase()}: START AGAIN
        </button>
      ) : null}
    </div>
  );
}
