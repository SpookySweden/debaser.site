'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { goDisc } from '../../lib/disc/route';
import { answerWho, askWho, forgetThen, goInWithout, lostWords, offerName, settle, tryAgain, useDoor, useSketch } from '../../lib/door/try-store';
import { useRoomGuest } from '../../lib/watch/use-room-guest';
import { belongsTo, endOf, type Way } from '../../lib/door/ways';
import Door from './Door';
import Face from './Face';
import PersonTry from './PersonTry';
import { useLately } from './use-door';
import './door.css';

/** The sketch, put together: the door, the small face that leads to one's own page, and on a desktop a person's page. */
export default function DoorStage({ pathname, way }: { pathname: string; way: Way }) {
  const { which, me, draft, known, arrived, stuck = null, later = false } = useSketch();
  const real = which === 'real';
  const { what, then } = useDoor();
  const guest = useRoomGuest();
  const router = useRouter();
  const phone = pathname.startsWith('/m');
  // The page somebody was sent, as they came: the door stays folded while they are on it.
  const [sent] = useState(way === 'peek' ? pathname : null);
  // Whether the page can be read without a name: then one may also turn back to it from the walk.
  const free = way === 'open' || (way === 'peek' && sent !== null && belongsTo(sent, pathname));
  // (With accounts behind it nothing is asked of anybody until it is known who they are; and it stands until the key has done its work.)
  const nobody = me === null && (!real || known === true);
  const stands = (nobody && (what !== null || !free)) || (real && (((draft.joining ?? null) !== null && !later) || arrived === true));
  const folded = nobody && !stands && way === 'peek';
  const onAway = free ? () => answerWho(false) : undefined;

  // A phone that came by a desktop address is at the phone's own door. (A desktop page is laid out 1280 wide on a phone too: only the screen tells.)
  const astray = way === 'door' && !phone && window.matchMedia('(pointer: coarse)').matches && Math.min(window.screen.width, window.screen.height) < 700;
  useEffect(() => {
    if (astray) window.location.replace(`/m/disc?try=${real ? 'real' : 'a'}`);
  }, [astray, real]);

  // Somebody who has talked in a room as a guest is that name here too.
  const called = guest !== null && guest.named ? guest.label.replace(/ \[GUEST\]$/, '') : '';
  useEffect(() => {
    if (called !== '') offerName(called);
  }, [called]);

  useEffect(() => {
    if (then === null) return;
    const timer = window.setTimeout(forgetThen, 9000);
    return () => window.clearTimeout(timer);
  }, [then]);

  useEffect(() => {
    const root = document.documentElement;
    if (real) return;
    root.dataset.doorTry = me === null ? 'out' : 'in';
    return () => {
      delete root.dataset.doorTry;
    };
  }, [me, real]);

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
  // Done with the walk one is on one's own page; whoever was in the middle of something is back at that.
  const onIn = () => {
    if (real) {
      const { joining } = settle();
      if (joining === null) return;
      const mine = joining.from.startsWith('/m') ? '/m/disc/you' : '/profile/me';
      const to = joining.back || joining.what !== '' ? joining.from : mine;
      if (to === window.location.pathname + window.location.search) return;
      if (to === '/m/disc/you' && pathname.startsWith('/m/disc')) goDisc('/you');
      else if (pathname.endsWith('/account')) router.replace(to);
      else router.push(to);
      return;
    }
    if (what !== null && what !== '') return;
    if (phone) goDisc('/you');
    else router.push(own);
  };

  // (The walk's own step back goes as well, once the door is gone: back is then the page before.)
  const onLater = () => {
    goInWithout();
    window.setTimeout(() => ((window.history.state as { doorStep?: boolean } | null)?.doorStep === true ? window.history.back() : undefined), 0);
  };

  return (
    <div ref={box} className="door-root" data-door-try={which ?? undefined} data-door-phone={phone || undefined}>
      {stands ? <Door phone={phone} onAway={onAway} onIn={onIn} /> : null}
      {stands && stuck !== null ? (
        <div className="door-stuck" role="alertdialog" aria-modal="true" aria-labelledby="door-stuck-head" aria-describedby="door-stuck-words" data-door-stuck>
          <h2 id="door-stuck-head">YOU ARE IN</h2>
          <p id="door-stuck-words">{stuck}</p>
          <button type="button" className="door-go" autoFocus onClick={tryAgain} data-door-again-now data-explain="Tries once more to put what you chose on your page.">
            TRY AGAIN
          </button>
          <button type="button" className="door-word" onClick={onLater} data-door-later data-explain="Lets you in now. What you chose waits on your own page.">
            LATER
          </button>
        </div>
      ) : null}
      {folded ? <Folded end={endOf(pathname)} onAsk={() => void askWho('')} /> : null}
      {me !== null && then !== null ? (
        <p className="door-then" role="status" data-door-then>
          {real ? (
            <>
              <strong>You are {me.name} now.</strong> {lostWords() ?? 'What you wrote is still there.'}
            </>
          ) : (
            <>
              <strong>You are {me.name} now, back where you were.</strong> A sketch sends nothing; what you wrote is still there.
            </>
          )}
        </p>
      ) : null}
      {me !== null && !stands && !onOwn && (!phone || deck) ? (
        <button type="button" className="door-me" onClick={() => (phone ? goDisc('/you') : router.push(own))} data-door-me data-explain="Opens your own page.">
          <Face of={me} />
          <span>
            {me.name}
            <small>YOUR PAGE</small>
          </span>
        </button>
      ) : null}
      {me !== null && !phone && person !== null && (!real || person === 'me') ? (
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
    </div>
  );
}

/**
 * The door, folded at the foot of a page somebody was sent. It is small, goes while one reads down and comes again when one turns up;
 * at the end of the page it opens a little and says what is inside. It never lies over what is being read.
 */
function Folded({ end, onAsk }: { end: string; onAsk: () => void }) {
  const [at, setAt] = useState<'small' | 'gone' | 'end'>('small');
  const lately = useLately(5200);
  useEffect(() => {
    const before = new WeakMap<EventTarget, number>();
    const look = (event: Event) => {
      const on = event.target instanceof Document ? event.target.scrollingElement : event.target;
      if (!(on instanceof HTMLElement) || on.scrollHeight - on.clientHeight < 40 || on.clientHeight < window.innerHeight / 2) return;
      const was = before.get(on) ?? 0;
      before.set(on, on.scrollTop);
      if (on.scrollTop + on.clientHeight > on.scrollHeight - 48) setAt('end');
      else if (Math.abs(on.scrollTop - was) > 3) setAt(on.scrollTop > was ? 'gone' : 'small');
    };
    document.addEventListener('scroll', look, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', look, { capture: true });
  }, []);
  return (
    <button type="button" className="door-folded" data-at={at} onClick={onAsk} data-door-folded data-explain="Opens the door of the site.">
      {at === 'end' ? (
        <span>
          <strong>{end}</strong>
          {lately === null ? null : (
            <span>
              {lately.who} {lately.words}
            </span>
          )}
        </span>
      ) : null}
      <strong>COME IN</strong>
    </button>
  );
}
