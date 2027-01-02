import { BY_SUN, bySunAsked } from '../starfieldplus/terrain/by-sun-switch';
import type { Address } from './address';

/** WORLDS BY THEIR SUN. */
export const bysun: Address = {
  key: 'bysun',
  ask: ({ search }) => void (BY_SUN.on ||= bySunAsked(search)),
  on: () => BY_SUN.on,
  told: (what) => void (BY_SUN.on = what === true),
};
