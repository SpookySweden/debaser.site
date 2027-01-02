import { THROUGH, throughWords } from '../cyclical/through-switch';
import type { Address } from './address';

/** ANOTHER LINE OF CAUSES: the tab is pinned to the start of the universe there is now, unless another address has pinned it. */
export const through: Address = {
  key: 'through',
  rank: 2,
  pins: true,
  on: () => THROUGH.line !== 0,
  tell: () => THROUGH.line,
  told: (what) => void (THROUGH.line = typeof what === 'number' ? what : 0),
  words: () => throughWords(THROUGH.line),
};
