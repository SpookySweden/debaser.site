import { LIFE, lifeAsked } from '../cyclical/life-switch';
import type { Address } from './address';

/** LIFE SEEN FROM AFAR: worlds bare, stirring, green or over by their own suns. (Its key in the corner puts the marks away and back: `CyclicalReadout.tsx`.) */
export const life: Address = {
  key: 'life',
  ask: ({ search }) => void (LIFE.on ||= lifeAsked(search)),
  on: () => LIFE.on,
  told: (what) => void (LIFE.on = what === true),
};
