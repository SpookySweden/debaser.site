import { widthFigure, widthLy } from './width-words';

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
/** What the card's drawer tells of itself, for a ride on a real machine: readings whose names begin so, seen by nobody (`data-cyclical-told`). */
export const WHOLE_TOLD = 'whole-told-';
/** No light comes out of the whole any more, and there still is some inside. */
export const WHOLE_LATE = 'whole-late';
export const WHOLE_WAITS = 'whole-waits';
/** At the whole map: one can roll on. */
export const WHOLE_ON = 'whole-on-from-here';
export const ON_LINE = 'THE WHOLE MAP. ROLL OUT ONCE MORE FOR THE ENTIRE UNIVERSE. W TAKES YOU BACK';

/** Its step on the ruler down the right edge. */
export const WHOLE_STEP = { name: 'THE WHOLE', at: 0 } as const;
/** So many maps in light-years, at a share of the cycle: by the map's own ruler (`width-words.ts`), so that nothing jumps where the one goes over into the other. */
const yearsOf = (maps: number, f: number): string => widthFigure(maps * widthLy(f));
/** The corner's line while one is past the map. `wide`: how many maps the window is across; `outside`: all of it stands in the window; `f`: the share of the cycle; `late`: nothing of it shines out any more. */
export function wholeLine(wide: number, outside: boolean, waits: boolean, f: number, late = false): string {
  if (waits) return 'GATHERING THE WHOLE UNIVERSE';
  if (outside && late) return 'THE DARK IS ON EVERY SIDE. THERE IS STILL LIGHT INSIDE: ROLL IN. W TAKES YOU TO THE MAP';
  if (outside) return 'THE ENTIRE UNIVERSE, A MODEL. IT HAS NO EDGE: THE ROUND CUT IS OURS. ROLL IN ANYWHERE, DRAG TO TURN IT. W TAKES YOU TO THE MAP';
  return `IN THE WEB OF THE UNIVERSE: THE WINDOW IS ${yearsOf(wide, f)} LIGHT-YEARS ACROSS. W TAKES YOU TO THE MAP`;
}
