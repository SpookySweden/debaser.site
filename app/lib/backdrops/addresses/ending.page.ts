import { endingHere } from '../ending-here';
import type { PageHalf } from './on-page';

/** (The moment goes by the reader's own CYCLE.) */
export const ending: PageHalf = { key: 'ending', ask: ({ search }) => void endingHere(search) };
