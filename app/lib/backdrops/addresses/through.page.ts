import { THROUGH } from '../cyclical/through-switch';
import { backdropMeters } from '../runtime';
import { throughBlack, throughHeard, throughHere } from '../through-here';
import type { PageHalf } from './on-page';
import type { Through } from './through';

/** (The moment goes by the reader's own CYCLE; and the page's clock goes by what the sky says of the crossing, so its words are asked again and again, and end once one is home.) */
export const through: PageHalf = {
  key: 'through',
  ask: ({ search }) => void throughHere(search),
  tell: (): Through => ({ line: THROUGH.line, black: throughBlack() }),
  live: ({ say, apart }) => {
    const timer = setInterval(say, 200);
    return { words: () => throughHeard(backdropMeters(), apart), close: () => clearInterval(timer) };
  },
};
