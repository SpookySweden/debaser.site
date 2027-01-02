import { OLD_HOLES, OLD_WORDS, ONE_HOLE, oldHolesAsked } from '../cyclical/one-hole-switch';
import type { Address } from './address';

/** ONE BLACK HOLE, on for everybody; for a week the old ones by `?holes=0`, for that tab. (Asked before whoever brings the new ones along.) */
export const holes: Address = {
  key: 'holes',
  example: 'holes=0',
  rank: 0.5,
  ask: ({ search }) => {
    OLD_HOLES.tab ||= oldHolesAsked(search);
    ONE_HOLE.on = !OLD_HOLES.tab;
  },
  away: () => void (ONE_HOLE.on = false),
  on: () => ONE_HOLE.on || OLD_HOLES.tab,
  tell: () => ONE_HOLE.on,
  told: (what) => void (ONE_HOLE.on = what === true),
  words: () => (ONE_HOLE.on ? '' : OLD_WORDS),
};
