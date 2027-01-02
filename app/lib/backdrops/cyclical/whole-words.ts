/**
 * THE WHOLE (2 January 2027): out past the whole map, to the entire universe as a shape in the dark, turned by the hand, and in again to where one was. The words between the page and the sky. The switch is the end of an
 * address, `?whole=1`, for that tab alone (`OmegaWhole.tsx`); without it nothing here is used and none of its files is fetched.
 */
export const WHOLE = { on: 'whole-on', off: 'whole-off' } as const;
export const wholeAsked = (search: string): boolean => new URLSearchParams(search).get('whole') === '1';

/** Its readings for the corner (`Engine.meters`): how many maps high the view is, in hundredths (0: one is at the map), and whether the body is still on its way. */
export const WHOLE_ACROSS = 'whole-across';
export const WHOLE_WAITS = 'whole-waits';
/** At the whole map: one can roll on. */
export const WHOLE_ON = 'whole-on-from-here';
export const ON_LINE = 'THE WHOLE MAP. ROLL OUT ONCE MORE FOR THE ENTIRE UNIVERSE. W TAKES YOU BACK';

/** Its step on the ruler down the right edge. */
export const WHOLE_STEP = { name: 'THE WHOLE', at: 0 } as const;
/** So many maps high the view is where all of it stands in the window. */
const ALL = 2;
/** The corner's line while one is past the map. `across`: how many maps high the view is. */
export function wholeLine(across: number, waits: boolean): string {
  if (waits) return 'GATHERING THE WHOLE UNIVERSE';
  if (across >= ALL) return 'THE ENTIRE UNIVERSE, A MODEL: NOBODY CAN STAND OUT HERE. DRAG TO TURN IT. W TAKES YOU HOME';
  return `PAST THE MAP: ${Math.round(Math.min(1, across / ALL) * 100)} IN 100 OF THE WHOLE UNIVERSE'S WIDTH. W TAKES YOU HOME`;
}
