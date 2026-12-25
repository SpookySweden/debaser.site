import { TOWARD_SAYS } from './toward-words';
import { SAYS } from './under-words';
import { ROLL, WEB } from './web-words';

/**
 * HOW WIDE THE MAP (the box) IS AT ITS WIDEST, in light-years: ONE PLACE, asked wherever a distance is said. With no web it is all one can see, 93 billion. With any way into THE WEB on, by its switch or by the
 * address, it is a piece of that, 2 billion: one can roll on out to the whole. (93 billion at ITS widest: `POINT_B_LY` in `width-words.ts`.)
 * Only for distances that are said: no place, zoom or picture may read it (`check-omega-map-width`). Never kept by whoever asks: the page's word comes when the sky is already there.
 */
export const UNIVERSE_LY = 93e9;
export const WEB_LY = 2e9;
const WAYS = [WEB, ROLL, SAYS, TOWARD_SAYS];
/** The ways that are on now. */
const on = new Set<string>();
/** The page's word on a way: on, or off again. Anything else is nothing to this. */
export function widthSaid(name: string): void {
  for (const way of WAYS) {
    if (name === way.on) on.add(way.on);
    else if (name === way.off) on.delete(way.on);
  }
}
export const mapLy = (): number => (on.size > 0 ? WEB_LY : UNIVERSE_LY);
