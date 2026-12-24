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
 * Null only for a signed-out visitor (GO LIVE needs an account, as on the desktop): the caller sends them to LOG IN.
 * Otherwise it hands back a way to call the press off (the caller left the page: no late move), and `settled` is told
 * once the press ends either way (gone to the room, or let go of: no room in the wait, refused, signed out meanwhile).
 */
export function goLiveOnPhone(go: (address: string) => void, settled: () => void): (() => void) | null {
  const now = ownRoomState();
  if (now.visitor) return null;
  let live = true;
  let off: (() => void) | null = null;
  let timer = 0;
  const end = () => {
    if (!live) return;
    live = false;
    off?.();
    off = null;
    window.clearTimeout(timer);
    settled();
  };
  const announce = () => {
    const session = ownRoomState().session;
    if (session === null) return end();
    session.ensureMade().then(
      (held) => {
        const roomId = session.id();
        if (!live) return;
        if (held && roomId !== null) {
          returnGoLiveAsk(roomId);
          go(phoneRoomAddress(roomId));
        }
        end();
      },
      () => end(),
    );
  };
  if (now.session !== null && now.roomId !== null) {
    announce();
  } else {
    timer = window.setTimeout(end, ROOM_WAIT_MS);
    off = subscribeToOwnRoom(() => {
      const own = ownRoomState();
      if (own.visitor) end();
      else if (own.session !== null && own.roomId !== null && off !== null) {
        off();
        off = null;
        announce();
      }
    });
  }
  return () => {
    // Called off before it ended: nothing more is done and nobody is told (the caller is gone).
    live = false;
    off?.();
    off = null;
    window.clearTimeout(timer);
  };
}
