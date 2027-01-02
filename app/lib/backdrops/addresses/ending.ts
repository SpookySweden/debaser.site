import { ENDING_WORDS, ONE_CENTRE } from '../cyclical/ending-switch';
import type { Address } from './address';

/** THE ENDING: the tab is pinned to a moment just before the turn. */
export const ending: Address = {
  key: 'ending',
  rank: 1,
  pins: true,
  on: () => ONE_CENTRE.on,
  told: (what) => void (ONE_CENTRE.on = what === true),
  words: () => ENDING_WORDS,
};
