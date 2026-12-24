'use client';

/**
 * What SEARCH's PREVIEW and its Q and L keys can do with a result (SPEC-search-everything.md: OPEN, QUEUE, WATCH LATER): the
 * same queue and the same WATCH LATER as MEDIA's rows, on the same checked addresses. A key that can't apply isn't drawn.
 */
import type { WebStreamItem } from '../web/dedupe';
import { isQueueableWebLink, watchLinkForItem } from '../web/bridges';
import { rowAddresses } from '../web/row-addresses';
import { pictureLink } from '../watch/pictures';
import { addToMyQueue, queueIsALiveRoom } from '../watch/my-queue';
import type { WatchLink } from '../watch/types';
import { laterAddress, thingOfItem } from '../watch-later/later';
import { saveLater, takeLater, type LaterState } from '../watch-later/store';

/** What a key did, in words; `fault`: it did not happen. */
export type Said = { words: string; fault: boolean };
const done = (words: string): Said => ({ words, fault: false });
const failed = (words: string): Said => ({ words, fault: true });

/** The link a room would queue for this result, or null: a video, sound or picture with an address it can play. */
export function queueLink(item: WebStreamItem): WatchLink | null {
  const link = watchLinkForItem(item);
  if (link !== null && isQueueableWebLink(link)) return link;
  const picture = item.kind === 'image' ? rowAddresses(item).thumb : null;
  return picture === null ? null : pictureLink(picture, item.title, item.creator);
}

/** Adds it to the reader's queue; the answer is the words to say. */
export async function queueResult(item: WebStreamItem, userId: string | null): Promise<Said> {
  const link = queueLink(item);
  if (link === null) return failed('THIS ONE CAN’T GO IN A QUEUE.');
  try {
    const added = await addToMyQueue({ title: link.title, link, webRef: item.id }, userId);
    return done(added.as === 'listed' ? 'ON YOUR LIST IN THE ROOM ✓' : added.where === 'room' && queueIsALiveRoom() ? 'IN THE ROOM’S QUEUE ✓' : 'IN YOUR QUEUE ✓');
  } catch (failure) {
    return failed(failure instanceof Error ? failure.message : 'SOMETHING WENT WRONG.');
  }
}

/** Saves it to WATCH LATER, or takes it off when it is there; the answer is the words to say. */
export async function laterResult(item: WebStreamItem, me: string | null, later: LaterState): Promise<Said> {
  if (me === null) return failed('SIGN IN TO KEEP A WATCH LATER.');
  const { link, thumb } = rowAddresses(item);
  const address = laterAddress(link);
  const thing = address === null ? null : thingOfItem(item, link, thumb, Date.now());
  if (address === null || thing === null) return failed('THIS ONE HAS NO ADDRESS TO COME BACK TO.');
  // Until the list is read nobody knows whether it is on it.
  if (later.status === 'idle' || later.status === 'reading') return failed('YOUR WATCH LATER IS STILL BEING READ. TRY AGAIN.');
  if (later.things.some((kept) => kept.address === address)) return (await takeLater(me, address)) ? done('TAKEN OUT OF WATCH LATER.') : failed('COULD NOT TAKE IT OUT. TRY AGAIN.');
  const as = await saveLater(me, thing);
  return as === 'saved' ? done('SAVED TO WATCH LATER ✓') : failed(as === 'full' ? 'YOUR WATCH LATER IS FULL (10,000).' : 'COULD NOT SAVE IT. TRY AGAIN.');
}
