import { ownRoomState } from './own-room-client';

export const OWN_ROOM_NOT_SAVED = 'YOUR ROOM COULD NOT BE SAVED. TRY AGAIN.';

/**
 * Your own room is only in this browser until something needs it (own-room.ts): for a new account, after END ROOM and after a
 * hand-on. Whatever is written to a room by its id asks here first. The room is then in the database, and the answer is the id to
 * write to: another one when another of your devices had made your room meanwhile. Any other room is its own id, at once.
 *
 * Without this, adding to your room and GO LIVE were refused as if it were somebody else's (2 January 2027): there was no such room.
 */
export async function ownRoomWritten(roomId: string): Promise<string> {
  const session = ownRoomState().session;
  if (session === null || session.id() !== roomId) return roomId;
  // Made, but its writes may still be on their way.
  if (session.isMade()) {
    if (session.pending() > 0) await session.saved();
  } else if (!(await session.ensureMade())) throw new Error(OWN_ROOM_NOT_SAVED);
  return session.id() ?? roomId;
}
