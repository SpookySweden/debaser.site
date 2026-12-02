'use client';

import { returnGoLiveAsk } from '../watch/main-room-play';
import { ownRoomState, subscribeToOwnRoom } from '../watch/own-room-client';
import { phoneRoomAddress } from './rooms';

/** Not read in this long (offline): the press is let go of, and the next one asks again (main-room-play.ts's own wait). */
const ROOM_WAIT_MS = 30000;

/**
 * GO LIVE on the phone (SPEC-android-app.md, step 6, commit c). The desktop's GO LIVE announces the room you are already in:
 * it opens your main room's window on WHO CAN JOIN (`goLiveInMainRoom`, main-room-play.ts). The phone does the same without
 * the window (it never calls `openWatch`, android-step6-plan.md): it waits for your main room as the desktop does, makes
 * sure it is saved (`ensureMade`), leaves the room the same WHO CAN JOIN ask the desktop's window takes (`returnGoLiveAsk`;
 * `WatchRoom` takes it as it is drawn), and goes to the room's own phone address.
 *
 * False only for a signed-out visitor (GO LIVE needs an account, as on the desktop): the caller sends them to LOG IN.
 */
export function goLiveOnPhone(go: (address: string) => void): boolean {
  const now = ownRoomState();
  if (now.visitor) return false;
  const announce = () => {
    const own = ownRoomState();
    const session = own.session;
    if (session === null) return;
    void session.ensureMade().then((held) => {
      const roomId = session.id();
      if (!held || roomId === null) return;
      returnGoLiveAsk(roomId);
      go(phoneRoomAddress(roomId));
    });
  };
  if (now.session !== null && now.roomId !== null) {
    announce();
    return true;
  }
  let off: (() => void) | null = null;
  const timer = window.setTimeout(() => stop(), ROOM_WAIT_MS);
  const stop = () => {
    off?.();
    off = null;
    window.clearTimeout(timer);
  };
  off = subscribeToOwnRoom(() => {
    const own = ownRoomState();
    if (own.visitor) stop();
    else if (own.session !== null && own.roomId !== null) {
      stop();
      announce();
    }
  });
  return true;
}
