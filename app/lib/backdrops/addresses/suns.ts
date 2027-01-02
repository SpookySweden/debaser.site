import { SUNS, sunsAsked } from '../cyclical/suns-switch';
import type { Address } from './address';

/** EVERY SPECK A SUN (`?suns=0` the way back). */
export const suns: Address = {
  key: 'suns',
  ask: ({ search }) => void (SUNS.on = sunsAsked(search) ?? SUNS.on),
  on: () => SUNS.on,
  told: (what) => void (SUNS.on = what === true),
};
