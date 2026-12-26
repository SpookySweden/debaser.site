import { ARMS } from './arms';
import { NEAR_WAYS } from './near-ways';
import { POSTS } from './posts';

/**
 * THE WAY IN: from a galaxy seen whole to a world. ONE switch for all of it, since 125 light-years from a sun the arms have handed the sky over to the near ways' band and there is nothing else: the arms without the near ways end in
 * the dark. So the page turns them on and off together, here alone; each lane's own switch (`ARMS`, `POSTS`, `NEAR_WAYS`) is for its own checks. Off: every picture is as it was, dot for dot.
 */
export const WAY_IN = { on: false as boolean };
/** All of it on or off (`?arms=1`, `?arms=0` for one tab: `cyclical/dive.ts`). */
export function wayIn(on: boolean): void {
  WAY_IN.on = ARMS.on = POSTS.on = NEAR_WAYS.on = on;
}
if (WAY_IN.on) wayIn(true);
