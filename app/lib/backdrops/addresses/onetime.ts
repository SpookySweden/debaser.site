import { ONE_TIME, oneTimeAsked } from '../starfieldplus/world-pace';
import type { Address } from './address';

/** ONE TIME. */
export const onetime: Address = {
  key: 'onetime',
  ask: ({ search }) => void (ONE_TIME.on ||= oneTimeAsked(search)),
  on: () => ONE_TIME.on,
  told: (what) => void (ONE_TIME.on = what === true),
};
