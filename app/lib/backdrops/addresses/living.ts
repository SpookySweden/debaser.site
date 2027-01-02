import { LAND_WATCH } from '../land-for-all';
import { livingAsked } from '../land-living';
import type { Address } from './address';

/** THE NEW LAND ON EVERY LIVING WORLD: `?land=1`, or its switch (`land-living.ts`). A fullscreen picture's copy beside the page's own keeps today's ground: two lands at a time are too much for one card. */
export const living: Address = {
  key: 'living',
  example: 'land=1',
  ask: ({ search, stage }) => void (LAND_WATCH.key = stage ? null : (LAND_WATCH.key ?? livingAsked(search))),
  on: () => LAND_WATCH.key !== null,
  tell: () => LAND_WATCH.key,
  told: (what, omega) => void (LAND_WATCH.key = omega && (what === 'card' || what === 'soft') ? what : null),
};
