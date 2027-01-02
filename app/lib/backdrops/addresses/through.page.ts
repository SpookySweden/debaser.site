import { throughHere } from '../through-here';
import type { PageHalf } from './on-page';

/** (The moment goes by the reader's own CYCLE.) */
export const through: PageHalf = { key: 'through', ask: ({ search }) => void throughHere(search) };
