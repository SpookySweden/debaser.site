import { CLIMATE_FIRST, weatherAsked, weatherOn } from '../starfieldplus/terrain/climate-switch';
import type { Address } from './address';

/** A WORLD'S OWN WEATHER: cloud rises off its own open seas and lies as its winds blow. */
export const weather: Address = {
  key: 'weather',
  ask: ({ search }) => void (weatherAsked(search) && weatherOn(true)),
  on: () => CLIMATE_FIRST.winds,
  told: (what, omega) => weatherOn(what === true && omega),
};
