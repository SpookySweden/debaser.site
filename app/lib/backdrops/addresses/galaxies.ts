import { GALAXIES_LIVE, galaxiesAsked } from '../cyclical/galaxies-switch';
import type { Address } from './address';

/** GALAXIES THAT LIVE (`cyclical/form.ts`): small and untidy at first, spirals with age. */
export const galaxies: Address = {
  key: 'galaxies',
  ask: ({ search }) => void (GALAXIES_LIVE.on ||= galaxiesAsked(search)),
  on: () => GALAXIES_LIVE.on,
  told: (what) => void (GALAXIES_LIVE.on = what === true),
};
