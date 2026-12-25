import { NEAR_WAYS } from './starfieldplus/near-ways';
import { GAS_WAY } from './starfieldplus/gas/way';

/**
 * THE JOURNEY's one key (docs/lanes/journey/BRIEF.md): an address with `?journey=1` opens every stretch of the way from the web of galaxies to a
 * blade of grass, for that tab. Without it no switch is touched: each stands as its own lane left it. The page sets them for itself before its
 * sky is made, and its thread is told with its first message and sets them for itself before its first picture (`openAll`).
 *
 * A NEW STRETCH IS ONE LINE in `SWITCHES`.
 */
export type JourneyKey = 'all';
export const journeyKey = (search: string): JourneyKey | null => (new URLSearchParams(search).get('journey') === '1' ? 'all' : null);

const SWITCHES: Readonly<Record<string, () => void>> = {
  'near-ways: suns to a world': () => void (NEAR_WAYS.on = true),
  'gas-world: down into a giant': () => void (GAS_WAY.on = true),
};
export function openAll(): void {
  for (const open of Object.values(SWITCHES)) open();
}
