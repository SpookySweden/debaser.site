/**
 * CLIMATE FIRST (climate-first.ts): its switches, each part by itself. All OFF; an address with `?weather=1` turns its first half on for that tab, for OMEGA alone (`seas` and `winds`: where cloud rises and how it lies; no land and no shore
 * moves by them). Apart, so that the page loads no ground for it.
 */
export const CLIMATE_FIRST = {
  /** The weather knows each world's own seas (`../climate.ts`): water comes off where the ball shows open water. */
  seas: false,
  /** Cloud lies as the winds blow (`globe.ts` `detailRows`, `cloudOver`): drawn out along them, as large as the world's turning makes weather. How much of it there is comes of a world's warmth and its sea, and a sky may be shut (`../climate.ts` `seaSteps`). */
  winds: false,
  /** One great storm on a world whose sea, warmth, light and turning keep one alive (`greatOf`); asks for `seas` and `on`. */
  storm: false,
  /** A world's sea, warmth, ice and fire by cause, its name read off at the end. */
  on: false,
  /** What one sees of its ice (`sea-ice.ts`, `biome.ts`): old ice blue, dusty ice dark, new snow white, each where wind and sun make it so; a frozen sea cracks where it is kneaded. Asks for `on`. */
  ice: false,
  /** ...and its air too (`airByCause`), instead of the throw that leaves four in ten without any. Waits for the word. */
  air: false,
};
export const weatherAsked = (search: string): boolean => new URLSearchParams(search).get('weather') === '1';
export const weatherOn = (on: boolean): void => void (CLIMATE_FIRST.seas = CLIMATE_FIRST.winds = on);
