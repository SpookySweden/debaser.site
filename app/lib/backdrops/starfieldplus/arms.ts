/**
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): the way into a galaxy, by five places: its dark and lit clouds, and the suns one flies among. Here: its one switch.
 * The clouds: `arms-clouds.ts`; the suns: `arms-suns.ts`; what the two hand each other: `arms-seam.ts`.
 */
import { GALAXIES_LIVE } from '../cyclical/galaxies-switch';

/**
 * On with GALAXIES THAT LIVE (`?galaxies=1`) and never without: off, every picture is as it was. `way`: whether the way into a galaxy is part of that (a check or a bench takes it away to set the two side by side).
 * The way down through the disc, `POSTS` in `posts.ts`, goes with it.
 */
export const ARMS = {
  way: true as boolean,
  get on(): boolean {
    return GALAXIES_LIVE.on && this.way;
  },
  /** (For the benches of December: asking for the way asks for the galaxies it goes into.) */
  set on(asked: boolean) {
    this.way = asked;
    if (asked) GALAXIES_LIVE.on = true;
  },
};
