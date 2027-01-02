import { THROUGH } from '../cyclical/through-switch';
import type { Address } from './address';

export type Through = { line: number; black: boolean };
/** ANOTHER LINE OF CAUSES, and the way there through the black: the tab is pinned to the start of the universe there is now, unless another address has pinned it. */
export const through: Address = {
  key: 'through',
  rank: 2,
  pins: true,
  on: () => THROUGH.line !== 0,
  told: (what) => {
    const asked = what as Through | undefined;
    THROUGH.line = asked?.line ?? 0;
    THROUGH.black = THROUGH.line !== 0 && asked?.black === true;
  },
};
