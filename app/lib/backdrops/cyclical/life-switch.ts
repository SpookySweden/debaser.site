import { roundly } from '../../life/galaxies';

/**
 * LIFE SEEN FROM AFAR (what it does: `life-live.ts`; its law: `../../life/worlds.ts`), its switch and its words on the road between the page and the sky, by themselves, so that a page can read them without carrying the law.
 * An address with `?life=1` turns it on for that tab. Without it the page shows no key and says no word, and the sky, which waits for one, is as it was.
 */
export const LIFE = { on: false };
export const lifeAsked = (search: string): boolean => new URLSearchParams(search).get('life') === '1';

/** What the page says to the sky, again every second (a sky begun anew forgets): worlds are as far grown as they have come, and the marks on suns and worlds with life are up, or not. */
export const LIFE_SAYS = { marked: 'living-worlds marked', plain: 'living-worlds plain' } as const;

/** The sky's quiet readings for the corner: how many of the worlds round the suns on show are green, stir, are over, and how many there are. */
export const LIFE_READINGS = { green: 'life-green', stirring: 'life-stirring', over: 'life-over', worlds: 'life-worlds' } as const;

/** ...and over the whole map: how many galaxies are alight, in how many of them a world is green, and about how many worlds that is. */
export const LIFE_MAP_READINGS = { alight: 'life-map-alight', living: 'life-map-living', worlds: 'life-map-worlds' } as const;

/** The corner's line, or null until the sky has said. */
export function lifeWords(meters: readonly { id: string; value: number }[]): string | null {
  const of = (id: string): number | undefined => meters.find((meter) => meter.id === id)?.value;
  const [green, stirring, over, worlds] = [of(LIFE_READINGS.green), of(LIFE_READINGS.stirring), of(LIFE_READINGS.over), of(LIFE_READINGS.worlds)];
  const [alight, living, all] = [of(LIFE_MAP_READINGS.alight), of(LIFE_MAP_READINGS.living), of(LIFE_MAP_READINGS.worlds)];
  if (alight !== undefined && living !== undefined && all !== undefined) return mapWords(alight, living, all);
  if (green === undefined || stirring === undefined || over === undefined || worlds === undefined) return null;
  return lineOf(green, stirring, over, worlds);
}
function mapWords(alight: number, living: number, worlds: number): string {
  if (alight === 0) return 'LIFE: NO GALAXY IS ALIGHT';
  return living === 0 ? `LIFE: NONE YET IN ${alight.toLocaleString('en-US')} GALAXIES ALIGHT` : `LIFE: IN ${living.toLocaleString('en-US')} OF ${alight.toLocaleString('en-US')} GALAXIES ALIGHT · ABOUT ${roundly(worlds)} GREEN WORLDS`;
}
function lineOf(green: number, stirring: number, over: number, worlds: number): string {
  const said = [green > 0 ? `${green} GREEN` : '', stirring > 0 ? `${stirring} STIRRING` : '', over > 0 ? `${over} OVER` : ''].filter((each) => each !== '');
  return `LIFE: ${said.length === 0 ? 'NONE YET' : said.join(' · ')} · OF ${worlds} WORLDS HERE`;
}
