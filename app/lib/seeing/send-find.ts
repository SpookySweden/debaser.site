/**
 * One find sent to the room (SPEC-browser-hooked-in.md, stages 1 and 3): what the MEDIA tray's keys and the `+ ROOM` key inside a page
 * both do, so a press means the same wherever it is made. A file is proved in this browser first; a platform's own player needs no proof.
 * The answer is the words for the key that was pressed (the ADHD rules: every press answers at once, on itself).
 */
import type { TrayItem } from './media';
import type { TrayPlace } from './tray-place';
import { probeVideoLink } from '../watch/links';
import { playInMainRoom } from '../watch/main-room-play';
import { addToMyQueue, NO_ROOM_YET, queueIsALiveRoom } from '../watch/my-queue';

export type SentWords = { words: string; fault: boolean };

export async function sendFind(item: TrayItem, to: TrayPlace, userId: string | null): Promise<SentWords> {
  if (item.rung === 5) return { words: item.reason, fault: true };
  const link = item.link;
  try {
    if (item.rung === 2 && link.kind === 'file') {
      const refusal = await probeVideoLink(link.url);
      if (refusal !== null) return { words: refusal, fault: true };
    }
    if (to === 'play') {
      const went = playInMainRoom({ link }, item.title);
      return went === 'none' ? { words: NO_ROOM_YET, fault: true } : { words: went === 'ask' ? "ASKED FIRST: YOU ARE IN SOMEBODY ELSE'S ROOM." : 'ON IN YOUR ROOM ✓', fault: false };
    }
    const added = await addToMyQueue({ title: item.title, link }, userId);
    return { words: added.as === 'listed' ? 'ON YOUR LIST IN THE ROOM ✓' : added.where === 'room' && queueIsALiveRoom() ? "IN THE ROOM'S QUEUE ✓" : 'IN YOUR QUEUE ✓', fault: false };
  } catch (failure) {
    return { words: failure instanceof Error ? failure.message : 'SOMETHING WENT WRONG.', fault: true };
  }
}
