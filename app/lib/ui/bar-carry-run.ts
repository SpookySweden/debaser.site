import type { AudioTrack } from '../audio/tracks';
import { currentEntry, hostPosition, queueRights, roomIsLive } from '../watch/rules';
import { isSongLink, songLink, trackForSong } from '../watch/songs';
import type { WatchLink, WatchRoomRead } from '../watch/types';
import { decideCarry, SAYS, UNDO_MS, type CarryFrom, type CarryTo, type RoomStanding } from './bar-carry';
import { noteCarry, SAYS_MS } from './bar-carry-store';

/**
 * MEDIA BETWEEN THE BARS, carried out (SPEC-player-bars.md, step 4): `BarCarry.tsx` hands this the player, the person and the room as they
 * are, and the calls the site's own keys make (`playInMainRoom`, `putInRoom`, the room read), so a check can hand it stand-ins and see
 * which of them were called. Nothing here reaches for a store or a component of its own.
 *
 * The rule a LIVE room rests on: a room gone public, or one that is not yours, is bound to the player (`player.room`), and the player's
 * `play` then belongs to the room (a host's puts the song into the room, a guest's leaves it). So nothing carried touches the player
 * while such a room is bound: your song goes to its queue, or the bar says the room is live.
 */

const BAR = { origin: 'shelf', where: 'PERSONAL BAR', href: '' } as const;

type Now = { link: WatchLink; at: number | null };

/** The part of the music player a carry reads and uses. */
export type CarryPlayer = {
  track: AudioTrack | undefined;
  /** Non-null while the player is bound to a room. */
  room: unknown;
  queue: AudioTrack[];
  play: (track: AudioTrack, origin?: { origin: 'shelf'; where: string; href: string }, start?: { at?: number; follow?: boolean }) => void;
  audioElement: () => { currentTime: number; pause: () => void } | null;
};

export type CarryEnv = {
  player: CarryPlayer;
  userId: string | null;
  roomId: string | null;
  readRoom: (roomId: string) => Promise<WatchRoomRead | null>;
  playInMainRoom: (room: { link: WatchLink }, title: string, at: number | null) => 'room' | 'ask' | string;
  putInRoom: (ctx: { read: WatchRoomRead; userId: string | null; live: boolean }, what: { link: WatchLink }, crownMayQueue: boolean) => Promise<unknown>;
};

export async function carryOut(from: CarryFrom, to: CarryTo, env: CarryEnv): Promise<void> {
  const { player: p, userId, roomId } = env;
  const read: WatchRoomRead | null = roomId === null ? null : await env.readRoom(roomId).catch(() => null);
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
  // A room gone LIVE (public), or one that is not yours, is bound to the player (`p.room`): see the rule at the top.
  if (p.room !== null && (standing === 'member' || read?.room.isPublic === true) && (decision.action === 'swap' || decision.action === 'move' || decision.action === 'copy' || (decision.action === 'queue-back' && from === 'room'))) {
    if (from === 'personal' && personalNow !== null && read !== null) {
      await env.putInRoom({ read, userId, live }, { link: personalNow.link }, crownMayQueue);
      say(SAYS.queued, null);
    } else say(SAYS.liveRoom, null);
    return;
  }
  if (decision.action === 'move' && standing !== 'runs') {
    say(SAYS.cannot, null);
    return;
  }
  const startInRoom = (what: Now): boolean => env.playInMainRoom({ link: what.link }, what.link.title, what.at) === 'room';
  // `follow: true` plays on the personal player alone: without it a room this person hosts would take the song into its own queue.
  const startPersonal = (what: Now): void => p.play(trackForSong(what.link, p.queue, null), BAR, { follow: true, ...(what.at !== null && what.at > 0 ? { at: what.at } : {}) });

  try {
    if (decision.action === 'queue-back') {
      if (read === null || carried === null) return;
      // A crown's add goes straight into the queue, anybody else's onto their own list; either way the bar says it was added.
      await env.putInRoom({ read, userId, live }, { link: carried.link }, crownMayQueue);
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
}
