import { HOLES_WORDS, holesAsked, ONE_HOLE } from '../cyclical/one-hole-switch';
import type { Address } from './address';

/** ONE BLACK HOLE. */
export const holes: Address = {
  key: 'holes',
  ask: ({ search }) => void (ONE_HOLE.on ||= holesAsked(search)),
  on: () => ONE_HOLE.on,
  told: (what) => void (ONE_HOLE.on = what === true),
  words: () => HOLES_WORDS,
};
