'use client';

import Link from 'next/link';
import PhoneRoom from '../phone/rooms/PhoneRoom';
import { useSeat } from '../phone/rooms/seat/use-seat';
import { useOwnRoom } from './DiscFace';

/**
 * The reader's own room (docs/disc.md, ROOM): the phone's room screen on it, once the room has been found or started (the
 * keeper in the root layout does that, as on every page). Until then it says so, with the way to MEDIA, where a video is
 * put on.
 */
export default function DiscMyRoom() {
  const own = useOwnRoom();
  const seated = useSeat();
  // One's own room is never left, only turned away from (it plays on): no LEAVE key.
  if (own.roomId !== null && seated) return <PhoneRoom roomId={own.roomId} />;
  if (own.roomId !== null)
    return (
      <div className="disc-my-room">
        <PhoneRoom roomId={own.roomId} />
      </div>
    );
  return (
    <div>
      <p className="disc-big">YOUR ROOM IS EMPTY</p>
      <p className="disc-line">Put a video or a song on and it plays here. Friends can join and watch with you.</p>
      <Link href="/m/media?type=video" className="phone-key phone-key-main" data-explain="Opens MEDIA on videos, to put one on in your room.">
        FIND SOMETHING TO WATCH
      </Link>
    </div>
  );
}
