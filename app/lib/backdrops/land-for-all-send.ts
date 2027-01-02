import { LAND_WATCH } from './land-for-all';
import type { LivingKey } from './land-living';

/**
 * LAND FOR EVERYBODY: who watches is sent for here, by the drawing thread alone (`backdrop.worker.ts`). In a file of its own as `fly-the-land-send.ts` is: the switch is read by the galaxies' own files, and what is sent for here leads to nearly all of the site.
 */
/** Somebody to watch, once OMEGA is worn with the switch on. */
export function watchForLand(): void {
  if (LAND_WATCH.now !== null) return;
  import('./land-for-all-watch').then(
    (its) => {
      LAND_WATCH.now ??= its.makeWatch();
    },
    () => undefined, // (it didn't come: today's ground)
  );
}

/** ...and for any living world (`./land-living.ts`). */
export function watchLiving(key: LivingKey): void {
  if (LAND_WATCH.now !== null) return;
  import('./land-living-watch').then(
    (its) => {
      LAND_WATCH.now ??= its.makeLivingWatch(key);
    },
    () => undefined,
  );
}
