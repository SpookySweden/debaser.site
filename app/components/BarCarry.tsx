'use client';

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import type { CarryFrom, CarryTo } from '../lib/ui/bar-carry';
import { stopFollowing } from '../lib/audio/follow';
import { carryOut } from '../lib/ui/bar-carry-run';
import { carryNote, registerCarrier, subscribeToCarryNote, takeUndo } from '../lib/ui/bar-carry-store';
import { PLATE_HARDWARE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { putInRoom } from '../lib/watch/room-add';
import { repositoryFor } from '../lib/watch/repository';
import { subscribeToWatchWindow, watchWindowServerState, watchWindowState } from '../lib/watch/watch-window';
import { useAuth } from './AuthProvider';
import { useMusicPlayer } from './MusicPlayerProvider';

/**
 * MEDIA BETWEEN THE BARS (SPEC-player-bars.md, step 4): carries a thing from one bar to the other by the rules of the SPEC's table
 * (`lib/ui/bar-carry.ts` decides, this carries out) and shows what the bar says afterwards, with UNDO for 8 seconds after a swap.
 *
 * It does nothing a key does not already do: the room's PLAY is `playInMainRoom` (your own room, from a second), the room's queue is
 * `putInRoom` (a crown's goes straight in, anybody else's onto their own list), the personal bar's is the player's `play`. A room
 * that refuses leaves both bars as they were: the steps that can fail come first, and the personal bar is only touched once the
 * room has taken its part.
 */

export default function BarCarry() {
  const player = useMusicPlayer();
  const { user } = useAuth();
  const watch = useSyncExternalStore(subscribeToWatchWindow, watchWindowState, watchWindowServerState);
  const note = useSyncExternalStore(subscribeToCarryNote, carryNote, carryNote);
  const latest = useRef({ player, userId: user?.id ?? null, roomId: watch.open && watch.focus?.kind === 'room' ? watch.focus.roomId : null });
  useLayoutEffect(() => {
    latest.current = { player, userId: user?.id ?? null, roomId: watch.open && watch.focus?.kind === 'room' ? watch.focus.roomId : null };
  });

  useEffect(
    () =>
      registerCarrier((from: CarryFrom, to: CarryTo) => {
        const { player: p, userId, roomId } = latest.current;
        return carryOut(from, to, {
          player: p,
          userId,
          roomId,
          latest: () => ({ player: latest.current.player, roomId: latest.current.roomId }),
          stopFollowing,
          readRoom: (id) => repositoryFor(id).readRoom(id),
          playInMainRoom,
          putInRoom,
        });
      }),
    [],
  );

  if (note === null) return null;
  return (
    <div
      role="status"
      data-bar-carry-note={note.bar}
      className="fixed bottom-[var(--bottom-bar,0px)] z-50 mb-1 flex items-center gap-2 border-line border-ink bg-paper px-2 py-1 font-mono text-label text-ink"
      style={note.bar === 'room' ? { right: 8 } : { left: 8 }}
    >
      <span>{note.says}</span>
      {note.undo !== null ? (
        <button type="button" onClick={takeUndo} className={PLATE_HARDWARE} data-bar-undo {...explain('Puts both bars back as they were before the swap.', 'It stays for 8 seconds after a swap.')}>
          UNDO
        </button>
      ) : null}
    </div>
  );
}
