'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { closeFloating } from '../../../lib/ui/floating-player';
import { useNow } from '../../../lib/ui/use-now';
import { ownRoomState, subscribeToOwnRoom, type OwnRoomNow } from '../../../lib/watch/own-room-client';
import { getWatchRepository } from '../../../lib/watch/repository';
import { roomIsLive, roomShownName } from '../../../lib/watch/rules';
import { askToSaveCanvas } from '../../../lib/watch/use-room-canvas';
import { applyLocalChange, useWatchRoom } from '../../../lib/watch/use-watch-room';
import { phoneStreamAddress } from '../../../lib/phone/rooms';
import RoomDoor from '../../RoomDoor';
import WatchRoom from '../../WatchRoom';
import { useRoomIdentity } from '../../use-room-identity';
import { PhoneTitleLine } from '../PhoneScreen';

const NO_OWN_ROOM: OwnRoomNow = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };
const noOwnRoom = () => NO_OWN_ROOM;

/**
 * A room on the phone (SPEC-android-app.md, step 6; android-step6-plan.md). The desktop's own room is mounted, not copied:
 * `WatchRoom` (sync, presence, chat, the queue's crowns, moderation) and `RoomDoor` (a room that asks for a name or a
 * password first), so a rule the WATCH lane changes changes here too. What the desktop's room WINDOW does around it
 * (WatchWindow.tsx `RoomWindow`: reading the room, entering it, being taken out of it, the leave question) is done here
 * the same way, without the window: the room fills the screen under its title line and the room's own columns stack
 * below 640 px wide. The phone never opens the desktop's room window (`openWatch`): JOIN is this address.
 */
export default function PhoneRoom({ roomId }: { roomId: string }) {
  const router = useRouter();
  const { read, error } = useWatchRoom(roomId);
  const own = useSyncExternalStore(subscribeToOwnRoom, ownRoomState, noOwnRoom);
  const mainRoom = own.roomId === roomId;
  const visitorHost = own.visitor && own.roomId === roomId ? own.hostId : null;
  // Your main room plays the room itself: whatever the floating player had on gives way, so nothing plays twice (as the window does).
  useEffect(() => {
    if (mainRoom) closeFloating();
  }, [mainRoom]);
  const [closing, setClosing] = useState(false);
  const now = useNow(5000);
  const readable = read !== undefined && read !== null;
  const live = readable && roomIsLive(read.room, now);
  const userId = useRoomIdentity()?.id ?? null;
  const selfId = visitorHost ?? userId;
  const [removedFor, setRemovedFor] = useState<string | null>(null);
  const removed = removedFor === roomId;

  // As the window: somebody who can read the room and is signed in, or a guest, belongs to it from here.
  useEffect(() => {
    if (userId === null || !readable || visitorHost !== null) return;
    const repository = getWatchRepository();
    void repository.enterRoom(roomId, null).then((said) => {
      if (said === 'removed') setRemovedFor(roomId);
    });
    return repository.subscribeRoomMembers(roomId, (row) => {
      if (row.userId !== userId || row.removedAt === null) return;
      setRemovedFor(roomId);
      applyLocalChange(roomId, { kind: 'refresh' });
    });
  }, [roomId, userId, readable, visitorHost]);

  const left = () => router.push(phoneStreamAddress());
  /**
   * LEAVE, as the window's close key: your own main room is not left by closing (it plays on, as the window folds); a room you
   * were taken out of is simply left; anybody else is asked about an unsaved canvas, and a live room's host is asked who hosts next.
   */
  const leave = () => {
    if (mainRoom && readable && read.room.endedAt === null && read.room.hostId === selfId) return left();
    if (removed) return left();
    void askToSaveCanvas(roomId).then(() => (readable && live ? setClosing(true) : left()));
  };

  const title = readable ? (read.room.origin === 'music' ? 'ROOM' : `STREAM :: ${roomShownName(read.room, read.room.originalHostLabel).toUpperCase()}`) : 'STREAM';

  return (
    <main className="phone-screen phone-room" data-phone-room={roomId}>
      <PhoneTitleLine title={title} />
      <div className="phone-room-keys">
        <button
          type="button"
          className="phone-key"
          onClick={leave}
          data-phone-room-leave
          data-explain={mainRoom ? 'Goes back to STREAM. Your own room keeps playing, as it does when its window is folded on a computer.' : 'Leaves this room and goes back to STREAM. A host is asked first who hosts next.'}
        >
          LEAVE
        </button>
      </div>
      {read === undefined ? (
        error === null ? (
          <p className="phone-room-note" role="status">
            READING THE STREAM...
          </p>
        ) : (
          <p className="phone-room-note" role="alert">
            {error}
          </p>
        )
      ) : read === null ? (
        <RoomDoor roomId={roomId} />
      ) : removed ? (
        <p className="phone-room-note" data-room-door="removed">
          YOU WERE REMOVED FROM THIS STREAM.
        </p>
      ) : (
        <div className="phone-room-body">
          <WatchRoom read={read} closing={closing} onStay={() => setClosing(false)} onLeft={left} pictureFloats={false} pictureHidden={false} onFloatPicture={() => undefined} />
        </div>
      )}
    </main>
  );
}
