import { ENDING_WORDS, MASS } from '../cyclical/ending-switch';
import type { Address } from './address';

/** THE ENDING, and the new black holes with it: the tab is pinned to a moment just before the turn. */
export const ending: Address = {
  key: 'ending',
  rank: 1,
  pins: true,
  on: () => MASS.on,
  told: (what) => void (MASS.on = what === true),
  words: () => ENDING_WORDS,
  hushes: ['holes'],
};
