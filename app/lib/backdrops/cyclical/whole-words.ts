/**
 * THE WHOLE (2 January 2027): out past the whole map, to the entire universe as a shape in the dark, turned by the hand, and in again to where one was. The words between the page and the sky. The switch is the end of an
 * address, `?whole=1`, for that tab alone (`OmegaWhole.tsx`); without it nothing here is used and none of its files is fetched.
 */
export const WHOLE = { on: 'whole-on', off: 'whole-off' } as const;
export const wholeAsked = (search: string): boolean => new URLSearchParams(search).get('whole') === '1';

/** Its readings for the corner (`Engine.meters`): how many maps wide the view is, in hundredths (0: one is at the map), and whether the body is still on its way. */
export const WHOLE_ACROSS = 'whole-across';
export const WHOLE_WAITS = 'whole-waits';

/** The corner's line while one is past the map. `across`: maps, `maps`: how many the body itself is. */
export function wholeLine(across: number, waits: boolean, maps: number): string {
  if (waits) return 'GATHERING THE WHOLE UNIVERSE';
  if (across >= maps) return 'THE ENTIRE UNIVERSE, A MODEL: NOBODY CAN STAND OUT HERE. DRAG TO TURN IT. W TAKES YOU HOME';
  return `PAST THE MAP: ${across.toFixed(1)} MAPS WIDE. W TAKES YOU HOME`;
}
