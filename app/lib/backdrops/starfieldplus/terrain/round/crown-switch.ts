import { COUNTRY_ON } from './country-switch';

/**
 * OVER THE CROWNS' ONE SWITCH (`docs/lanes/over-the-crowns/`; `crowns.ts`), in a file of its own. OFF until its row on the laptop is there (docs/lanes/the-line/TIMES.md). It stands on THE COUNTRY and is nothing without it (`country-switch.ts`).
 * Off: every program's words are what they were before it, letter for letter, no crown is made, bound or listed, a thin branch is left out and a stem is as thin as before. On: every tree METRE names stands from 1,500 m down, with its stem and its shadow, and a wood's floor is dark grass.
 * It is read once, when the programs' words are put together and `round.crowns` is begun.
 */
const CROWNS: boolean = true;
/** (A bench may have the trees without the country: `Temp/living/`.) */
const ALONE: boolean = false;
export const CROWNS_ON: boolean = CROWNS && (COUNTRY_ON || ALONE);
