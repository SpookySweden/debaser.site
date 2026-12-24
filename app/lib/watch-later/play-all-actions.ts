'use client';

import { playInMainRoom } from '../watch/main-room-play';
import { ownRoomState } from '../watch/own-room-client';
import { addToMyQueue, NO_ROOM_YET, refuseIfOwnRoomIsShared } from '../watch/my-queue';
import { soloRefusal } from '../watch/own-screen';
import type { WatchLink } from '../watch/types';
import type { LaterThing } from './later';
import { allSaid, ASKED_FIRST, playables } from './play-all';

/**
 * PLAY ALL and QUEUE ALL (WatchLaterShelf.tsx), through the site's own calls and to YOUR OWN queue only: the PERSONAL SCREEN's switch
 * (`ownOnly`, my-queue.ts), so nothing here reaches a room other people hear, whatever room you are in, and nothing at all while your
 * own room is open to others (it says so and adds nothing). Each returns the words to show.
 */

/** Every playable line onto the end of your own queue, in the list's order. */
export async function queueAll(things: readonly LaterThing[], userId: string | null): Promise<string> {
  const { playable, left } = playables(things, soloRefusal);
  if (playable.length === 0) return 'NOTHING ON THE LIST CAN BE QUEUED HERE.';
  try {
    await refuseIfOwnRoomIsShared();
  } catch (failure) {
    return failure instanceof Error ? failure.message : 'YOUR ROOM COULD NOT BE CHECKED, SO NOTHING WAS ADDED.';
  }
  let added = 0;
  let refusal: string | null = null;
  for (const { link, title } of playable) {
    try {
      await addToMyQueue({ title, link }, userId, { ownOnly: true, checked: true });
      added += 1;
    } catch (failure) {
      refusal = failure instanceof Error ? failure.message : 'IT COULD NOT BE QUEUED.';
      break;
    }
  }
  return allSaid('queued', added, left, refusal);
}

/** PLAY ALL on WATCH LATER: what of the list your own room can play, in the list's order. */
export async function playAll(things: readonly LaterThing[]): Promise<string> {
  const { playable, left } = playables(things, soloRefusal);
  return playInOrder(playable, left);
}

/**
 * The first now in your own room, the rest next in your own queue, in this order (the way HISTORY's PLAY FROM HERE does
 * it). `left` is how many of the list could not be played here. CYCLICAL OMEGA's reference shelf plays through this too.
 */
export async function playInOrder(playable: readonly { link: WatchLink; title: string }[], left = 0): Promise<string> {
  const [first, ...rest] = playable;
  if (first === undefined) return 'NOTHING ON THE LIST CAN BE PLAYED HERE.';
  try {
    await refuseIfOwnRoomIsShared();
  } catch (failure) {
    return failure instanceof Error ? failure.message : 'YOUR ROOM COULD NOT BE CHECKED, SO NOTHING WAS PLAYED.';
  }
  const session = ownRoomState().session;
  if (session === null) return NO_ROOM_YET;
  // The first goes on in your own room (if you are in somebody else's, it asks first, as every PLAY does).
  const started = playInMainRoom({ link: first.link }, first.title);
  if (started === 'none') return NO_ROOM_YET;
  // In somebody else's room it asked first: the rest waits for the answer, in nobody's queue.
  if (started === 'ask') return ASKED_FIRST;
  let count = 1;
  let refusal: string | null = null;
  for (const { link } of [...rest].reverse()) {
    try {
      session.enqueue(link, 'next');
      count += 1;
    } catch (failure) {
      refusal = failure instanceof Error ? failure.message : 'IT COULD NOT BE QUEUED.';
    }
  }
  return allSaid('playing', count, left, count === rest.length + 1 ? null : refusal);
}
