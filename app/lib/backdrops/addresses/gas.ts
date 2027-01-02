import { GAS_WAY, gasAsked } from '../starfieldplus/gas/way';
import type { Address } from './address';

/** INTO A GAS WORLD: its clouds, and the way down among them. */
export const gas: Address = {
  key: 'gas',
  ask: ({ search }) => void (GAS_WAY.on ||= gasAsked(search)),
  on: () => GAS_WAY.on,
  told: (what, omega) => void (GAS_WAY.on = what === true && omega),
};
