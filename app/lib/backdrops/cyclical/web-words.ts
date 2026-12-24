/**
 * THE WEB IN DEPTH and the page: the words between them. One web, seen as a shape in black, as web behind web, and as a room one is in
 * (docs/lanes/web-in-depth/BRIEF.md). ONE SWITCH, `JOURNEY.on`: off, nothing of it is even fetched. An address ending in `?journey=1` turns it on for that tab.
 */
export const JOURNEY = { on: false };
export const journeyAsked = (search: string): boolean => JOURNEY.on || new URLSearchParams(search).get('journey') === '1';

/** What the page tells it. `hold`, `turn`, `cut` come with numbers behind them: shares of the window. */
export const WEB = { on: 'journey-on', off: 'journey-off', look: 'journey-look', hold: 'journey-hold', turn: 'journey-turn', cut: 'journey-cut', let: 'journey-let' } as const;

/** The part of the hour it is there for, in minutes. */
export const HOUR = { from: 4.8, to: 36 };
/** Said once, at the shape. */
export const SAID = ['WEB DRAWN LARGER THAN LIFE', 'A MODEL. NOBODY CAN STAND HERE'] as const;

/** What it says of itself: `wait`: the web is being made, `failed`: it can't be, `rest`: this part of the hour is the map's. `across`: how wide the picture is, in light-years, or 0 where no true width can be told. */
export type WebSays = { view: 'wait' | 'failed' | 'rest' | 'shape' | 'web' | 'room'; across: number };
/** The corner's words. */
export const acrossWords = (across: number): string => (across <= 0 ? '' : `${Number((across >= 9.5e8 ? across / 1e9 : across / 1e6).toPrecision(2))} ${across >= 9.5e8 ? 'BILLION' : 'MILLION'} LIGHT-YEARS ACROSS`);
