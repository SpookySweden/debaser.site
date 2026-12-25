import type { LandKey } from './fly-the-land';
import { NEAR_WAYS } from './starfieldplus/near-ways';
import { ARMS } from './starfieldplus/arms';
import { STAYS } from './starfieldplus/light-stays';
import { MET } from './starfieldplus/nebula/live';
import { CLOUD_ROAD } from './cyclical/road';
import { GAS_WAY } from './starfieldplus/gas/way';
import { POSTS } from './starfieldplus/posts';

/**
 * THE JOURNEY's one key (docs/lanes/journey/BRIEF.md): an address with `?journey=1` opens every stretch of the way from the web of galaxies to a
 * blade of grass, for that tab. Without it no switch is touched: each stands as its own lane left it. The page sets them for itself before its
 * sky is made, and its thread is told with its first message and sets them for itself before its first picture (`openAll`).
 *
 * A NEW STRETCH IS ONE LINE in `SWITCHES`. (Left off with their lanes' word: the galaxy's map, `GALAXY_MAP`, and `TRUE_WORLDS`.) Two are more than a switch:
 * THE WEB is told by the page what it is asked for, so its own questions ask this key (`clothAsked` in `cyclical/web-words.ts`, `towardAsked` in `toward-words.ts`): one woven cloth, one wheel from the whole in
 * the dark to one galaxy.
 * THE LAND is one prepared world, and its files put the page over it as soon as they are there: with this key not before one is on the way to a
 * world, or it would throw one out of the web (`journey-land.ts`). `&land=soft` as ever: a card the processor imitates.
 */
export type JourneyKey = 'all';
const said = (search: string, name: string): string | null => new URLSearchParams(search).get(name);
export const journeyKey = (search: string): JourneyKey | null => (said(search, 'journey') === '1' ? 'all' : null);

const SWITCHES: Readonly<Record<string, () => void>> = {
  'galaxy-arms and galaxy-suns: into a galaxy, in among its arms, by the way down that is theirs': () => void (ARMS.on = POSTS.on = true),
  'light-stays: the light stays on the way in among the suns': () => void (STAYS.on = true),
  'nebula-near: into a cloud, bright or dark, and through it': () => void (MET.near = MET.inside = MET.dark = CLOUD_ROAD.on = true),
  'near-ways: suns to a world': () => void (NEAR_WAYS.on = true),
  'gas-world: down into a giant': () => void (GAS_WAY.on = true),
};
export function openAll(): void {
  for (const open of Object.values(SWITCHES)) open();
}

/** The land's own key, where the address says nothing of the land. */
export const landWith = (search: string): LandKey | null => (journeyKey(search) === null ? null : 'card');
