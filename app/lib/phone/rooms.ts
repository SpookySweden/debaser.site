import { PHONE_ROOT } from './paths';

/**
 * The phone's room addresses (SPEC-android-app.md, step 6). Pure, so a check can hold them. JOIN on the phone is a plain
 * move to the room's own address, never the desktop's room window (`openWatch`, android-step6-plan.md seam 1).
 */

/** STREAM's list of live rooms on the phone. */
export const phoneStreamAddress = (): string => `${PHONE_ROOT}/stream`;

/** One room, full screen, on the phone. */
export const phoneRoomAddress = (roomId: string): string => `${PHONE_ROOT}/room/${encodeURIComponent(roomId)}`;

/**
 * Where a room's own link (`/forum?join=<secret>`) lands on the phone: a room screen whose id is this word, which no room's is.
 * It asks for the room, then goes to the room's own address, so the secret does not stay in the phone's.
 */
export const JOIN_ROOM_ID = 'join';
export const phoneJoinAddress = (secret: string): string => `${phoneRoomAddress(JOIN_ROOM_ID)}?join=${encodeURIComponent(secret)}`;

/** The room id in a phone room address, or null. */
export function roomIdFromPhonePath(pathname: string): string | null {
  const found = /^\/m\/room\/([^/?#]+)$/.exec(pathname);
  if (found === null) return null;
  try {
    return decodeURIComponent(found[1]);
  } catch {
    return null;
  }
}
