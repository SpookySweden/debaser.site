import { facesHere } from '../sun-face-here';
import type { PageHalf } from './on-page';

/** (The moment goes by the reader's own CYCLE.) */
export const faces: PageHalf = { key: 'faces', ask: ({ search }) => facesHere(search) };
