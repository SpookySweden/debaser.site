import { fetchTables, tablesHere, trueMapHere, trueMapRuns, trueMapWords } from '../true-map-files';
import type { PageHalf } from './on-page';
import type { Tables } from './truemap';

/** (Its tables come from SERVER, and its words follow one universe after another.) */
export const truemap: PageHalf = {
  key: 'truemap',
  ask: ({ search }) => void trueMapHere(search),
  waits: fetchTables,
  tell: (): Tables => ({ files: tablesHere(), running: trueMapRuns() }),
  words: () => trueMapWords() ?? '',
};
