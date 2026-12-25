/**
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): the way into a galaxy, by five places: its dark and lit clouds, and the suns one flies among. Here: the one switch for both lanes, and what is so for one browser tab alone.
 * The clouds: `arms-clouds.ts`; the suns: `arms-suns.ts`; what the two hand each other: `arms-seam.ts`.
 */

/** The one switch. Off: every picture is as it was, dot for dot. (It does nothing without POSTS' way down: `armsOn` in `arms-clouds.ts`.) */
export const ARMS = { on: false as boolean };

/** `?arms=1` in the address turns it on for this tab, `?arms=0` off. Asked once, as the page's own hand starts; in a check there is no address. */
export function armsAsked(search: string): boolean | null {
  const said = /[?&]arms=([01])(?:&|$)/.exec(search);
  return said === null ? null : said[1] === '1';
}
