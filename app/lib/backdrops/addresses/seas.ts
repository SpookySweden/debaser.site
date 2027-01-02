import { GROWN, seasAsked } from '../starfieldplus/terrain/grown/seas-switch';
import type { Address } from './address';

/** THE SEAS THAT SHRINK. */
export const seas: Address = {
  key: 'seas',
  ask: ({ search }) => void (GROWN.seas ||= seasAsked(search)),
  on: () => GROWN.seas,
  told: (what) => void (GROWN.seas = what === true),
};
