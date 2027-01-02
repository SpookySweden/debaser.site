'use client';

import { useEffect, useRef, useState } from 'react';
import { getWatchRepository } from '../lib/watch/repository';
import { GUESTS_BY_LINK, isJoinSecret } from '../lib/watch/watch-window';
import { useAuth } from './AuthProvider';
import { useRoomIdentity } from './use-room-identity';

/** `who`: nobody is signed in, and the room can't be asked yet. `dead`: the room was asked, and the link opens nothing. `lost`: the room could not be reached, which says nothing about the link. */
export type JoinState = 'asking' | 'who' | 'dead' | 'lost';

/** How long an answer is waited for before it counts as not reached: the room's, and before it the sign-in's own word on who this is. */
const ANSWER_MS = 20000;

/**
 * A room's own link, asked of the database once it is known who is asking: the same for the desktop's JOIN A ROOM (`WatchWindow.tsx`)
 * and the phone's (`PhoneJoin.tsx`). `onRoom` is called with the room it opens. `again` asks with the same link.
 */
export function useJoinByLink(secret: string, onRoom: (roomId: string) => void): { state: JoinState; again: () => void } {
  const { status } = useAuth();
  const identity = useRoomIdentity();
  // A link cut short on its way is told so at once, whoever opens it: there is nothing to ask the room.
  const whole = isJoinSecret(secret);
  // An account; or, where the database lets them (`GUESTS_BY_LINK`), somebody who has given a name in the rooms.
  const who = identity !== null && (identity.kind === 'account' || (GUESTS_BY_LINK && identity.named)) ? identity.id : null;
  const [answer, setAnswer] = useState<'asking' | 'dead' | 'lost'>('asking');
  const [tries, setTries] = useState(0);
  const found = useRef(onRoom);
  useEffect(() => {
    found.current = onRoom;
  });

  useEffect(() => {
    const unknown = status === 'loading';
    if (!whole || (who === null && !unknown)) return;
    let alive = true;
    const settle = (roomId: string | null | undefined) => {
      if (!alive) return;
      alive = false;
      window.clearTimeout(late);
      if (roomId === undefined) setAnswer('lost');
      else if (roomId === null) setAnswer('dead');
      else found.current(roomId);
    };
    const late = window.setTimeout(() => settle(undefined), ANSWER_MS);
    if (!unknown)
      getWatchRepository()
        .joinByLink(secret)
        .then(settle, () => settle(undefined));
    return () => {
      alive = false;
      window.clearTimeout(late);
    };
  }, [secret, whole, status, who, tries]);

  // Nobody is told to log in until it is settled that nobody is signed in.
  const nobody = who === null && (status === 'anonymous' || status === 'awaiting-confirmation');
  return {
    state: !whole ? 'dead' : nobody ? 'who' : answer,
    again: () => {
      // The sign-in is asked once, as the page opens: without its word the page is opened again, at the same link.
      if (status === 'loading') {
        window.location.reload();
        return;
      }
      setAnswer('asking');
      setTries((count) => count + 1);
    },
  };
}
