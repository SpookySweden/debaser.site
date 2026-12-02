'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { goLiveOnPhone } from '../../../lib/phone/go-live';
import { phoneRoomAddress } from '../../../lib/phone/rooms';
import { showMusicOnBar } from '../../../lib/watch/stream-bar';
import { useAuth } from '../../AuthProvider';
import { useLiveStreams, usePrivateRoomLines } from '../../CytubeLiveStreams';

/**
 * STREAM on the phone (SPEC-android-app.md, step 6): the live rooms as cards, one column. The very list the desktop's
 * STREAM page reads (`useLiveStreams`: `useLiveRooms` and `listedRooms`, blocked hosts dropped; `usePrivateRoomLines`),
 * so a room shows on both or on neither, in the same order. JOIN goes to the room's own phone address; a music room also
 * turns the music bar to it, as the desktop's JOIN does (`enterRoom` without its window).
 */
export default function PhoneStream() {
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
    <div className="phone-stream" data-phone-stream>
      {status === 'anonymous' ? (
        <p className="phone-stream-note" data-phone-stream-visitor>
          <Link href="/m/account" className="phone-key" data-explain="Goes to the account page to sign in. Needed to go live; you can join a room without one.">
            LOG IN
          </Link>{' '}
          TO GO LIVE. YOU CAN JOIN A ROOM WITHOUT AN ACCOUNT.
        </p>
      ) : null}
      {status === 'signed-in' ? (
        <div className="phone-stream-keys">
          <button
            type="button"
            className="phone-key phone-key-main"
            onClick={goLive}
            disabled={going}
            data-phone-go-live
            data-explain="Opens your own room on WHO CAN JOIN, to go live in it. Whatever plays there now plays on."
          >
            {going ? 'OPENING YOUR ROOM...' : 'GO LIVE'}
          </button>
        </div>
      ) : null}
      {rooms === null ? (
        <p className="phone-stream-note" role="status">
          READING THE ROOMS...
        </p>
      ) : rooms.length === 0 && privateRooms.length === 0 ? (
        <p className="phone-stream-note" data-phone-stream-empty>
          NOBODY IS LIVE.
        </p>
      ) : (
        <ul className="phone-stream-list">
          {rooms.map((room) => (
            <li key={room.roomId} className="phone-stream-card" data-phone-stream-room={room.roomId}>
              <p className="phone-stream-facts">
                <strong className="phone-stream-live">LIVE</strong> · {room.kind === 'music' ? 'MUSIC' : 'STREAM'} · {room.hostName.toUpperCase()}
              </p>
              {room.name ? <p className="phone-stream-name">{room.name}</p> : null}
              <p className="phone-stream-title">{room.title.length > 0 ? room.title : 'NOTHING ON YET'}</p>
              <div className="phone-stream-keys">
                <Link
                  href={phoneRoomAddress(room.roomId)}
                  className="phone-key phone-key-main"
                  onClick={() => {
                    if (room.kind === 'music') showMusicOnBar(room.roomId);
                  }}
                  aria-label={`Join ${room.hostName}'s room`}
                  data-phone-stream-join
                  data-explain={room.kind === 'music' ? 'Joins this room to listen along. Its music plays from the bar at the foot of the screen.' : 'Joins this room to watch along, full screen, with its chat.'}
                >
                  JOIN
                </Link>
              </div>
            </li>
          ))}
          {/* As on the desktop: a private room shows its counts and no key; its link is the way in. */}
          {privateRooms.map((line, index) => (
            <li key={`private-${index}`} className="phone-stream-card" data-phone-stream-private>
              <p className="phone-stream-facts">
                <strong className="phone-stream-live">LIVE</strong> · PRIVATE ROOM · {line.joined} JOINED
              </p>
              <p className="phone-stream-title">
                {line.messages} MESSAGES · {line.strokes} STROKES
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
