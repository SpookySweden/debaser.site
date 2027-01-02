import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, cycleAt, keepPin, PINNED, realNow, universeMs } from './cyclical/cycle';
import { KEPT, putTable, TRUE_MAP, trueMapAsked } from './cyclical/true-map';
import { drawnValues } from './theme';

/**
 * THE TRUE MAP on a page (`?truemap=1`; `cyclical/true-map.ts` says what a table is). For now only a few universes have a table, and everybody's CYCLE is another count of universes; so the tab is PINNED to one of them (`PINNED`, cycle.ts): it
 * opens a third of the way through, where the web stands clear, and runs on at the reader's own CYCLE. The table has to be here before the world is made. A universe that has none keeps today's places, all of it, and the line in the corner says so.
 */
const FILE = (n: number): string => `/truemap/${n}.tmap`;
/** How far through its universe a page opens: minute 20 of 60. */
const OPENS = 1 / 3;
/** The files as they came, to be handed to a thread. */
const files = new Map<number, ArrayBuffer>();

const minutesNow = (): number => {
  const { minutes } = drawnValues('cyclical');
  return typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
};
/** The knob may have been turned while no world was running to hear of it (another background on, a table still on its way): the pin goes by it from here. */
const heedKnob = (): void => keepPin(minutesNow(), Date.now());
const universeNow = (): number => {
  heedKnob();
  return cycleAt(universeMs(realNow()), minutesNow()).n;
};

/** Whether this tab shows the true map; pins it the first time it is asked. (Once asked for it stays, whatever a window does to the address. With THE BLOCK on too the map is a cut of the block, and has no table.) */
export function trueMapHere(search: string): boolean {
  if (blockAsked(search)) {
    TRUE_MAP.on = TRUE_MAP.here = false;
    PINNED.by = null;
    return false;
  }
  if (TRUE_MAP.on) {
    heedKnob();
    return true;
  }
  const n = trueMapAsked(search, Date.now());
  if (n === null) return false;
  TRUE_MAP.on = true;
  PINNED.by = { at: n + OPENS, from: Date.now(), minutes: minutesNow() };
  return true;
}

/** Fetches the tables of the universe pinned and of the one after it, where they have any. Never fails. */
export async function fetchTables(): Promise<void> {
  const n = universeNow();
  await Promise.all([n, n + 1].filter((k) => KEPT.includes(k) && !files.has(k)).map(async (k) => {
    try {
      const answer = await fetch(FILE(k), { signal: AbortSignal.timeout(15_000) });
      // (The file is packed: unpacked here, so that no server has to know how.)
      const file = answer.ok && answer.body !== null ? await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : null;
      if (file !== null && putTable(file)) files.set(k, file);
    } catch {
      // (None, then: the corner says so.)
    }
  }));
}
/** All that are here (each sent as a copy, so a thread started again can have them too). */
export const tablesHere = (): ArrayBuffer[] => [...files.values()];

/** The corner's line, now; and the card WHAT IS REAL told whether it may speak of a true map. */
export function trueMapWords(): string {
  const n = universeNow();
  TRUE_MAP.here = files.has(n);
  if (TRUE_MAP.here) return `TRUE MAP · UNIVERSE ${n}, ONE OF THREE KEPT FOR LOOKING, NOT THE HOUR'S · GALAXIES, HOLES AND THREADS WHERE GRAVITY BRINGS THEM · SINGLE SPECKS PAINTED ALONG THEM`;
  return files.size > 0 ? "TRUE MAP · THE KEPT UNIVERSE IS OVER, THIS ONE HAS THE PLACES OF TODAY'S MAP · OPEN THE PAGE AGAIN TO SEE IT ONCE MORE" : "TRUE MAP · NO TABLE HERE · THE PLACES OF TODAY'S MAP";
}
