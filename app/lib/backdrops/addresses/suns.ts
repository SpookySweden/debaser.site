import { SUNS, sunsAsked } from '../cyclical/suns-switch';
import type { Address } from './address';

/** What this tab's address asked for; null: nothing. */
let asked: boolean | null = null;
/** EVERY SPECK A SUN, on for everybody; for a week the sky before them by `?suns=0`, for that tab. (It goes off as another sky begins, and comes back with OMEGA.) */
export const suns: Address = {
  key: 'suns',
  ask: ({ search }) => {
    asked = sunsAsked(search) ?? asked;
    SUNS.on = asked ?? true;
  },
  away: () => void (SUNS.on = false),
  on: () => SUNS.on,
  told: (what) => void (SUNS.on = what === true),
};
