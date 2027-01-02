import { EVEN_WHEEL, wheelAsked } from '../even-wheel';
import type { Address } from './address';

/** As it is shipped, read before a page changes it. */
const SHIPPED = EVEN_WHEEL.on;
/** EVEN WHEEL, as it is shipped or asked for; never for who asks for less motion. (Other skies' wheel is not its business.) */
export const wheel: Address = {
  key: 'wheel',
  ask: ({ search, still }) => void (EVEN_WHEEL.on = !still && (SHIPPED || wheelAsked(search))),
  on: () => EVEN_WHEEL.on,
  told: (what, omega) => {
    if (omega) EVEN_WHEEL.on = what === true;
  },
};
