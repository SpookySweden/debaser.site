import { webWay } from '../journey-key';

/**
 * INTO THE ROPE (docs/lanes/into-the-rope/BRIEF.md): rolled into the map, its threads don't thin into scratches: they turn into ropes, the ropes into strands, the strands into hairs. The map stays in charge
 * (its camera, wheel, pointer, words); the web only lies under it. ONE SWITCH, `UNDER.on`: off, nothing of it is even fetched. An address ending in `?journey=under` turns it on for that tab.
 */
export const UNDER = { on: false };
export const underAsked = (search: string): boolean => UNDER.on || webWay(search) === 'under' || new URLSearchParams(search).get('journey') === 'under';
/** The patches under the map: its first is a quarter of a map wide (the other way in begins with a whole one, `web-hairs.ts`), for the map itself is there till then. `ball`: of its width, how far from its middle a patch reaches. */
export const PATCHES = { first: 2, last: 5, ball: 0.66 };
/** What the page tells the sky's thread. */
export const SAYS = { on: 'under-on', off: 'under-off' } as const;
