'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { goLiveOnPhone } from '../../lib/phone/go-live';
import { phoneRoomAddress } from '../../lib/phone/rooms';
import { showMusicOnBar } from '../../lib/watch/stream-bar';
import { useAuth } from '../AuthProvider';
import { useLiveStreams, usePrivateRoomLines } from '../CytubeLiveStreams';

/**
 * The live rooms (docs/disc.md, ROOM): the very list STREAM reads, each a small record with its host's name round what is on.
 * The whole row joins. GO LIVE opens the reader's own room on WHO CAN JOIN, as on `/m/stream`.
 */
export default function DiscRooms() {
  const { status } = useAuth();
  const rooms = useLiveStreams();
  const privateRooms = usePrivateRoomLines();
  const router = useRouter();
  const [going, setGoing] = useState(false);
  const callOff = useRef<(() => void) | null>(null);
  // Leaving the page calls a press still waiting off, so it never moves you from wherever you went.
  useEffect(() => () => callOff.current?.(), []);
  const goLive = () => {
    const off = goLiveOnPhone(
      (address) => router.push(address),
      () => {
        callOff.current = null;
        setGoing(false);
      },
    );
    if (off === null) return router.push('/m/account');
    callOff.current = off;
    setGoing(true);
  };

  return (
    <div data-phone-stream>
      {rooms === null ? (
        <p className="disc-line" role="status">
          READING THE ROOMS...
        </p>
      ) : rooms.length === 0 && privateRooms.length === 0 ? (
        <>
          <p className="disc-big" data-phone-stream-empty>
            NOBODY IS LIVE
          </p>
          <p className="disc-line">Be the first: go live in your own room and others can join you.</p>
        </>
      ) : (
        <ul className="disc-rooms">
          {rooms.map((room) => (
            <li key={room.roomId} data-phone-stream-room={room.roomId}>
              <Link
                href={phoneRoomAddress(room.roomId)}
                className="disc-room"
                onClick={() => {
                  if (room.kind === 'music') showMusicOnBar(room.roomId);
                }}
                aria-label={`Join ${room.hostName}'s room: ${room.title}`}
                data-phone-stream-join
                data-explain={room.kind === 'music' ? 'Joins this room to listen along.' : 'Joins this room to watch along, with its chat.'}
              >
                <span className="disc-room-record" aria-hidden="true" />
                <span className="disc-room-words">
                  <strong>{room.hostName}</strong>
                  <span>{room.title === '' ? 'Nothing on yet' : room.title}</span>
                  <em>{room.kind === 'music' ? 'JOIN AND LISTEN' : 'JOIN AND WATCH'}</em>
                </span>
              </Link>
            </li>
          ))}
          {privateRooms.map((line, index) => (
            <li key={`private-${index}`} className="disc-room" data-phone-stream-private>
              <span className="disc-room-record" aria-hidden="true" />
              <span className="disc-room-words">
                <strong>PRIVATE ROOM</strong>
                <span>{line.joined} inside</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {status === 'signed-in' ? (
        <button type="button" className="phone-key phone-key-main" onClick={goLive} disabled={going} data-phone-go-live data-explain="Opens your own room on WHO CAN JOIN, to go live in it. Whatever plays there now plays on.">
          {going ? 'OPENING YOUR ROOM...' : 'GO LIVE'}
        </button>
      ) : status === 'anonymous' ? (
        <Link href="/m/account" className="phone-key phone-key-main" data-phone-stream-visitor data-explain="Goes to the account page to sign in. Needed to go live; you can join a room without one.">
          SIGN IN TO GO LIVE
        </Link>
      ) : null}
    </div>
  );
}
