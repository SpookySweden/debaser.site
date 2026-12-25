import type { OmegaState } from './cyclical/dive';
import type { LandKey } from './fly-the-land';
import { NEAR_WAYS } from './starfieldplus/near-ways';
import { ARMS } from './starfieldplus/arms';
import { SUNS } from './starfieldplus/arms-seam';
import { GAS_WAY } from './starfieldplus/gas/way';
import { POSTS } from './starfieldplus/posts';

/**
 * THE JOURNEY's one key (docs/lanes/journey/BRIEF.md): an address with `?journey=1` opens every stretch of the way from the web of galaxies to a
 * blade of grass, for that tab. Without it no switch is touched: each stands as its own lane left it. The page sets them for itself before its
 * sky is made, and its thread is told with its first message and sets them for itself before its first picture (`openAll`).
 *
 * A NEW STRETCH IS ONE LINE in `SWITCHES`. Two stretches are more than a switch:
 * THE WEB has three ways of being seen, and they aren't one yet. `&web=` says which one the key opens: `in` (from the shape inward; also with
 * nothing said), `out` (the map, and on out past it), `under` (the map, and its web under it as one rolls in). (`webWay`: `web-words.ts`, `under-words.ts` ask it.)
 * THE LAND is one prepared world, and its files put the page over it as soon as they are there. With this key they are sent for only when one has
 * come down to a world with ground (`overGround`), or it would throw one out of the web. `&land=soft` as ever: a card the processor imitates.
 */
export type JourneyKey = 'all';
const said = (search: string, name: string): string | null => new URLSearchParams(search).get(name);
export const journeyKey = (search: string): JourneyKey | null => (said(search, 'journey') === '1' ? 'all' : null);

/** THE ARMS: the way down through a galaxy (`POSTS`), its clouds, and its suns, whose drawer nobody has put in its place yet: that is done here. (Not `GALAXY_MAP`: another lane has the right one.) */
function openArms(): void {
  POSTS.on = true;
  ARMS.on = true;
  void import('./starfieldplus/arms-suns').then((its) => { SUNS.in = its.sunsIn; }, () => undefined); // (they didn't come: the galaxy's own few grains stand in)
}

const SWITCHES: Readonly<Record<string, () => void>> = {
  'galaxy-suns, with galaxy-arms: into a galaxy, in among its arms': openArms,
  'near-ways: suns to a world': () => void (NEAR_WAYS.on = true),
  'gas-world: down into a giant': () => void (GAS_WAY.on = true),
};
export function openAll(): void {
  for (const open of Object.values(SWITCHES)) open();
}

export type WebWay = 'in' | 'out' | 'under';
/** Which way of the web the key opens; null without it. */
export function webWay(search: string): WebWay | null {
  if (journeyKey(search) === null) return null;
  const way = said(search, 'web');
  return way === 'out' || way === 'under' ? way : 'in';
}

/** The land's own key, where the address says nothing of the land. */
export const landWith = (search: string): LandKey | null => (journeyKey(search) === null ? null : 'card');
/** Whether one has come down to where a world's ground has its own camera. (A gas world has none.) */
export function overGround(state: unknown): boolean {
  const terrain = (state as OmegaState | null)?.galaxy?.visit?.terrain;
  return terrain !== undefined && terrain !== null;
}
