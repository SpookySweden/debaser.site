import { ECLIPSE, eclipseAsked } from '../starfieldplus/terrain/eclipse-switch';
import type { Address } from './address';

/** A TRUE ECLIPSE. */
export const eclipse: Address = {
  key: 'eclipse',
  ask: ({ search }) => void (ECLIPSE.on ||= eclipseAsked(search)),
  on: () => ECLIPSE.on,
  told: (what) => void (ECLIPSE.on = what === true),
};
