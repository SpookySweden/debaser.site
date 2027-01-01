'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { lastMessage, threadLabel, unreadCount } from '../../lib/comms/threads';
import type { DiscPlace } from '../../lib/disc/places';
import { isActivityThread } from '../../lib/forum/board-query';
import { ownRoomState, subscribeToOwnRoom, type OwnRoomNow } from '../../lib/watch/own-room-client';
import { useOptionalAuth } from '../AuthProvider';
import { useComms } from '../CommsProvider';
import { useLiveStreams } from '../CytubeLiveStreams';
import { useForum } from '../ForumProvider';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { useNotifications } from '../NotificationsProvider';

/** What stands over a place's name on the whole record: one line to read first, and one or two under it. */
type Face = { first: string; then?: string; lit?: boolean };

const oneLine = (words: string) => words.replace(/\s+/g, ' ').trim();

function useRoomFace(): Face {
  const rooms = useLiveStreams();
  if (rooms === null || rooms.length === 0) return { first: 'NOBODY IS LIVE', then: 'Your own room is open.' };
  const [top] = rooms;
  return { first: `${rooms.length} LIVE NOW`, then: `${top.hostName.toUpperCase()} · ${top.title === '' ? 'nothing on yet' : top.title}`, lit: true };
}

function RoomFace() {
  return <Lines {...useRoomFace()} />;
}

function MusicFace() {
  const { track, playing, upNext } = useMusicPlayer();
  if (track === undefined) return <Lines first="NOTHING PLAYING" then="Put a song on the record." />;
  return <Lines first={track.title} then={`${playing ? '' : 'Paused · '}${track.credit}${upNext.length > 0 ? ` · ${upNext.length} up next` : ''}`} lit={playing} />;
}

function ForumFace() {
  const { threads, ready } = useForum();
  let newest = null;
  for (const thread of threads) {
    if (isActivityThread(thread) || thread.title === '' || thread.hidden !== undefined) continue;
    if (newest === null || thread.createdAt > newest.createdAt) newest = thread;
  }
  if (newest === null) return <Lines first={ready ? 'NO POSTS YET' : 'POSTS AND REPLIES'} />;
  const replies = newest.comments.length;
  return <Lines first={oneLine(newest.title)} then={`${newest.author.displayName.toUpperCase()} · ${replies === 0 ? 'no replies yet' : replies === 1 ? '1 reply' : `${replies} replies`}`} />;
}

function CommsFace() {
  const { userId, threads, nameById, unreadTotal } = useComms();
  if (userId === null) return <Lines first="YOUR MESSAGES" then="Sign in to read and write them." />;
  const name = (id: string) => nameById.get(id) ?? '';
  const top = threads.find((thread) => unreadCount(thread, userId) > 0) ?? threads[0];
  if (top === undefined) return <Lines first="NO MESSAGES YET" then="Turn to PEOPLE inside to write to someone." />;
  return <Lines first={unreadTotal > 0 ? `${unreadTotal} NEW` : 'NOTHING NEW'} then={`${threadLabel(top, userId, name).toUpperCase()} · ${oneLine(lastMessage(top)?.body ?? '')}`} lit={unreadTotal > 0} />;
}

function AlertsFace() {
  const { userId, items, unread } = useNotifications();
  if (userId === null) return <Lines first="ALERTS" then="Sign in to see replies and invitations." />;
  const [top] = items;
  return <Lines first={unread > 0 ? `${unread} NEW` : 'NOTHING NEW'} then={top === undefined ? undefined : `${top.actorName.toUpperCase()} · ${oneLine(top.body === '' ? top.threadTitle : top.body)}`} lit={unread > 0} />;
}

function ProfileFace() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  if (user === null) return <Lines first={auth?.status === 'loading' ? '...' : 'SIGN IN'} then="Or make an account." />;
  return <Lines first={user.displayName} then="Your page, your account, your settings." />;
}

const NO_ROOM: OwnRoomNow = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };

/** The reader's own room, for the screens that want it. */
export function useOwnRoom(): OwnRoomNow {
  return useSyncExternalStore(subscribeToOwnRoom, ownRoomState, () => NO_ROOM);
}

function Lines({ first, then, lit = false }: Face) {
  return (
    <>
      <p className="disc-face-first" data-lit={lit || undefined}>
        {first}
      </p>
      {then === undefined ? null : <p className="disc-face-then">{then}</p>}
    </>
  );
}

/** How often the face asks whether MEDIA's page behind it has its first cards yet, and for how long. */
const ASK_MS = 400;
const ASK_TIMES = 40;

