import { CLEAR, clearAsked } from '../cyclical/clear-switch';
import type { Address } from './address';

/** ONE SUN TO READ among the many (`cyclical/clear-look.ts`). */
export const clear: Address = {
  key: 'clear',
  ask: ({ search }) => void (CLEAR.on ||= clearAsked(search)),
  on: () => CLEAR.on,
  told: (what) => void (CLEAR.on = what === true),
};
