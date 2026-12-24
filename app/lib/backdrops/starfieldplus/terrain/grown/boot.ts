import { endBakeThreads, registerBakeThreads } from '../bake-thread';
import { makeLandHand } from './live';
import { landHand } from './switch';

/**
 * Where the grown land comes alive: loaded by `switch.ts` the first time a world is looked at with `GROWN.rain` on, in the thread that runs the terrain. The tiles'
 * two helpers are started from `land.worker.ts` from now on, which bakes the same tiles and grows land besides. (Apart from the rest because of the bundler's line,
 * as `../bake-boot.ts` is: no Node check loads this file.)
 */
const hand = makeLandHand();
if (typeof Worker !== 'undefined') {
  endBakeThreads();
  registerBakeThreads({
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore TS1343
    bake: () => hand.tap(new Worker(new URL('./land.worker.ts', import.meta.url))),
  });
  landHand.see = hand.see;
  landHand.landOf = hand.landOf;
  landHand.gaveUp = hand.gaveUp;
}
