/**
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): the way into a galaxy, by five places: its dark and lit clouds, and the suns one flies among. Here: the one switch for both lanes, and what is so for one browser tab alone.
 * The clouds: `arms-clouds.ts`; the suns: `arms-suns.ts`; what the two hand each other: `arms-seam.ts`.
 */

/** The arms' switch, for their own checks: the page turns them on with the near ways, never alone (`way-in.ts`). Off: every picture is as it was, dot for dot. (The way down through the disc, `POSTS` in `posts.ts`, goes with it: without that it does nothing.) */
export const ARMS = { on: false as boolean };
/** What the page tells the sky, whose thread has no address of its own (`components/backdrops/ArmsAsked.tsx`). */
export const ARMS_ON = 'galaxy-arms-on';
export const ARMS_OFF = 'galaxy-arms-off';

/** `?arms=1` in the address turns it on for this tab, `?arms=0` off. Asked once, as the page's own hand starts; in a check there is no address. */
export function armsAsked(search: string): boolean | null {
  const said = /[?&]arms=([01])(?:&|$)/.exec(search);
  return said === null ? null : said[1] === '1';
}
