'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { closeFloating } from '../../../lib/ui/floating-player';
import { useNow } from '../../../lib/ui/use-now';
import { ownRoomState, subscribeToOwnRoom, type OwnRoomNow } from '../../../lib/watch/own-room-client';
import { getWatchRepository } from '../../../lib/watch/repository';
import { roomIsLive, roomShownName } from '../../../lib/watch/rules';
import { askToSaveCanvas } from '../../../lib/watch/use-room-canvas';
import { applyLocalChange, useWatchRoom } from '../../../lib/watch/use-watch-room';
import { leaveTo, setLeaveGuard, stayLeaveGuard } from '../../../lib/phone/leave-guard';
import { phoneStreamAddress } from '../../../lib/phone/rooms';
import RoomDoor from '../../RoomDoor';
import WatchRoom from '../../WatchRoom';
import { useRoomIdentity } from '../../use-room-identity';
import { PhoneTitleLine } from '../PhoneScreen';
import RoomSeat from './seat/RoomSeat';
import { LeaveWord } from './seat/RoomSheet';
import { SeatLeave, useSeat } from './seat/use-seat';

const NO_OWN_ROOM: OwnRoomNow = { session: null, roomId: null, hostId: null, visitor: false, waiting: false };
const noOwnRoom = () => NO_OWN_ROOM;

/**
 * A room on the phone (SPEC-android-app.md, step 6; android-step6-plan.md). The desktop's own room is mounted, not copied:
 * `WatchRoom` (sync, presence, chat, the queue's crowns, moderation) and `RoomDoor` (a room that asks for a name or a
 * password first), so a rule the WATCH lane changes changes here too. What the desktop's room WINDOW does around it
 * (WatchWindow.tsx `RoomWindow`: reading the room, entering it, being taken out of it, the leave question) is done here
 * the same way, without the window: the room fills the screen under its title line and the room's own columns stack
 * below 640 px wide. On the record the same room is laid out as the phone's own, the seat (`seat/RoomSeat.tsx`). The phone
 * never opens the desktop's room window (`openWatch`): JOIN is this address.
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
  // A visitor's own room is this browser's alone, and known only once the keeper has found it (MusicRoomKeeper.tsx). A
  // screen that read before then asked the site, was told there is no such room, and would say so for good: read again.
  useEffect(() => {
    if (visitorHost !== null && read === null) applyLocalChange(roomId, { kind: 'refresh' });
  }, [visitorHost, read, roomId]);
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

  /** Where the host was going when they were asked (a thumb-bar key, a link, back); none for LEAVE, which goes to STREAM. */
  const onward = useRef<(() => void) | null>(null);
  const asking = useRef(false);
  // The room says it was left once per leaving: END STREAM ends the stream, and the room's close then says so a second
  // time (the stream is no longer live), which would send the phone to STREAM over the screen it was going to.
  const gone = useRef<string | null>(null);
  const left = () => {
    if (gone.current === roomId) return;
    gone.current = roomId;
    const go = onward.current;
    onward.current = null;
    asking.current = false;
    if (go !== null) go();
    else leaveTo(router, phoneStreamAddress());
  };
  const stay = () => {
    onward.current = null;
    asking.current = false;
    setClosing(false);
    stayLeaveGuard();
  };

  // R1202-03: a live stream's host who walks away by any other way than LEAVE is asked the same question
  // (app/lib/phone/leave-guard.ts). Set only while there is a question to ask; cleared on every way out: this screen
  // goes, the stream ends, hosting passes on, or you sign out (selfId goes). A second way out while the question is up
  // only changes where leaving goes.
  const guarding = readable && live && !removed && !mainRoom && selfId !== null && read.room.hostId === selfId && read.room.origin !== 'music';
  useEffect(() => {
    if (!guarding) return;
    return setLeaveGuard((go) => {
      onward.current = go;
      if (asking.current) return;
      asking.current = true;
      // Asked even if the canvas question fails: a guard stuck before its question would hold every link.
      void askToSaveCanvas(roomId)
        .catch(() => undefined)
        .then(() => setClosing(true));
    }, router);
  }, [guarding, roomId, router]);

  /**
   * LEAVE, as the window's close key: your own main room is not left by closing (it plays on, as the window folds); a room you
   * were taken out of is simply left; anybody else is asked about an unsaved canvas, and a live room's host is asked who hosts next.
   */
  const leave = () => {
    onward.current = null;
    if (mainRoom && readable && read.room.endedAt === null && read.room.hostId === selfId) return left();
    if (removed) return left();
    void askToSaveCanvas(roomId).then(() => (readable && live ? setClosing(true) : left()));
  };

  const seated = useSeat();
  if (seated) {
    // One's own room is never left, only turned away from (it plays on).
    const out = mainRoom ? null : leave;
    return (
      <SeatLeave.Provider value={out}>
        {out === null ? null : <LeaveWord onLeave={out} />}
        {readable && !removed ? (
          <WatchRoom read={read} closing={closing} onStay={stay} onLeft={left} pictureFloats={false} pictureHidden={false} onFloatPicture={() => undefined} Seat={RoomSeat} />
        ) : (
          <div className="rt-room rt-wait" data-phone-room={roomId}>
            {read === null ? <RoomDoor roomId={roomId} /> : removed ? <p data-room-door="removed">You were put out of this room.</p> : error !== null ? <p role="alert">{error}</p> : <p role="status">Reading the room...</p>}
          </div>
        )}
      </SeatLeave.Provider>
    );
  }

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
          <WatchRoom read={read} closing={closing} onStay={stay} onLeft={left} pictureFloats={false} pictureHidden={false} onFloatPicture={() => undefined} />
        </div>
      )}
    </main>
  );
}
