import type { LandKey } from './fly-the-land';
import { LAND_FOR_ALL } from './land-for-all';
import { GAS_WAY } from './starfieldplus/gas/way';
import { TRUE_WORLDS } from './starfieldplus/true-worlds';
import { wayIn } from './starfieldplus/way-in';

/**
 * THE JOURNEY's one key (docs/lanes/journey/BRIEF.md): an address with `?journey=1` opens every stretch of the way from the web of galaxies to a
 * blade of grass, for that tab. Without it no switch is touched: each stands as its own lane left it. The page sets them for itself before its
 * sky is made, and its thread is told with its first message and sets them for itself before its first picture (`openAll`).
 *
 * A NEW STRETCH IS ONE LINE in `SWITCHES`. Two stretches are more than a switch:
 * THE WEB is one cloth and one wheel (`clothAsked` in `web-words.ts`), from the shape in the dark through the map into a rope and on to one galaxy (`toward-words.ts`). `&web=in` still opens the older way of its own, from the shape inward.
 * THE LAND is one prepared world, and its files put the page over it as soon as they are there: with this key not before one is on the way to a
 * world, or it would throw one out of the web (`journey-land.ts`). `&land=soft` as ever: a card the processor imitates.
 */
export type JourneyKey = 'all';
const said = (search: string, name: string): string | null => new URLSearchParams(search).get(name);
export const journeyKey = (search: string): JourneyKey | null => (said(search, 'journey') === '1' ? 'all' : null);

/**
 * FROM A GALAXY WHOLE TO A WORLD, one switch, the sky's own (`wayIn`): the way down through a galaxy, its clouds and suns, and the near sky they hand over to. Neither the arms nor the near ways stand without
 * the other: between them lies the dark. (Not `GALAXY_MAP`: it shows at rest only, and every still of the ride is taken at rest.)
 */
const SWITCHES: Readonly<Record<string, () => void>> = {
  'the arms with the near ways: into a galaxy, among its arms, to a sun and its worlds': () => wayIn(true),
  'true-worlds: a world as large as it is, found by its light': () => void (TRUE_WORLDS.on = true),
  'gas-world: down into a giant': () => void (GAS_WAY.on = true),
};
export function openAll(): void {
  for (const open of Object.values(SWITCHES)) open();
}

export type WebWay = 'cloth' | 'in';
/** Which way of the web the key opens; null without it. */
export function webWay(search: string): WebWay | null {
  if (journeyKey(search) === null) return null;
  return said(search, 'web') === 'in' ? 'in' : 'cloth';
}

/** The land's own key, where the address says nothing of the land. (None where LAND FOR EVERYBODY is on: then the way goes down to the world of the hour, where it is, and no prepared one is put in its place.) */
export const landWith = (search: string): LandKey | null => (journeyKey(search) === null || LAND_FOR_ALL.on ? null : 'card');
