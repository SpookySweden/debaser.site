import type { LandKey } from './fly-the-land';
import { NEAR_WAYS } from './starfieldplus/near-ways';
import { ARMS } from './starfieldplus/arms';
import { GAS_WAY } from './starfieldplus/gas/way';
import { POSTS } from './starfieldplus/posts';
import { TRUE_WORLDS } from './starfieldplus/true-worlds';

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
 * FROM A GALAXY WHOLE TO A WORLD, one switch: the way down through a galaxy (`POSTS`), its clouds and its suns (`ARMS`), and the near sky they hand over to (`NEAR_WAYS`). Neither the arms nor the near ways stand without
 * the other: between them lies the dark. (Not `GALAXY_MAP`: it shows at rest only, and every still of the ride is taken at rest.)
 */
function openGalaxy(): void {
  POSTS.on = true;
  ARMS.on = true;
  NEAR_WAYS.on = true;
}

const SWITCHES: Readonly<Record<string, () => void>> = {
  'the arms with the near ways: into a galaxy, among its arms, to a sun and its worlds': openGalaxy,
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

/** The land's own key, where the address says nothing of the land. */
export const landWith = (search: string): LandKey | null => (journeyKey(search) === null ? null : 'card');
