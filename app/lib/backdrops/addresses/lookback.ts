import { LOOK_BACK, lookBackAsked } from '../look-back-key';
import type { Address } from './address';

/** LOOK BACK. */
export const lookback: Address = {
  key: 'lookback',
  ask: ({ search }) => void (LOOK_BACK.on ||= lookBackAsked(search)),
  on: () => LOOK_BACK.on,
  told: (what) => void (LOOK_BACK.on ||= what === true),
};
