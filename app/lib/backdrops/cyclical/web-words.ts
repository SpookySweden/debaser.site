import { journeyKey } from '../journey-asked';

/**
 * THE WEB IN DEPTH and the page: the words between them. One web, seen as a shape in black, as web behind web, and as a room one is in
 * (docs/lanes/web-in-depth/BRIEF.md). ONE SWITCH, `JOURNEY.on`: off, nothing of it is even fetched. An address ending in `?journey=in` turns it on for that tab (`?journey=1` is THE JOURNEY's key, `../journey-key.ts`: it opens the one cloth, `clothAsked`).
 */
export const JOURNEY = { on: false, out: false, /** ONE CLOTH, ONE WHEEL: the web under the map and the way out past it, both of the same woven cloth, from the shape in the dark to a rope at depth 5. An address ending in `?journey=cloth` turns it on for that tab. */ cloth: false };
export const clothAsked = (search: string): boolean => JOURNEY.cloth || journeyKey(search) !== null || new URLSearchParams(search).get('journey') === 'cloth';
export const journeyAsked = (search: string): boolean => JOURNEY.on || new URLSearchParams(search).get('journey') === 'in';

/**
 * ONE MORE ROLL OUT (`out-journey.ts`, docs/lanes/one-more-roll/BRIEF.md): past the whole map the view goes on out, into the same web, till it hangs in black as a shape; rolled in again it is the map as it was
 * left. `JOURNEY.out`: its one switch; an address ending in `?journey=out` turns it on for that tab. Whoever never rolls past the whole map never fetches a file of it.
 */
export const outAsked = (search: string): boolean => !journeyAsked(search) && (JOURNEY.out || clothAsked(search) || new URLSearchParams(search).get('journey') === 'out');
export const ROLL = { on: 'journey-out-on', off: 'journey-out-off', look: 'journey-look', hold: 'journey-hold', turn: 'journey-turn', slide: 'journey-slide', let: 'journey-let' } as const;
/** Whoever is out there at this minute of the hour is brought home, so as to be there before `HOUR.to`. */
export const HOMEWARD = 35 + 40 / 60;

/** What the page tells it. `hold`, `turn`, `cut` come with numbers behind them: shares of the window. */
export const WEB = { on: 'journey-on', off: 'journey-off', look: 'journey-look', hold: 'journey-hold', turn: 'journey-turn', cut: 'journey-cut', let: 'journey-let' } as const;

/** The part of the hour it is there for, in minutes. */
export const HOUR = { from: 4.8, to: 36 };
/** Said once, at the shape. */
export const SAID = ['A MODEL. NOBODY CAN STAND HERE'] as const;

/** What it says of itself: `out`: past the whole map, on the way to the shape; `wait`: the web is being made, `failed`: it can't be, `rest`: this part of the hour is the map's. `across`: how wide the picture is, in light-years, or 0 where no true width can be told. */
export type WebSays = { view: 'wait' | 'failed' | 'rest' | 'shape' | 'web' | 'room' | 'out'; across: number };
/** The corner's words. */
export const acrossWords = (across: number): string => (across <= 0 ? '' : `${Number((across >= 9.5e8 ? across / 1e9 : across / 1e6).toPrecision(2))} ${across >= 9.5e8 ? 'BILLION' : 'MILLION'} LIGHT-YEARS ACROSS`);
