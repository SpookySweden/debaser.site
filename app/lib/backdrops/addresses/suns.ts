import { SUNS, sunsAsked } from '../cyclical/suns-switch';
import type { Address } from './address';

/** EVERY SPECK A SUN. */
export const suns: Address = {
  key: 'suns',
  ask: ({ search }) => void (SUNS.on ||= sunsAsked(search)),
  on: () => SUNS.on,
  told: (what) => void (SUNS.on = what === true),
};
