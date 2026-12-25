/**
 * THE WEB IN DEPTH and the page: the words between them. One web, seen as a shape in black, as web behind web, and as a room one is in
 * (docs/lanes/web-in-depth/BRIEF.md). ONE SWITCH, `JOURNEY.on`: off, nothing of it is even fetched. An address ending in `?journey=1` turns it on for that tab.
 */
export const JOURNEY = { on: false, out: false, /** THE LIFE OF THE SHAPE (`life-journey.ts`): the way out as below, and there the whole's life. */ life: false };
export const journeyAsked = (search: string): boolean => JOURNEY.on || new URLSearchParams(search).get('journey') === '1';

/**
 * ONE MORE ROLL OUT (`out-journey.ts`, docs/lanes/one-more-roll/BRIEF.md): past the whole map the view goes on out, into the same web, till it hangs in black as a shape; rolled in again it is the map as it was
 * left. `JOURNEY.out`: its one switch; an address ending in `?journey=out` turns it on for that tab. Whoever never rolls past the whole map never fetches a file of it.
 */
export const outAsked = (search: string): boolean => !journeyAsked(search) && (JOURNEY.out || new URLSearchParams(search).get('journey') === 'out' || lifeAsked(search));
/** THE LIFE OF THE SHAPE (docs/lanes/life-of-the-shape/BRIEF.md): out there one stays through all of its hour. `JOURNEY.life`: its one switch; an address ending in `?journey=life` turns it on for that tab. */
export const lifeAsked = (search: string): boolean => JOURNEY.life || new URLSearchParams(search).get('journey') === 'life';
export const LIFE_ON = 'journey-life-on';
/** Said once, in the last light. */
export const SAID_LAST = 'WHEREVER YOU GO IN, IT IS THE SAME PLACE';
export const ROLL = { on: 'journey-out-on', off: 'journey-out-off', look: 'journey-look', hold: 'journey-hold', turn: 'journey-turn', slide: 'journey-slide', let: 'journey-let' } as const;
/** Whoever is out there at this minute of the hour is brought home, so as to be there before `HOUR.to`. */
export const HOMEWARD = 35 + 40 / 60;

/** What the page tells it. `hold`, `turn`, `cut` come with numbers behind them: shares of the window. */
export const WEB = { on: 'journey-on', off: 'journey-off', look: 'journey-look', hold: 'journey-hold', turn: 'journey-turn', cut: 'journey-cut', let: 'journey-let' } as const;

/** The part of the hour it is there for, in minutes. */
export const HOUR = { from: 4.8, to: 36 };
/** Said once, at the shape. */
export const SAID = ['A MODEL. NOBODY CAN STAND HERE'] as const;

/** What it says of itself: `out`: past the whole map, on the way to the shape; `last`: in the last light; `wait`: the web is being made, `failed`: it can't be, `rest`: this part of the hour is the map's. `across`: how wide the picture is, in light-years, or 0 where no true width can be told. */
export type WebSays = { view: 'wait' | 'failed' | 'rest' | 'shape' | 'web' | 'room' | 'out' | 'last'; across: number };
/** The corner's words. */
export const acrossWords = (across: number): string => (across <= 0 ? '' : `${Number((across >= 9.5e8 ? across / 1e9 : across / 1e6).toPrecision(2))} ${across >= 9.5e8 ? 'BILLION' : 'MILLION'} LIGHT-YEARS ACROSS`);
