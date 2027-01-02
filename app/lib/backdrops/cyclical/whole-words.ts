/**
 * THE WHOLE (2 January 2027): out past the whole map, to the entire universe as a shape in the dark, turned by the hand, and in again to where one was. The words between the page and the sky. The switch is the end of an
 * address, `?whole=1`, for that tab alone (`OmegaWhole.tsx`); without it nothing here is used and none of its files is fetched.
 */
export const WHOLE = { on: 'whole-on', off: 'whole-off' } as const;
export const wholeAsked = (search: string): boolean => new URLSearchParams(search).get('whole') === '1';

/** Its readings for the corner (`Engine.meters`), on the road alone: how many maps the window is across, in thousandths; whether all of it stands in the window; whether the body is still on its way. */
export const WHOLE_ACROSS = 'whole-across';
export const WHOLE_OUT = 'whole-outside';
/** Who draws the road: 1, the graphics card; 0, the processor. */
export const WHOLE_CARD = 'whole-card';
export const WHOLE_WAITS = 'whole-waits';
/** At the whole map: one can roll on. */
export const WHOLE_ON = 'whole-on-from-here';
export const ON_LINE = 'THE WHOLE MAP. ROLL OUT ONCE MORE FOR THE ENTIRE UNIVERSE. W TAKES YOU BACK';

/** Its step on the ruler down the right edge. */
export const WHOLE_STEP = { name: 'THE WHOLE', at: 0 } as const;
/** The map is so many light-years wide. */
const MAP_WIDE = 2e9;
/** Two figures of it, in words. */
function yearsOf(maps: number): string {
  const years = maps * MAP_WIDE;
  const [much, unit] = years >= 1e9 ? [years / 1e9, 'BILLION'] : [years / 1e6, 'MILLION'];
  const tens = 10 ** (Math.floor(Math.log10(much)) - 1);
  return `${Number((Math.round(much / tens) * tens).toPrecision(2))} ${unit}`;
}
/** The corner's line while one is past the map. `wide`: how many maps the window is across; `outside`: all of it stands in the window. */
export function wholeLine(wide: number, outside: boolean, waits: boolean): string {
  if (waits) return 'GATHERING THE WHOLE UNIVERSE';
  if (outside) return 'THE ENTIRE UNIVERSE, A MODEL. IT HAS NO EDGE: THE ROUND CUT IS OURS. ROLL IN ANYWHERE, DRAG TO TURN IT. W TAKES YOU TO THE MAP';
  return `IN THE WEB OF THE UNIVERSE: THE WINDOW IS ${yearsOf(wide)} LIGHT-YEARS ACROSS. W TAKES YOU TO THE MAP`;
}
