'use client';

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { decideCarry, SAYS, UNDO_MS, type CarryFrom, type CarryTo, type RoomStanding } from '../lib/ui/bar-carry';
import { carryNote, noteCarry, registerCarrier, SAYS_MS, subscribeToCarryNote, takeUndo } from '../lib/ui/bar-carry-store';
import { PLATE_HARDWARE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { putInRoom } from '../lib/watch/room-add';
import { repositoryFor } from '../lib/watch/repository';
import { currentEntry, hostPosition, queueRights, roomIsLive } from '../lib/watch/rules';
import { isSongLink, songLink, trackForSong } from '../lib/watch/songs';
import type { WatchLink, WatchRoomRead } from '../lib/watch/types';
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

const BAR = { origin: 'shelf', where: 'PERSONAL BAR', href: '' } as const;

type Now = { link: WatchLink; at: number | null };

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
      registerCarrier(async (from: CarryFrom, to: CarryTo) => {
        const { player: p, userId, roomId } = latest.current;
        const read: WatchRoomRead | null = roomId === null ? null : await repositoryFor(roomId).readRoom(roomId).catch(() => null);
        const entry = read === null ? undefined : currentEntry(read);
        const roomNow: Now | null = read !== null && entry?.link ? { link: entry.link, at: Math.floor(hostPosition(read.room, Date.now())) } : null;
        const track = p.track;
        const personalAt = Math.floor(p.audioElement()?.currentTime ?? 0);
        const personalNow: Now | null = track === undefined ? null : { link: songLink(track), at: personalAt };
        const live = read !== null && roomIsLive(read.room, Date.now());
        // Your own room, which you run; anybody else's, by the crown they hold. A crown's swap in somebody else's room is not carried out here
        // (their transport is theirs): it takes the room's queue path below.
        const ownRoom = read !== null && read.room.origin === 'music' && read.room.hostId === userId;
        const standing: RoomStanding = ownRoom ? 'runs' : 'member';
        const crownMayQueue = read !== null && queueRights(read.room, read.crowns, userId, live).arrange;
        const carried = from === 'personal' ? personalNow : roomNow;
        const decision = decideCarry({
          from,
          to,
          standing,
          signedIn: userId !== null,
          roomOn: roomNow !== null,
          personalOn: personalNow !== null,
          others: false,
          // What it goes to can play it, and a swap needs the other way round too: the personal bar plays sound only (video: step 5).
          playable: from === 'personal' ? personalNow !== null && (roomNow === null || standing !== 'runs' || isSongLink(roomNow.link)) : roomNow !== null && isSongLink(roomNow.link),
          otherBarUp: true,
        });
        const say = (words: string, undo: (() => void) | null, bar: 'room' | 'personal' = 'room') => noteCarry({ says: words, bar, undo }, undo === null ? SAYS_MS : UNDO_MS);

        if (decision.action === 'nothing' || decision.action === 'prompt') return;
        if (decision.action === 'login' || decision.action === 'cannot') {
          say(decision.says, null);
          return;
        }
        // A room gone LIVE (public), or one that is not yours, is bound to the player (`p.room`): the room's (the personal half's play would put songs into it, or take a guest out of it), so a live room only takes
        // a song into its queue; its own song stays. Nobody but the one who runs a room moves or swaps its screen.
        if (p.room !== null && (standing === 'member' || read?.room.isPublic === true) && (decision.action === 'swap' || decision.action === 'move' || decision.action === 'copy' || (decision.action === 'queue-back' && from === 'room'))) {
          if (from === 'personal' && personalNow !== null && read !== null) {
            await putInRoom({ read, userId, live }, { link: personalNow.link }, crownMayQueue);
            say(SAYS.queued, null);
          } else say(SAYS.liveRoom, null);
          return;
        }
        if (decision.action === 'move' && standing !== 'runs') {
          say(SAYS.cannot, null);
          return;
        }
        const startInRoom = (what: Now): boolean => playInMainRoom({ link: what.link }, what.link.title, what.at) === 'room';
        // `follow: true` plays on the personal player alone: without it a room this person hosts would take the song into its own queue.
        const startPersonal = (what: Now): void => p.play(trackForSong(what.link, p.queue, null), BAR, { follow: true, ...(what.at !== null && what.at > 0 ? { at: what.at } : {}) });

        try {
          if (decision.action === 'queue-back') {
            if (read === null || carried === null) return;
            // A crown's add goes straight into the queue, anybody else's onto their own list; either way the bar says it was added.
            await putInRoom({ read, userId, live }, { link: carried.link }, crownMayQueue);
            say(SAYS.queued, null);
            return;
          }
          if (decision.action === 'move' && from === 'personal' && personalNow !== null) {
            // The room has nothing on: it moves over, and the personal bar goes on with its own queue (its song, now the room's, stops here).
            if (!startInRoom(personalNow)) throw new Error('the room did not take it');
            p.audioElement()?.pause();
            say(SAYS.moved, null);
            return;
          }
          if (decision.action === 'copy' && from === 'room' && roomNow !== null) {
            startPersonal(roomNow);
            say(SAYS.copied, null, 'personal');
            return;
          }
          if (decision.action === 'swap' && roomNow !== null && personalNow !== null) {
            // The room first (it can refuse); the personal bar only once the room has taken its part: never half a swap.
            if (!startInRoom(personalNow)) throw new Error('the room did not take it');
            startPersonal(roomNow);
            say(from === 'personal' ? SAYS.swapped : SAYS.swappedBack, () => {
              if (startInRoom(roomNow)) startPersonal(personalNow);
            });
            return;
          }
        } catch {
          say(SAYS.refused, null);
        }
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