/** A picture's address once the browser has it, or null if it does not come. */
function fetched(src: string): Promise<string | null> {
  return new Promise((done) => {
    const picture = new Image();
    picture.referrerPolicy = 'no-referrer';
    picture.onload = () => done(src);
    picture.onerror = () => done(null);
    picture.src = src;
  });
}

/**
 * MEDIA's first three, as pictures. They are read off the page made ready behind the record (the reader's own feed, in its
 * own order), so looking at the record asks for nothing that opening it would not.
 */
function MediaFace({ words }: { words: string }) {
  const [top, setTop] = useState<{ title: string; pictures: string[] } | null>(null);
  useEffect(() => {
    let asked = 0;
    let here = true;
    const look = () => {
      asked += 1;
      const cards = [...document.querySelectorAll('.disc-page [data-phone-media] .phone-media-card')];
      const pictures = cards.map((card) => card.querySelector<HTMLImageElement>('.phone-media-img')?.src ?? '').filter((src) => src !== '');
      if (pictures.length >= 3 || asked >= ASK_TIMES) {
        window.clearInterval(timer);
        const title = oneLine(cards[0]?.querySelector('.phone-media-title')?.textContent ?? '');
        // Shown once they are here: never three empty boxes. One that does not come is left out.
        void Promise.all(pictures.slice(0, 3).map(fetched)).then((all) => {
          const came = all.filter((src) => src !== null);
          if (here && came.length > 0) setTop({ title, pictures: came });
        });
      }
    };
    const timer = window.setInterval(look, ASK_MS);
    return () => {
      here = false;
      window.clearInterval(timer);
    };
  }, []);
  if (top === null) return <Lines first={words.toUpperCase()} />;
  return (
    <>
      <p className="disc-face-pictures" aria-hidden="true">
        {top.pictures.map((src) => (
          // The cards' own pictures, loaded as the cards load them.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" referrerPolicy="no-referrer" />
        ))}
      </p>
      <p className="disc-face-then">{top.title}</p>
    </>
  );
}

const FACES: Record<string, () => React.ReactNode> = {
  room: RoomFace,
  music: MusicFace,
  forum: ForumFace,
  comms: CommsFace,
  alerts: AlertsFace,
  profile: ProfileFace,
};

/**
 * What waits for the reader somewhere else on the record, at the top of the screen: new messages and alerts, each a key that
 * turns the record to it; to somebody not signed in, the way to sign in. Nothing waiting, nothing drawn.
 */
export function DiscWaiting({ here, onTurn, onSignIn }: { here: string; onTurn: (key: string) => void; onSignIn: () => void }) {
  const auth = useOptionalAuth();
  const { unreadTotal } = useComms();
  const { unread } = useNotifications();
  const all = [
    { key: 'comms', count: unreadTotal, word: unreadTotal === 1 ? 'MESSAGE' : 'MESSAGES' },
    { key: 'alerts', count: unread, word: unread === 1 ? 'ALERT' : 'ALERTS' },
  ].filter((each) => each.count > 0 && each.key !== here);
  if (auth?.status === 'anonymous')
    return (
      <div className="disc-waiting">
        <button type="button" onClick={onSignIn} data-disc-free data-disc-sign-in data-explain="Opens the page to sign in or make an account.">
          SIGN IN
        </button>
      </div>
    );
  if (all.length === 0) return null;
  return (
    <div className="disc-waiting">
      {all.map((each) => (
        <button key={each.key} type="button" onClick={() => onTurn(each.key)} data-disc-free data-disc-waiting={each.key} data-explain={`Turns the record to ${each.key === 'comms' ? 'your messages' : 'your alerts'}.`}>
          {each.count} {each.word}
        </button>
      ))}
    </div>
  );
}

/**
 * What is going on in the place at the top of the record, in large words over its name (docs/disc.md). It steps aside while
 * the record turns. To somebody who has never turned it, it says that it turns (`hint`). Words only to be read: the place opens by its name, its label or a pull.
 */
export default function DiscFace({ place, shown, hint = false, alive = false }: { place: DiscPlace; shown: boolean; hint?: boolean; alive?: boolean }) {
  const Live = FACES[place.key];
  return (
    <div className="disc-face" data-shown={shown || undefined} aria-live="polite">
      {!shown ? null : hint ? <Lines first="WELCOME TO DEBASER" then={alive ? 'Swipe these words sideways for the next record. Turn the record to scratch it. OPEN goes in.' : 'Turn the record with your thumb. OPEN goes in.'} /> : place.key === 'media' ? <MediaFace words={place.words} /> : Live === undefined ? <Lines first={place.words.toUpperCase()} /> : <Live key={place.key} />}
    </div>
  );
}
