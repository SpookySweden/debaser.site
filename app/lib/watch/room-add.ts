import { isQueueableWebLink, watchLinkForItem } from '../web/bridges';
import type { WebItem } from '../web/types';
import { isBarAudioPlatform, playsInBar } from '../web/web-audio';
import { loadWebItem } from '../web/web-track-lookup';
import { screenIsBlank } from './blank-screen';
import { OWN_QUEUE_FULL, OWN_QUEUE_MAX } from './own-room';
import { ownRoomState } from './own-room-client';
import { soloRefusal } from './own-screen';
import { repositoryFor } from './repository';
import { nextQueuePosition, queueRights, upcoming } from './rules';
import { songLink } from './songs';
import type { WatchLink, WatchRoomRead } from './types';
import { applyLocalChange } from './use-watch-room';

/**
 * ADD to a room's queue, as the queue search does it: moved out of `StreamQueueWindow.tsx` so an UP NEXT card's key
 * does exactly the same (SPEC-up-next.md: "picking a card does what ADD does in the queue search today").
 *
 * With a crown a `straight` add, or any add to a blank screen, goes into the queue; anybody else's goes onto their own
 * list. A failure throws with words fit to show.
 */

/** What an add says: QUEUED when a crown put it straight into the queue, ADDED when it went onto the adder's list. */
export type AddedWords = 'QUEUED' | 'ADDED';

export type AddContext = { read: WatchRoomRead; userId: string | null; live: boolean };

export const CANT_PLAY_IN_A_ROOM = "THIS ONE CAN'T PLAY IN A ROOM.";

/**
 * Your own room is written to its store before something is added to it here: after END ROOM or a hand-on (and for a new
 * account) it is only in this browser until the next thing plays, and an add to a room the store does not hold is refused
 * (found by drive-own-room.cjs, list 3: "THE STREAM HAS ENDED." on [ + ADD ] after END ROOM). Any other room: nothing.
 */
async function ownRoomWritten(roomId: string): Promise<void> {
  const session = ownRoomState().session;
  if (session === null || session.id() !== roomId || session.isMade()) return;
  if (!(await session.ensureMade())) throw new Error('YOUR ROOM COULD NOT BE SAVED. TRY AGAIN.');
}

/**
 * Whether an add goes straight into the queue: a crown's `straight` key, or any add in your own room, or to a blank screen (and only for somebody who may arrange
 * the queue). The window's words ("[ + ADD ] puts it ...") and the add itself read this one rule, so what the key says it does is what it does.
 */
export function addGoesToQueue(read: AddContext['read'], arrange: boolean, straight: boolean): boolean {
  return (straight || read.room.origin === 'music' || screenIsBlank(read.room, read.queue)) && arrange;
}

/** One add: onto your own list, or (`straight`, a crown's key) into the queue. Drawn at once; null signed out. */
export async function putInRoom({ read, userId, live }: AddContext, what: { mediaItemId: string } | { link: WatchLink }, straight: boolean): Promise<AddedWords | null> {
  if (userId === null) return null;
  const roomId = read.room.id;
  /** Somebody's own room, with only them in it: it holds 200 things at most, and only what can play without a live room. */
  const ownRoom = read.room.origin === 'music';
  const rights = queueRights(read.room, read.crowns, userId, live);
  if (ownRoom) {
    if (upcoming(read.queue).length >= OWN_QUEUE_MAX) throw new Error(OWN_QUEUE_FULL);
    const refusal = 'link' in what ? soloRefusal(what.link) : null;
    if (refusal !== null) throw new Error(refusal);
  }
  // A blank screen (the three keys) takes what is added straight into the queue, so it starts at once (Luke, 2026-11-16:
  // "it plays, no skip needed first"). Only for somebody who may arrange the queue: anybody else's still waits for a crown.
  const inQueue = addGoesToQueue(read, rights.arrange, straight);
  await ownRoomWritten(roomId);
  // A visitor's own room lives in their browser (SPEC-rooms-queues.md); every other room is the site's.
  const entry = await repositoryFor(roomId).addToQueue({ roomId, addedBy: userId, position: nextQueuePosition(read.queue), inQueue, ...what });
  applyLocalChange(roomId, { kind: 'entry', entry });
  return inQueue ? 'QUEUED' : 'ADDED';
}

/** A series' episodes as one block: onto your own list, or (`straight`) into the queue. Null signed out. */
export async function putSeriesInRoom({ read, userId, live }: AddContext, title: string, links: WatchLink[], straight: boolean): Promise<AddedWords | null> {
  if (userId === null || links.length === 0) return null;
  const roomId = read.room.id;
  const ownRoom = read.room.origin === 'music';
  const rights = queueRights(read.room, read.crowns, userId, live);
  if (ownRoom) {
    if (upcoming(read.queue).length + links.length > OWN_QUEUE_MAX) throw new Error(OWN_QUEUE_FULL);
    const refusal = links.map(soloRefusal).find((reason) => reason !== null) ?? null;
    if (refusal !== null) throw new Error(refusal);
  }
  const inQueue = addGoesToQueue(read, rights.arrange, straight);
  await ownRoomWritten(roomId);
  const entries = await repositoryFor(roomId).addSeriesToQueue({ roomId, addedBy: userId, position: nextQueuePosition(read.queue), inQueue, seriesTitle: title, links });
  for (const entry of entries) applyLocalChange(roomId, { kind: 'entry', entry });
  return inQueue ? 'QUEUED' : 'ADDED';
}

/** A WEB item: sound the music bar streams as one song row or a block of files, anything else as the link that plays it. */
export async function putWebItem(context: AddContext, item: WebItem, straight: boolean): Promise<AddedWords | null> {
  if (playsInBar(item)) {
    if (!isBarAudioPlatform(item.platform)) return null;
    const tracks = await loadWebItem(item.platform, item.externalId);
    if (tracks === null || tracks.length === 0) throw new Error(CANT_PLAY_IN_A_ROOM);
    return tracks.length === 1 ? putInRoom(context, { link: songLink(tracks[0]) }, straight) : putSeriesInRoom(context, item.title, tracks.map(songLink), straight);
  }
  const link = watchLinkForItem(item);
  if (link === null || !isQueueableWebLink(link)) throw new Error(CANT_PLAY_IN_A_ROOM);
  return putInRoom(context, { link }, straight);
}
