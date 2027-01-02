import { PACE, paceAsked } from '../starfieldplus/shared-pace';
import { ONE_TIME } from '../starfieldplus/world-pace';
import type { Address } from './address';

/** THE SHARED PACE: ONE TIME's one clock with it, quick until somebody is at work. */
export const pace: Address = {
  key: 'pace',
  ask: ({ search }) => {
    if (paceAsked(search)) PACE.on = ONE_TIME.on = true;
  },
  on: () => PACE.on,
  told: (what) => void (PACE.on = what === true),
};
