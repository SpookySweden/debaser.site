import { roomLinkOf, toWatch, type LaterThing } from './later';
import type { WatchLink } from '../watch/types';

/**
 * PLAY ALL and QUEUE ALL on WATCH LATER (SPEC-bring-your-history.md: "to the personal bar or the room"; the brief: to YOUR OWN queue
 * only, never into a room other people hear). Pure: which of the list can be played, and in what order. What is done with them
 * is `play-all-actions.ts`, through the site's own calls.
 */

export type Playable = { thing: LaterThing; link: WatchLink; title: string };

/**
 * The list's lines your own room can play, in the list's order (newest saved first). DONE lines are not in it: they are watched.
 * `refuses` is `soloRefusal` (own-screen.ts): a link the floating player has no player for plays in a live room only, so it is left out
 * and counted, never queued to fail.
 */
export function playables(things: readonly LaterThing[], refuses: (link: WatchLink) => string | null): { playable: Playable[]; left: number } {
  const wanted = toWatch(things);
  const playable: Playable[] = [];
  for (const thing of wanted) {
    const link = roomLinkOf(thing);
    if (link !== null && refuses(link) === null) playable.push({ thing, link, title: link.title });
  }
  return { playable, left: wanted.length - playable.length };
}

/** PLAY ALL pressed while you watch somebody else's room: the site asked first (as every PLAY does), so nothing else is put anywhere. */
export const ASKED_FIRST = "YOU ARE IN SOMEBODY ELSE'S ROOM, SO PLAYING ASKED YOU FIRST. NOTHING ELSE WAS QUEUED: ANSWER IT, THEN PRESS PLAY ALL AGAIN.";

/** What was done, in words fit to show. */
export function allSaid(did: 'queued' | 'playing', count: number, left: number, refusal: string | null): string {
  if (refusal !== null && count === 0) return refusal;
  const body = did === 'playing' ? `PLAYING ${count}: THE FIRST NOW, THE REST NEXT IN YOUR QUEUE` : `${count} ${count === 1 ? 'VIDEO' : 'VIDEOS'} ADDED TO YOUR QUEUE`;
  const more = refusal !== null ? ` · STOPPED: ${refusal}` : '';
  const skipped = left > 0 ? ` · ${left} NOT PLAYABLE HERE (PAGES, GONE, OR LIVE-ROOM ONLY)` : '';
  return `${body}${skipped}${more}`;
}
