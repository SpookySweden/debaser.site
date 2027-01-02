import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, cycleAt } from './cyclical/cycle';
import { putTable, TRUE_MAP, trueMapAsked } from './cyclical/true-map';
import { backdropValues } from './store';

/**
 * THE TRUE MAP's tables, as a page fetches them (`?truemap=1`; `cyclical/true-map.ts` says what one is): this universe's and the next one's, one file each, the same for everybody. They have to be here before the world is made. A universe
 * whose file is not there, or is none, keeps today's places, all of it, and the line in the corner says so.
 */
const FILE = (n: number): string => `/truemap/${n}.tmap`;
/** The files as they came, to be handed to a thread. */
const files = new Map<number, ArrayBuffer>();
/** (With THE BLOCK on too the map is a cut of the block, and has no table.) */
export const trueMapWanted = (search: string): boolean => trueMapAsked(search) && !blockAsked(search);

/** The next universe's table may come until here in this one: soon after, that universe is made (`STILL_FROM`). */
const NEXT_UNTIL = 0.8;
const here = (): { n: number; f: number } => {
  const minutes = backdropValues('cyclical').minutes;
  return cycleAt(Date.now(), typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default);
};

/** Fetches the tables of now and next before the world is made (`first`); later only the next one's, in good time. Gives the files that are new. Never fails. */
export async function fetchTables(first: boolean): Promise<ArrayBuffer[]> {
  const { n, f } = here();
  for (const old of files.keys()) if (old < n) files.delete(old);
  const wanted = first ? [n, n + 1] : f < NEXT_UNTIL ? [n + 1] : [];
  const got = await Promise.all(wanted.filter((k) => !files.has(k)).map(async (k) => {
    try {
      const answer = await fetch(FILE(k), { signal: AbortSignal.timeout(15_000) });
      // (The file is packed: unpacked here, so that no server has to know how.)
      const file = answer.ok && answer.body !== null ? await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : null;
      if (file === null || !putTable(file)) return null;
      files.set(k, file);
      return file;
    } catch {
      return null;
    }
  }));
  TRUE_MAP.on = true;
  TRUE_MAP.here = files.has(here().n);
  return got.filter((file) => file !== null);
}
/** The universe of this moment, by its number. */
export const universeNow = (): number => here().n;
/** All that are here (each sent as a copy, so a thread started again can have them too). */
export const tablesHere = (): ArrayBuffer[] => [...files.values()];

/** The corner's line. */
export const trueMapWords = (): string => (files.has(here().n)
  ? 'TRUE MAP · GALAXIES, HOLES AND THREADS WHERE GRAVITY BRINGS THEM · SINGLE SPECKS PAINTED ALONG THEM'
  : "TRUE MAP · NO TABLE FOR THIS UNIVERSE · THE PLACES OF TODAY'S MAP");
