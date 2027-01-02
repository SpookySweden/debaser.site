import { meetClouds, MET, nebulaeAsked } from '../cyclical/clouds-switch';
import type { Address } from './address';

/** THE CLOUDS FROM NEAR. (`=0`: as they were, once they are on for everybody.) */
export const nebulae: Address = {
  key: 'nebulae',
  ask: ({ search }) => meetClouds(MET.near || nebulaeAsked(search)),
  away: () => meetClouds(false),
  on: () => MET.near,
  told: (what) => meetClouds(what === true),
};
